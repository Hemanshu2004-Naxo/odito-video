/**
 * node scripts/homepage-story.mjs  — prints the homepage video v2 story (beats + script lines) for every fixture.
 * No rendering, no network: a quick way to review the script engine.
 */
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(ROOT, "node_modules/.cache/homepage-v2/story.mjs");
await build({ stdin: { contents: `export { buildStory } from "./src/homepage-v2/engine/story"; export { FIXTURES } from "./src/homepage-v2/fixtures/fixtures";`, resolveDir: ROOT, loader: "ts" }, outfile: out, bundle: true, format: "esm", platform: "node", logLevel: "warning", loader: { ".json": "json" } });
const { buildStory, FIXTURES } = await import(pathToFileURL(out).href);
const only = process.argv[2];
for (const f of FIXTURES) {
  if (only && !f.id.startsWith(only)) continue;
  const st = buildStory(f.snapshot, f.auditId);
  const words = st.beats.flatMap((b) => b.lines).join(" ").split(/\s+/).length;
  console.log(`\n=== ${f.id} · ${st.domain} · score ${st.score} · ${st.beats.length} beats · ${words} words`);
  console.log("levels:", st.areas.map((a) => `${a.id}=${a.level ?? "-"}`).join(" "));
  for (const b of st.beats) {
    const extra = b.cards ? ` [${b.cards.map((c) => c.label).join(" | ")}]` : b.items ? ` [${b.items.join(" | ")}]` : b.bars ? ` [${b.bars.map((x) => `${x.label}:${x.score ?? "—"}`).join(" ")}]` : "";
    console.log(`  ${b.kind.padEnd(11)}${extra}`);
    for (const l of b.lines) console.log(`      “${l}”`);
  }
}
