// Builds a "list" Short source from scattered stream ranges.
// - cuts every range (padded) out of the stream and concatenates them into public/shorts/<id>.mp4
// - writes src/shorts/<id>.generated.json with segments (clip-file seconds) and default push-in zooms
// - merges caption words (from a Whisper windows JSON) into src/shorts/words.generated.json
// usage: node scripts/shorts-list-build.mjs <stream.mp4> <windows.json> <windowStarts json>
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const BIN = path.resolve("node_modules/@remotion/compositor-win32-x64-msvc");
const FF = path.join(BIN, "ffmpeg.exe");
const FP = path.join(BIN, "ffprobe.exe");
const PAD = 0.6;

const ID = "lifelist";
// [streamFrom, streamTo, label?, options]
const ITEMS = [
  { parts: [[3628.8, 3632.4]], teaser: true }, // cold open: the respray colour flips
  { label: "HIT THE GYM", parts: [[5062.4, 5070.1]] },
  { label: "RAISE A PET SNAKE", parts: [[2650.0, 2654.5], [2671.2, 2673.9]] },
  { label: "TAKE A SHOWER", parts: [[5161.8, 5166.9]] },
  { label: "FIX THE SINK", parts: [[6849.2, 6854.8], [6880.5, 6883.4]] },
  { label: "BUILD YOUR HOUSE", parts: [[2692.2, 2696.2], [2711.2, 2714.6]] },
  { label: "PAINT THE WALLS", parts: [[2757.5, 2759.5], [2776.8, 2779.0], [2831.5, 2834.4]] },
  { label: "RESPRAY YOUR CAR", parts: [[3617.0, 3624.7], [3634.4, 3636.6]] },
];

const [stream, windowsPath, startsJson] = process.argv.slice(2);
const windowStarts = JSON.parse(startsJson);
const tmp = path.resolve("out/shorts/_parts_" + ID);
fs.mkdirSync(tmp, { recursive: true });

const probe = (f) =>
  parseFloat(execFileSync(FP, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=duration", "-of", "csv=p=0", f]).toString());

const segments = [];
const zooms = [];
const ranges = []; // { a, b, offset } stream range covered by a part file and its offset in the concat file
let offset = 0;
let n = 0;
for (const item of ITEMS) {
  item.parts.forEach(([a, b], pi) => {
    const pa = a - PAD, pb = b + PAD;
    const f = path.join(tmp, `p${String(n++).padStart(2, "0")}.mp4`);
    execFileSync(FF, ["-v", "error", "-y", "-ss", pa.toFixed(3), "-i", stream, "-t", (pb - pa).toFixed(3),
      "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-r", "30", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", f]);
    const dur = probe(f);
    const from = +(offset + PAD).toFixed(3);
    const to = +(offset + PAD + (b - a)).toFixed(3);
    const seg = { from, to };
    if (item.teaser) seg.captions = false;
    if (pi === 0 && item.label) seg.label = item.label;
    if (pi === 0 && !item.teaser) seg.flashIn = true;
    segments.push(seg);
    // slow push-in across each part; a fresh start on every cut
    zooms.push({ t: from + 0.001, scale: 1.0 }, { t: to - 0.001, scale: item.teaser ? 1.15 : 1.12 });
    ranges.push({ a: pa, b: pb, offset });
    offset += dur;
  });
}

fs.writeFileSync(path.join(tmp, "list.txt"), fs.readdirSync(tmp).filter((f) => f.endsWith(".mp4")).sort().map((f) => `file '${f}'`).join("\n"));
const dest = path.resolve(`public/shorts/${ID}.mp4`);
execFileSync(FF, ["-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", path.join(tmp, "list.txt"), "-c", "copy", dest]);

// words: stream time -> concat-file time, for every part that covers them
const win = JSON.parse(fs.readFileSync(windowsPath, "utf8"));
const words = [];
for (const [k, v] of Object.entries(win)) {
  for (const seg of v.en || []) {
    for (const w of seg.words) {
      const text = w.w.trim();
      if (!text) continue;
      const s = windowStarts[k] + w.s, e = windowStarts[k] + Math.max(w.e, w.s + 0.12);
      for (const r of ranges) {
        if (s >= r.a && s < r.b) words.push({ s: +(r.offset + s - r.a).toFixed(3), e: +(r.offset + e - r.a).toFixed(3), w: text });
      }
    }
  }
}
words.sort((x, y) => x.s - y.s);
const wordsDest = path.resolve("src/shorts/words.generated.json");
const allWords = fs.existsSync(wordsDest) ? JSON.parse(fs.readFileSync(wordsDest, "utf8")) : {};
allWords[ID] = words;
fs.writeFileSync(wordsDest, JSON.stringify(allWords));

fs.writeFileSync(path.resolve(`src/shorts/${ID}.generated.json`), JSON.stringify({ segments, zooms }, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log({ file: dest, seconds: offset.toFixed(2), segments: segments.length, words: words.length,
  output: segments.reduce((t, s) => t + s.to - s.from, 0).toFixed(1) });
