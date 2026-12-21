/**
 * review-showreel-video.mjs
 * QA for a RENDERED showreel file: decodes every frame (Remotion's bundled ffmpeg), flags
 * near-black / frozen frames, and tiles one frame per beat into labelled contact sheets.
 *
 * Usage: node scripts/review-showreel-video.mjs <video.mp4> <outDir> [every=15]
 */
import { spawn } from "child_process";
import { createRequire } from "module";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [video, outDir, everyArg] = process.argv.slice(2);
const every = Number(everyArg || 15);
fs.mkdirSync(outDir, { recursive: true });
const require = createRequire(path.join(ROOT, "..", "odito_backend", "package.json"));
const sharp = require("sharp");

const W = 480;
const H = 270;
const FRAME = W * H * 3;
const FFMPEG = path.join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
// The ffmpeg bundled with Remotion has no rawvideo muxer, so frames go through PNG files.
const framesDir = path.join(outDir, "frames");
fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });
await new Promise((resolve, reject) => {
  const ff = spawn(FFMPEG, ["-v", "error", "-i", path.resolve(video), "-vf", `scale=${W}:${H}`, path.join(framesDir, "%05d.png")], {
    cwd: path.dirname(FFMPEG),
    stdio: ["ignore", "inherit", "inherit"],
  });
  ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
});

let n = 0;
let prev = null;
const stats = [];
const picks = [];
for (const file of fs.readdirSync(framesDir).sort()) {
  const f = await sharp(path.join(framesDir, file)).removeAlpha().raw().toBuffer();
  let sum = 0;
  let diff = 0;
  for (let i = 0; i < FRAME; i += 9) {
    sum += f[i] + f[i + 1] + f[i + 2];
    if (prev) diff += Math.abs(f[i] - prev[i]);
  }
  const samples = FRAME / 9;
  stats.push({ n, luma: sum / (samples * 3), diff: prev ? diff / samples : 0 });
  if (n % every === 0) picks.push([n, f]);
  prev = f;
  n++;
}
fs.rmSync(framesDir, { recursive: true, force: true });

const dark = stats.filter((s) => s.luma < 9).map((s) => s.n);
const runs = [];
for (const d of dark) {
  const last = runs[runs.length - 1];
  if (last && d === last[1] + 1) last[1] = d;
  else runs.push([d, d]);
}
console.log(`frames=${n}  dark(<9 luma) runs: ${runs.map(([a, b]) => (a === b ? a : `${a}-${b}`)).join(", ") || "none"}`);
const frozen = [];
for (let i = 1; i < stats.length; i++) if (stats[i].diff < 0.02) frozen.push(i);
console.log(`identical-to-previous frames: ${frozen.length} (${frozen.slice(0, 40).join(",")}${frozen.length > 40 ? "…" : ""})`);

const COLS = 4;
for (let i = 0; i < picks.length; i += 16) {
  const group = picks.slice(i, i + 16);
  const tiles = await Promise.all(
    group.map(async ([frame, raw], k) => {
      const label = Buffer.from(`<svg width="70" height="20"><rect width="70" height="20" fill="#e11d48"/><text x="5" y="15" font-size="14" fill="white" font-family="Arial">f${frame}</text></svg>`);
      const img = await sharp(raw, { raw: { width: W, height: H, channels: 3 } }).composite([{ input: label, top: 0, left: 0 }]).jpeg().toBuffer();
      return { input: img, left: (k % COLS) * W, top: Math.floor(k / COLS) * H };
    }),
  );
  await sharp({ create: { width: W * COLS, height: H * 4, channels: 3, background: "#222" } })
    .composite(tiles)
    .jpeg({ quality: 80 })
    .toFile(path.join(outDir, `beats-${String(i / 16).padStart(2, "0")}.jpg`));
}
console.log("sheets:", Math.ceil(picks.length / 16), "in", outDir);
