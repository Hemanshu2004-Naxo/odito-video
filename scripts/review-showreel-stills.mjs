/**
 * review-showreel-stills.mjs
 * Bundles once and renders review stills of the OditoShowreel composition, then tiles them
 * into labelled contact sheets for visual QA.
 *
 * Usage: node scripts/review-showreel-stills.mjs <outDir> <frame,frame,...> [scale]
 */
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [outDir, framesArg, scaleArg] = process.argv.slice(2);
const frames = framesArg.split(",").map(Number);
const scale = Number(scaleArg || 0.5);
fs.mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src", "index.ts"), publicDir: path.join(ROOT, "public") });
const composition = await selectComposition({ serveUrl, id: "OditoShowreel", inputProps: {} });
const files = [];
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, "0")}.jpeg`);
  await renderStill({ composition, serveUrl, frame, output, scale, imageFormat: "jpeg", jpegQuality: 85, overwrite: true });
  files.push([frame, output]);
  process.stdout.write(`${frame} `);
}
console.log();

// contact sheets: 3x3 tiles, frame number burned into each tile corner
const require = createRequire(path.join(ROOT, "..", "odito_backend", "package.json"));
const sharp = require("sharp");
const TW = 640;
const TH = 360;
for (let i = 0; i < files.length; i += 9) {
  const group = files.slice(i, i + 9);
  const tiles = await Promise.all(
    group.map(async ([frame, f], k) => {
      const label = Buffer.from(`<svg width="${TW}" height="28"><rect width="120" height="28" fill="#e11d48"/><text x="8" y="20" font-size="18" fill="white" font-family="Arial">f${frame}</text></svg>`);
      const img = await sharp(f).resize(TW, TH).composite([{ input: label, top: 0, left: 0 }]).toBuffer();
      return { input: img, left: (k % 3) * TW, top: Math.floor(k / 3) * TH };
    }),
  );
  await sharp({ create: { width: TW * 3, height: TH * 3, channels: 3, background: "#222" } })
    .composite(tiles)
    .jpeg({ quality: 82 })
    .toFile(path.join(outDir, `sheet-${String(i / 9).padStart(2, "0")}.jpg`));
}
console.log("sheets in", outDir);
