/**
 * npm run report -- --project <id> [--format 16x9|9x16] [--data <file>] [--force] [--no-voice] [--sheet-only]
 *
 * data → story → voice (ElevenLabs, cached) → subtitle cues → music → props → render (Remotion) → contact sheet.
 * Refuses to render when:
 *  - the project is a test fixture and the watermark would be off (it is always on for fixtures; --no-watermark is refused)
 *  - most data is stale (story warning), unless --force
 *  - the consistency checker found a mismatch on a metric used by a protected item (hook, trend, top 2 problems)
 * Out of ElevenLabs characters → renders WITHOUT voice (subtitles + music, 145-wpm timings) and says so.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import type { MetricKey, ProjectReportData } from "../data/types";
import { TEST_FIXTURES } from "../fixtures/testFixtures";
import { buildStory, type Story } from "../story/engine";
import { synthMusic } from "../audio/music";
import { QuotaError, voiceId, voiceLine, type Alignment } from "../voice/tts";
import { buildCues } from "../video/cues";
import { FPS, timeline, type Format, type ReportProps, type SceneSpec } from "../video/timeline";
import { runPromo } from "../promo/cli";

const ROOT = path.resolve(process.cwd());
const FFPROBE = path.join(ROOT, "node_modules/@remotion/compositor-win32-x64-msvc/ffprobe.exe");

function args() {
  const a = process.argv.slice(2), get = (k: string) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : undefined; };
  return {
    project: get("--project"), format: (get("--format") ?? "16x9") as Format, data: get("--data"),
    force: a.includes("--force"), noVoice: a.includes("--no-voice"), noWatermark: a.includes("--no-watermark"), sheetOnly: a.includes("--sheet-only"), sheetAt: Number(get("--sheet-at") ?? 0.82),
    style: (get("--style") ?? "dashboard") as "dashboard" | "promo",
  };
}

function loadData(project: string, file?: string): ProjectReportData {
  if (file) return JSON.parse(fs.readFileSync(file, "utf8"));
  const fx = TEST_FIXTURES[project as keyof typeof TEST_FIXTURES] ?? Object.values(TEST_FIXTURES).find((d) => d.meta.projectId === project);
  if (fx) return fx;
  const dir = path.join(ROOT, "src/report/fixtures");
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".data.json"))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) as ProjectReportData;
    if (d.meta.projectId === project) return d;
  }
  throw new Error(`No saved report data for project ${project}. Save it to src/report/fixtures/<name>.data.json (or pass --data <file>).`);
}

const slugOf = (d: ProjectReportData) => d.meta.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const probe = (f: string) => Number(execFileSync(FFPROBE, ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", f]).toString().trim());

/** Protected items: metrics behind the hook, the trend and the top 2 problems. */
function protectedKeys(st: Story): Set<MetricKey> {
  const keys = new Set<MetricKey>();
  for (const ch of st.chapters) {
    if (ch.id === "hook" || ch.id === "trend") ch.line.keys.forEach((k) => keys.add(k));
    if (ch.id === "hook") [ch.hook?.win?.key, ch.hook?.problem?.key].forEach((k) => k && keys.add(k));
    if (ch.id === "hurting") (ch.items ?? []).slice(0, 2).forEach((id) => st.topics.find((t) => t.id === id)?.keys.forEach((k) => keys.add(k)));
  }
  return keys;
}

async function main() {
  const a = args();
  if (!a.project) throw new Error("Usage: npm run report -- --project <id> [--format 16x9|9x16] [--force] [--no-voice]");
  const data = loadData(a.project, a.data);
  const slug = slugOf(data), pid = data.meta.projectId;
  const watermark = data.meta.isTestFixture;
  console.log(`\n▶ ${data.meta.name} (${pid}) · ${a.format}${data.meta.isTestFixture ? " · TEST DATA" : ""}`);

  // ── refusals ──
  if (data.meta.isTestFixture && a.noWatermark) throw new Error("REFUSED: test fixtures always carry the TEST DATA watermark.");
  const story = buildStory(data);
  for (const w of story.warnings) console.log(`  ⚠ ${w}`);
  if (story.warnings.some((w) => w.startsWith("most data is stale")) && !a.force) throw new Error("REFUSED: most data is stale. Re-scan first, or pass --force.");
  const prot = protectedKeys(story);
  const bad = data.checks.filter((c) => c.result === "mismatch" && c.marked.some((k) => prot.has(k)));
  if (bad.length) throw new Error(`REFUSED: consistency check failed on a protected item: ${bad.map((c) => `${c.id} (${c.detail})`).join("; ")}`);
  if (!data.meta.isTestFixture) console.log("  ⚠ Free ElevenLabs plan: no commercial licence. Upgrade before sending client videos.");

  // ── promo style (behind the flag; the dashboard style stays the default) ──
  if (a.style === "promo") {
    if (a.format !== "16x9") throw new Error("The promo style is 16:9 only until it is approved.");
    await runPromo({ root: ROOT, data, story, noVoice: a.noVoice, slug, watermark, probe });
    return;
  }

  // ── voice ──
  const voiceDir = path.join(ROOT, "public/report/voice", pid);
  let voiced = !a.noVoice, billed = 0, cached = 0, why = a.noVoice ? "no voice: --no-voice" : "";
  const vid = voiceId();
  if (voiced && !vid) { voiced = false; why = "no voice: ELEVENLABS_VOICE_ID not set"; }
  const results: ({ file: string; alignment: Alignment } | null)[] = story.chapters.map(() => null);
  if (voiced) {
    try {
      for (let i = 0; i < story.chapters.length; i++) {
        const ch = story.chapters[i];
        const r = await voiceLine({ projectId: pid, voiceId: vid, text: ch.line.say, previous: story.chapters[i - 1]?.line.say, next: story.chapters[i + 1]?.line.say }, voiceDir);
        billed += r.characters; if (r.cached) cached++;
        results[i] = { file: r.file, alignment: JSON.parse(fs.readFileSync(r.alignmentFile, "utf8")) };
        console.log(`  voice ${ch.id.padEnd(10)} ${r.cached ? "cached" : `${r.characters} chars`}`);
      }
    } catch (e) {
      if (!(e instanceof QuotaError)) throw e;
      voiced = false; why = "no voice: credits";
      console.log(`  ⚠ ${e.message}: rendering WITHOUT voice (subtitles + music, 145-wpm timings)`);
    }
  }

  // ── scenes ──
  const scenes: SceneSpec[] = story.chapters.map((ch, i) => {
    const r = voiced ? results[i] : null;
    const audioSeconds = r ? probe(r.file) : ch.line.seconds;
    const { cues, synced } = buildCues(ch.line.cap, audioSeconds, r?.alignment);
    return {
      id: ch.id, scene: ch.scene, audioSeconds, cues, synced, labels: ch.labels, items: ch.items, hook: ch.hook,
      audio: r ? path.relative(path.join(ROOT, "public"), r.file).replace(/\\/g, "/") : undefined,
    };
  });
  const { total, placed, endFrom } = timeline({ scenes });

  // ── music ──
  const musicDir = path.join(ROOT, "public/report/music");
  fs.mkdirSync(musicDir, { recursive: true });
  const musicName = `bed-120bpm-${Math.ceil(total / FPS)}s.wav`;
  if (!fs.existsSync(path.join(musicDir, musicName))) synthMusic(total / FPS, path.join(musicDir, musicName));

  const props: ReportProps = { format: a.format, data, topics: story.topics, scenes, voiced, music: `report/music/${musicName}`, watermark };
  const outDir = path.join(ROOT, "out/report", slug);
  fs.mkdirSync(path.join(outDir, "stills"), { recursive: true });
  fs.writeFileSync(path.join(outDir, `props-${a.format}.json`), JSON.stringify(props));
  console.log(`  ${placed.length} scenes · ${(total / FPS).toFixed(1)} s · voice: ${voiced ? `yes (${billed} chars billed, ${cached} lines cached)` : why} · subtitles synced: ${scenes.filter((s) => s.synced).length}/${scenes.length}`);

  // ── render ──
  console.log("  bundling…");
  const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src/index.ts"), webpackOverride: enableTailwind, publicDir: path.join(ROOT, "public") });
  const composition = await selectComposition({ serveUrl, id: "ReportVideo", inputProps: props });
  if (!a.sheetOnly) {
    const out = path.join(outDir, `${slug}-${a.format}.mp4`);
    let last = -1;
    await renderMedia({
      composition, serveUrl, codec: "h264", outputLocation: out, inputProps: props, concurrency: 4, crf: 20, audioBitrate: "192k", logLevel: "error",
      onProgress: ({ progress }) => { const p = Math.floor(progress * 10); if (p !== last) { last = p; console.log(`  render ${p * 10}%`); } },
    });
    console.log(`  ✔ video: ${out}`);
  }
  // Contact sheet: one still per scene (late in the scene, when everything is in) + the end card.
  const frames = [...placed.map((s) => ({ name: s.id, frame: s.from + Math.round(s.durationInFrames * a.sheetAt) })), { name: "end", frame: endFrom + 60 }];
  const stills: string[] = [];
  for (const [i, fr] of frames.entries()) {
    const f = path.join(outDir, "stills", `${a.format}-${Math.round(a.sheetAt * 100)}-${String(i + 1).padStart(2, "0")}-${fr.name}.jpg`);
    await renderStill({ composition, serveUrl, output: f, frame: Math.min(fr.frame, total - 1), inputProps: props, imageFormat: "jpeg", jpegQuality: 88, logLevel: "error" });
    stills.push(f);
  }
  const cols = a.format === "16x9" ? 3 : 5, rows = Math.ceil(stills.length / cols);
  const tw = a.format === "16x9" ? 640 : 360, th = a.format === "16x9" ? 360 : 640;
  const sheet = path.join(outDir, `${slug}-${a.format}-contact-sheet${a.sheetAt === 0.82 ? "" : `-at-${Math.round(a.sheetAt * 100)}pct`}.png`);
  const images = stills.map((f, i) => ({ src: `data:image/jpeg;base64,${fs.readFileSync(f).toString("base64")}`, label: `${i + 1}. ${frames[i].name} · ${(frames[i].frame / FPS).toFixed(1)} s` }));
  const sheetProps = { title: `${data.meta.name} · ${a.format} · ${(total / FPS).toFixed(1)} s${voiced ? "" : ` · ${why}`}`, images, cols, tw, th };
  const sheetComp = await selectComposition({ serveUrl, id: "ReportContactSheet", inputProps: sheetProps });
  await renderStill({ composition: sheetComp, serveUrl, output: sheet, frame: 0, inputProps: sheetProps, imageFormat: "png", logLevel: "error" });
  console.log(`  ✔ contact sheet: ${sheet} (${rows}×${cols})`);
  fs.writeFileSync(path.join(outDir, `summary-${a.format}.json`), JSON.stringify({
    project: data.meta.name, projectId: pid, format: a.format, seconds: +(total / FPS).toFixed(1), voiced, voiceNote: why || "voiced",
    charactersBilledThisRun: billed, linesCached: cached, warnings: story.warnings, trimmed: story.trimmed,
    scenes: placed.map((s) => ({ id: s.id, scene: s.scene, from: +(s.from / FPS).toFixed(2), seconds: +(s.durationInFrames / FPS).toFixed(2), synced: s.synced })),
  }, null, 1));
}

main().catch((e) => { console.error(`\n✖ ${(e as Error).message}`); process.exit(1); });
