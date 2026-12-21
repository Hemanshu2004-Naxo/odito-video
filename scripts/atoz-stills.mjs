/**
 * atoz-stills.mjs — bundles once and renders stills at given seconds, then tiles a contact sheet.
 * Usage: node scripts/atoz-stills.mjs <16x9|9x16> <outDir> <sec,sec,...> [scale=0.5]
 */
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(path.join(ROOT, "..", "odito_backend", "package.json"));
const sharp = require("sharp");

const [fmt = "16x9", outDir = "out/atoz-stills", list = "0.1,0.2,0.5,1.2", scaleArg = "0.5"] = process.argv.slice(2);
const secs = list.split(",").map(Number);
const scale = Number(scaleArg);
fs.mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(ROOT, "src", "index.ts"), publicDir: path.join(ROOT, "public") });
const id = `AtoZ-${fmt}`;
const composition = await selectComposition({ serveUrl, id });
const files = [];
for (const s of secs) {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(s * 60));
  const out = path.join(outDir, `${fmt}-${String(s.toFixed(2)).padStart(5, "0")}.png`);
  await renderStill({ composition, serveUrl, output: out, frame, scale, imageFormat: "png" });
  files.push([s, out]);
  console.log("still", s, out);
}

// contact sheet
const meta = await sharp(files[0][1]).metadata();
const cols = fmt === "16x9" ? 3 : 5;
const tw = meta.width;
const th = meta.height;
const rows = Math.ceil(files.length / cols);
const comps = [];
for (let i = 0; i < files.length; i++) {
  const [s, f] = files[i];
  comps.push({ input: f, left: (i % cols) * tw, top: Math.floor(i / cols) * (th + 30) + 30 });
  const label = Buffer.from(`<svg width="${tw}" height="30"><text x="8" y="22" font-size="20" fill="#fff" font-family="Arial">${s.toFixed(2)}s</text></svg>`);
  comps.push({ input: label, left: (i % cols) * tw, top: Math.floor(i / cols) * (th + 30) });
}
await sharp({ create: { width: cols * tw, height: rows * (th + 30), channels: 3, background: "#222" } })
  .composite(comps)
  .png()
  .toFile(path.join(outDir, `sheet-${fmt}.png`));
console.log("sheet", path.join(outDir, `sheet-${fmt}.png`));
