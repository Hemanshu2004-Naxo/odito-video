/**
 * node scripts/full-audit-video.cjs <temp/<projectId>-input.json> [--props-only]
 * Renders the full audit video in the v2 design from a saved full-audit job. Output: out/full-audit-v2/.
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
process.chdir(ROOT);
require('dotenv').config({ quiet: true });
const AudioService = require('../services/audioService');

(async () => {
  const input = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const bundle = path.join(ROOT, 'node_modules/.cache/full-audit-v2/entry.cjs');
  require('esbuild').buildSync({ entryPoints: ['src/full-audit-v2/entry.ts'], outfile: bundle, bundle: true, format: 'cjs', platform: 'node', packages: 'external', logLevel: 'warning' });
  const localVoice = require('../shared/localVoice')(new AudioService());
  const { props, summary } = await require(bundle).prepareFullAuditRender({ slides: input.slidesWithAudio, publicDir: path.join(ROOT, 'public'), localVoice });
  fs.mkdirSync('out/full-audit-v2', { recursive: true });
  const base = `out/full-audit-v2/${input.projectId}`;
  fs.writeFileSync(`${base}-props.json`, JSON.stringify(props));
  fs.writeFileSync(`${base}-summary.json`, JSON.stringify(summary, null, 1));
  console.log(JSON.stringify(summary, null, 1));
  if (process.argv.includes('--props-only')) return;
  const r = spawnSync(process.execPath, ['node_modules/@remotion/cli/remotion-cli.js', 'render', 'src/index.ts', 'HomepageAuditV2', `${base}.mp4`, `--props=${base}-props.json`,
    '--codec', 'h264', '--pixel-format', 'yuv420p', '--crf', '20', '--public-dir=public', '--concurrency=4', '--log=error', '--overwrite'], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
})().catch((e) => { console.error(e); process.exit(1); });
