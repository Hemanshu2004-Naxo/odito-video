/**
 * `npm run report -- --project <id> --style promo` : the fast poster-style video (16:9 only until approved).
 * plan (data only) → voice (ElevenLabs, cached) → word timings → beat-snapped scene lengths → sfx + music → render →
 * contact sheets at 1-second intervals → summary (length, scene changes, effects per scene, render time).
 */
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import type { ProjectReportData } from "../data/types";
import type { Story } from "../story/engine";
import { applyPronunciation, dictionaryFor } from "../voice/pronunciation";
import { QuotaError, voiceId, voiceLine, type Alignment } from "../voice/tts";
import { synthPromoMusic, synthSfx } from "./audio";
import { ENTRY, LEAD, sfxFor } from "./beats";
import { BEAT, FPS } from "./motion";
import { buildPromo, type PromoScene } from "./plan";
import type { PromoProps, PromoSceneSpec } from "./PromoVideo";
import type { CapWord } from "./text";

/** Main effects (max 2) + secondary motion, per scene: reported, and kept honest by hand with scenes.tsx. */
export const EFFECTS: Record<PromoScene["id"], { main: string[]; secondary: string[] }> = {
  intro: { main: ["logo builds from 4 shapes", "kinetic word reveal"], secondary: ["light sweep", "marker highlight"] },
  brand: { main: ["#1 badge stamp", "confetti (only one in the video)"], secondary: ["search card slide-up + typing", "green glow"] },
  visits: { main: ["phone-style toast", "line draw-on + rolling count-down"], secondary: ["running dot", "peak callout", "red pulse"] },
  lostDeep: { main: ["staggered falling bars", "camera pan"], secondary: ["ghost outlines", "speech-bubble callout"] },
  pageOne: { main: ["match cut (bars carry over)", "count-up"], secondary: ["other bars drop away", "green glow", "pill pop"] },
  scores: { main: ["gauges fill one by one", "shake + red callout on weak scores"], secondary: ["pop-in"] },
  speed: { main: ["stopwatch (real-time count)", "loading bar + target marker"], secondary: ["phone mockup", "content pops in"] },
  competitor: { main: ["bar race", "speech-bubble callout"], secondary: ["count-up on bars"] },
  quickWins: { main: ["cursor clicks", "checklist tick-in pops"], secondary: ["headline masked exit", "icon wiggle"] },
  outro: { main: ["button pulse", "cursor click + ripple"], secondary: ["marker highlight", "light sweep"] },
  end: { main: ["logo build", "light sweep"], secondary: [] },
};

const WPM = 145;

/** Word starts (seconds) from ElevenLabs character timings. */
function spokenWords(al: Alignment): number[] {
  const out: number[] = [];
  let inWord = false;
  al.characters.forEach((c, i) => {
    const space = /\s/.test(c);
    if (!space && !inWord) out.push(al.starts[i]);
    inWord = !space;
  });
  return out;
}

/** Caption words with frames. Display words map to spoken tokens through the pronunciation dictionary ("ASG" = 3). */
function captionWords(cap: string, projectId: string, al: Alignment | null, seconds: number): { words: CapWord[]; synced: boolean } {
  const disp = cap.split(/\s+/).filter(Boolean);
  const toFrame = (s: number) => LEAD + Math.round(s * FPS);
  if (al) {
    const starts = spokenWords(al), dict = dictionaryFor(projectId);
    const counts = disp.map((w) => applyPronunciation(w, dict).trim().split(/\s+/).length);
    if (counts.reduce((a, b) => a + b, 0) === starts.length) {
      let k = 0;
      return { words: disp.map((w, i) => { const at = toFrame(starts[k]); k += counts[i]; return { w, at }; }), synced: true };
    }
  }
  const per = seconds / disp.length;
  return { words: disp.map((w, i) => ({ w, at: toFrame(i * per) })), synced: false };
}

export async function runPromo(opts: {
  root: string; data: ProjectReportData; story: Story; noVoice: boolean; slug: string; watermark: boolean; probe: (f: string) => number;
}): Promise<void> {
  const { root, data, story, slug } = opts;
  const pid = data.meta.projectId;
  const quick = story.chapters.find((c) => c.id === "quickWins")?.items ?? [];
  const plan = buildPromo(data, quick);

  // ── voice ──
  const voiceDir = path.join(root, "public/report/voice", pid);
  let voiced = !opts.noVoice, billed = 0, cached = 0, why = opts.noVoice ? "no voice: --no-voice" : "";
  const vid = voiceId();
  if (voiced && !vid) { voiced = false; why = "no voice: ELEVENLABS_VOICE_ID not set"; }
  const lines = plan.filter((p) => p.line);
  const res = new Map<number, { file: string; alignment: Alignment }>();
  if (voiced) {
    try {
      for (const [i, p] of plan.entries()) {
        if (!p.line) continue;
        const li = lines.indexOf(p);
        const r = await voiceLine({ projectId: pid, voiceId: vid, text: p.line.say, previous: lines[li - 1]?.line?.say, next: lines[li + 1]?.line?.say }, voiceDir);
        billed += r.characters; if (r.cached) cached++;
        res.set(i, { file: r.file, alignment: JSON.parse(fs.readFileSync(r.alignmentFile, "utf8")) });
        console.log(`  voice ${p.scene.id.padEnd(11)} ${r.cached ? "cached" : `${r.characters} chars`}`);
      }
    } catch (e) {
      if (!(e instanceof QuotaError)) throw e;
      voiced = false; why = "no voice: credits"; res.clear();
      console.log(`  ⚠ ${e.message}: rendering WITHOUT voice (captions + music, ${WPM}-wpm timings)`);
    }
  }

  // ── timing: every scene is a whole number of beats, so every cut lands on the beat ──
  let start = 0, syncedN = 0;
  const scenes: PromoSceneSpec[] = plan.map((p, i) => {
    const r = res.get(i);
    const secs = p.line ? (r ? opts.probe(r.file) : (p.line.say.split(/\s+/).length / WPM) * 60) : 0;
    const voiceEnd = p.line ? LEAD + Math.ceil(secs * FPS) : 0;
    const need = Math.max(p.minSeconds * FPS, voiceEnd + 10);
    const dur = Math.ceil(need / BEAT) * BEAT;
    const { words, synced } = p.line ? captionWords(p.line.cap, pid, r?.alignment ?? null, secs) : { words: [], synced: true };
    if (p.line && synced) syncedN++;
    const spec: PromoSceneSpec = { scene: p.scene, start, dur, entry: ENTRY[p.scene.id], voice: r ? path.relative(path.join(root, "public"), r.file).replace(/\\/g, "/") : undefined, voiceEnd, words };
    start += dur;
    return spec;
  });
  const total = start;
  const sfx = scenes.flatMap((s) => sfxFor(s.scene, s.dur).map((e) => ({ ...e, at: s.start + e.at }))).filter((e) => e.at >= 0 && e.at < total);

  // ── sound ──
  synthSfx(path.join(root, "public/report/sfx"));
  const musicName = `promo-120bpm-${Math.ceil(total / FPS)}s.wav`;
  const musicFile = path.join(root, "public/report/music", musicName);
  fs.mkdirSync(path.dirname(musicFile), { recursive: true });
  if (!fs.existsSync(musicFile)) synthPromoMusic(total / FPS, musicFile);

  const props: PromoProps = { scenes, total, music: `report/music/${musicName}`, sfx, voiced, watermark: opts.watermark };
  const outDir = path.join(root, "out/report", slug);
  fs.mkdirSync(path.join(outDir, "promo-stills"), { recursive: true });
  fs.writeFileSync(path.join(outDir, "props-promo-16x9.json"), JSON.stringify(props));
  console.log(`  promo · ${scenes.length} scenes · ${(total / FPS).toFixed(1)} s · voice: ${voiced ? `yes (${billed} chars billed, ${cached} lines cached)` : why} · captions word-synced: ${syncedN}/${lines.length}`);

  // ── render ──
  const t0 = Date.now();
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), webpackOverride: enableTailwind, publicDir: path.join(root, "public") });
  const composition = await selectComposition({ serveUrl, id: "ReportPromo", inputProps: props });
  const out = path.join(outDir, `${slug}-promo-16x9.mp4`);
  let last = -1;
  await renderMedia({
    composition, serveUrl, codec: "h264", outputLocation: out, inputProps: props, concurrency: 4, crf: 18, audioBitrate: "192k", logLevel: "error",
    onProgress: ({ progress }) => { const q = Math.floor(progress * 10); if (q !== last) { last = q; console.log(`  render ${q * 10}%`); } },
  });
  const renderSec = (Date.now() - t0) / 1000;
  console.log(`  ✔ video: ${out} (rendered in ${renderSec.toFixed(0)} s)`);

  // ── contact sheets: one still per second (at the half-second, mid-motion) ──
  const stillsDir = path.join(outDir, "promo-stills");
  for (const f of fs.readdirSync(stillsDir)) fs.unlinkSync(path.join(stillsDir, f));
  const frames: number[] = [];
  for (let fr = 15; fr < total; fr += FPS) frames.push(fr);
  const images: { src: string; label: string }[] = [];
  for (const fr of frames) {
    const f = path.join(stillsDir, `t${String(fr).padStart(4, "0")}.jpg`);
    await renderStill({ composition, serveUrl, output: f, frame: fr, inputProps: props, imageFormat: "jpeg", jpegQuality: 80, scale: 0.5, logLevel: "error" });
    const sc = scenes.filter((s) => s.start <= fr).pop()!;
    images.push({ src: `data:image/jpeg;base64,${fs.readFileSync(f).toString("base64")}`, label: `${(fr / FPS).toFixed(1)} s · ${sc.scene.id}` });
  }
  const sheets: string[] = [];
  for (let i = 0; i < images.length; i += 30) {
    const part = images.slice(i, i + 30);
    const sheet = path.join(outDir, `${slug}-promo-16x9-sheet-${i / 30 + 1}.png`);
    const sheetProps = { title: `${data.meta.name} · promo 16x9 · ${(total / FPS).toFixed(1)} s · 1 still per second (${i + 1}–${i + part.length})`, images: part, cols: 6, tw: 480, th: 270 };
    const sheetComp = await selectComposition({ serveUrl, id: "ReportContactSheet", inputProps: sheetProps });
    await renderStill({ composition: sheetComp, serveUrl, output: sheet, frame: 0, inputProps: sheetProps, imageFormat: "png", logLevel: "error" });
    sheets.push(sheet);
    console.log(`  ✔ contact sheet: ${sheet}`);
  }
  fs.writeFileSync(path.join(outDir, "summary-promo-16x9.json"), JSON.stringify({
    project: data.meta.name, seconds: +(total / FPS).toFixed(2), sceneChanges: scenes.length - 1, renderSeconds: +renderSec.toFixed(1),
    voiced, voiceNote: why || "voiced", charactersBilledThisRun: billed, linesCached: cached, captionsWordSynced: `${syncedN}/${lines.length}`,
    scenes: scenes.map((s) => ({ id: s.scene.id, start: +(s.start / FPS).toFixed(2), seconds: +(s.dur / FPS).toFixed(2), entry: s.entry, say: plan.find((p) => p.scene === s.scene)?.line?.say ?? null, effects: EFFECTS[s.scene.id] })),
    sheets,
  }, null, 1));
}
