/**
 * npm run report -- --project <id> [--format 16x9|9x16] [--force] [--no-voice]
 * Bundles src/report/cli/report.ts with esbuild (TypeScript, node packages external) and runs it with video/.env.
 */
import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import fs from "node:fs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(ROOT);
if (fs.existsSync(".env")) process.loadEnvFile(".env");
const out = path.join(ROOT, "node_modules/.cache/report/cli.mjs");
await build({
  entryPoints: [path.join(ROOT, "src/report/cli/report.ts")], outfile: out, bundle: true, format: "esm", platform: "node",
  packages: "external", logLevel: "warning", loader: { ".json": "json" },
});
await import(pathToFileURL(out).href);
