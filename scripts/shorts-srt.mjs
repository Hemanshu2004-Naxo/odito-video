// Writes out/shorts/<id>.srt (output-timeline subtitles) for every clip in src/shorts/clips.ts.
// usage (from video/): node scripts/shorts-srt.mjs
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(".");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "shorts-srt-"));
const words = path.join(root, "src/shorts/words.generated.json").replace(/\\/g, "/");
const src = fs
  .readFileSync(path.join(root, "src/shorts/clips.ts"), "utf8")
  .replace(/import wordsJson from "\.\/words\.generated\.json";/, `import fs from "node:fs"; const wordsJson = JSON.parse(fs.readFileSync("${words}", "utf8"));`);
fs.writeFileSync(path.join(tmp, "clips.ts"), src);
const { CLIPS } = await import(pathToFileURL(path.join(tmp, "clips.ts")).href);

const FPS = 30;
const ts = (sec) => {
  const ms = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
};

fs.mkdirSync(path.join(root, "out/shorts"), { recursive: true });
for (const clip of CLIPS) {
  let cursor = 0;
  const segs = clip.segments.map((s) => {
    const speed = s.speed ?? 1;
    const o = { ...s, speed, out: cursor };
    cursor += (s.to - s.from) / speed;
    return o;
  });
  const placed = [];
  for (const w of clip.words)
    for (const s of segs)
      if (s.captions !== false && w.s >= s.from && w.s < s.to)
        placed.push({ w: w.w.trim(), o: s.out + (w.s - s.from) / s.speed, oe: s.out + (Math.min(w.e, s.to) - s.from) / s.speed });
  placed.sort((a, b) => a.o - b.o);
  const lines = [];
  for (const p of placed) {
    const cur = lines[lines.length - 1];
    const ended = cur && /[.?!]$/.test(cur.words[cur.words.length - 1]);
    if (!cur || ended || p.o - cur.end > 0.6 || cur.words.length >= 7) lines.push({ start: p.o, end: p.oe, words: [p.w] });
    else { cur.words.push(p.w); cur.end = p.oe; }
  }
  const srt = lines.map((l, i) => `${i + 1}\n${ts(l.start)} --> ${ts(Math.max(l.end, l.start + 0.6))}\n${l.words.join(" ")}\n`).join("\n");
  fs.writeFileSync(path.join(root, `out/shorts/${clip.id}.srt`), srt);
  console.log(clip.id, `${cursor.toFixed(1)}s`, `${lines.length} lines`);
}
