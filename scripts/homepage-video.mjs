/**
 * node scripts/homepage-video.mjs [fixtureIdPrefix ...] [--format=16x9|9x16|both] [--stills-only] [--no-voice]
 * Preview renders of the homepage audit video v2 from the fixtures (src/homepage-v2/fixtures). Output: out/homepage-v2/.
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(ROOT);
if (fs.existsSync(".env")) process.loadEnvFile(".env");
const out = path.join(ROOT, "node_modules/.cache/homepage-v2/render.mjs");
await build({
  entryPoints: [path.join(ROOT, "src/homepage-v2/cli/render.ts")], outfile: out, bundle: true, format: "esm", platform: "node",
  packages: "external", logLevel: "warning", loader: { ".json": "json" }, jsx: "automatic",
});
await import(pathToFileURL(out).href);
