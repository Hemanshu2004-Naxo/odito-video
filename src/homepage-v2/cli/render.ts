/**
 * Preview renderer for the homepage video v2: `node scripts/homepage-video.mjs [fixtureIdPrefix ...] [--stills-only]`.
 * For each fixture: story -> timeline -> synthesized music + sound effects -> MP4 + a contact sheet (one still per second).
 * Output: video/out/homepage-v2/<fixture>/. Never touches the database. Voice: ElevenLabs (cached per line; --no-voice to skip).
 */
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { enableTailwind } from "@remotion/tailwind-v4";
import { synthSfx } from "../../report/promo/audio";
import { FIXTURES } from "../fixtures/fixtures";
import { prepareHomepageRender } from "../worker/entry";
import { FPS } from "../video/timeline";

const root = process.cwd();
const args = process.argv.slice(2);
const stillsOnly = args.includes("--stills-only");
const noVoice = args.includes("--no-voice");
const fmtArg = (args.find((a) => a.startsWith("--format=")) ?? "--format=16x9").split("=")[1];
const formats: ("16x9" | "9x16")[] = fmtArg === "both" ? ["16x9", "9x16"] : [fmtArg === "9x16" ? "9x16" : "16x9"];
const wanted = args.filter((a) => !a.startsWith("--"));
const list = FIXTURES.filter((f) => !wanted.length || wanted.some((w) => f.id.startsWith(w)));

async function main() {
  synthSfx(path.join(root, "public/report/sfx"));
  // voice + music first: the bundle copies public/ when it is built, so new audio files must exist before bundling
  const prepared = [];
  for (const fx of list) prepared.push({ fx, ...(await prepareHomepageRender({ snapshot: fx.snapshot, auditId: fx.auditId, publicDir: path.join(root, "public"), voice: !noVoice, watermark: fx.test ? "TEST DATA" : undefined })) });
  const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), webpackOverride: enableTailwind, publicDir: path.join(root, "public") });

  for (const { fx, props: base, summary } of prepared) {
    const v = summary.voice;
    console.log(`\n${fx.id} · ${summary.domain} · ${base.scenes.length} scenes · ${(base.total / FPS).toFixed(1)} s · ${v.note}${v.voiced ? ` (${v.billed} chars billed, ${v.cached}/${v.lines} lines cached, captions synced ${v.synced}/${v.lines})` : ""}`);
    for (const format of formats) {
      const props = { ...base, format };
      const vertical = format === "9x16";
      const outDir = path.join(root, "out/homepage-v2", fx.id, format);
      fs.mkdirSync(path.join(outDir, "stills"), { recursive: true });
      fs.writeFileSync(path.join(outDir, "props.json"), JSON.stringify(props));
      const composition = await selectComposition({ serveUrl, id: "HomepageAuditV2", inputProps: props });
      const t0 = Date.now();
      if (!stillsOnly) {
        const out = path.join(outDir, `${fx.id}-${format}.mp4`);
        let last = -1;
        await renderMedia({
          composition, serveUrl, codec: "h264", outputLocation: out, inputProps: props, concurrency: 4, crf: 20, audioBitrate: "192k", logLevel: "error",
          onProgress: ({ progress }) => { const q = Math.floor(progress * 4); if (q !== last) { last = q; process.stdout.write(` ${q * 25}%`); } },
        });
        console.log(`\n  ✔ ${out} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      }
      // contact sheet: one still per second, at the half-second
      const stillsDir = path.join(outDir, "stills");
      for (const f of fs.readdirSync(stillsDir)) fs.unlinkSync(path.join(stillsDir, f));
      const images: { src: string; label: string }[] = [];
      for (let fr = 15; fr < props.total; fr += FPS) {
        const file = path.join(stillsDir, `t${String(fr).padStart(4, "0")}.jpg`);
        await renderStill({ composition, serveUrl, output: file, frame: fr, inputProps: props, imageFormat: "jpeg", jpegQuality: 80, scale: vertical ? 0.4 : 0.5, logLevel: "error" });
        const sc = props.scenes.filter((s) => s.start <= fr).pop()!;
        images.push({ src: `data:image/jpeg;base64,${fs.readFileSync(file).toString("base64")}`, label: `${(fr / FPS).toFixed(1)} s · ${sc.beat.kind}` });
      }
      const per = vertical ? 24 : 30;
      for (let i = 0; i < images.length; i += per) {
        const part = images.slice(i, i + per);
        const sheet = path.join(outDir, `${fx.id}-${format}-sheet-${i / per + 1}.png`);
        const sheetProps = { title: `${summary.domain} · ${format} · ${(props.total / FPS).toFixed(1)} s · 1 still per second`, images: part, cols: vertical ? 8 : 6, tw: vertical ? 270 : 480, th: vertical ? 480 : 270 };
        const sheetComp = await selectComposition({ serveUrl, id: "ReportContactSheet", inputProps: sheetProps });
        await renderStill({ composition: sheetComp, serveUrl, output: sheet, frame: 0, inputProps: sheetProps, imageFormat: "png", logLevel: "error" });
        console.log(`  ✔ sheet ${sheet}`);
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
