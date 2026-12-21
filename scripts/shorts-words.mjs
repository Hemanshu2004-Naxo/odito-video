// Converts the Whisper window transcript (English pass = streamer Hindi translated + game dialogue)
// into src/shorts/words.generated.json: { [clipId]: [{ s, e, w }] } in clip-file seconds.
// usage: node scripts/shorts-words.mjs <windows.json>
import fs from "node:fs";
import path from "node:path";

const src = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const dest = path.resolve("src/shorts/words.generated.json");
// merge: clips already in the file are kept unless this transcript has them too
const out = fs.existsSync(dest) ? JSON.parse(fs.readFileSync(dest, "utf8")) : {};
for (const [id, langs] of Object.entries(src)) {
  const words = [];
  for (const seg of langs.en || []) {
    for (const w of seg.words) {
      const text = w.w.trim();
      if (!text) continue;
      words.push({ s: w.s, e: Math.max(w.e, w.s + 0.12), w: text });
    }
  }
  out[id] = words;
}
fs.writeFileSync(dest, JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.length])));
