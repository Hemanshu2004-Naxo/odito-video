/**
 * capture-odito-screens.mjs
 * Re-captures the real Odito screens used by the OditoShowreel composition (public/odito-screens)
 * plus boxes.json (element boxes used to aim zooms/highlights). Needs the local app running:
 * frontend on :3000 and backend on :5000. Signs a short local session token for the project
 * owner with the backend's own token service; nothing is written to the database.
 *
 * Usage (from video/): node scripts/capture-odito-screens.mjs scripts/capture-odito-screens.plan.json
 */
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const VIDEO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND = path.resolve(VIDEO, '..', 'odito_backend');
const requireBackend = createRequire(path.join(BACKEND, 'package.json'));
requireBackend('dotenv').config({ path: path.join(BACKEND, '.env') });
const require = createRequire(path.resolve(VIDEO, '..', 'frontend', 'package.json'));
const { chromium } = require('playwright');
const { signAuthToken } = await import(pathToFileURL(path.join(BACKEND, 'src/modules/user/service/tokenService.js')).href);

const USER_ID = '6a9a70efea21775f3bfecbf0';
const PROJECT_ID = '6a9a772cbdec6b850de41bf7';
const OUT = path.join(VIDEO, 'public', 'odito-screens');
fs.mkdirSync(OUT, { recursive: true });

// route -> texts whose card boxes the video needs (zoom targets / highlight rings)
const PLAN = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8'));
const token = signAuthToken({ _id: USER_ID, roleId: 5 });

const browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2, colorScheme: 'dark' });
await ctx.addInitScript(([t, p]) => {
  localStorage.setItem('token', t);
  localStorage.setItem('odito-active-project', p);
  // Hide the Next.js dev overlay badge: dev tooling, not product UI.
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('style');
    s.textContent = 'nextjs-portal{display:none!important}';
    document.head.appendChild(s);
  });
}, [token, PROJECT_ID]);
const page = await ctx.newPage();
const boxes = fs.existsSync(path.join(OUT, 'boxes.json')) ? JSON.parse(fs.readFileSync(path.join(OUT, 'boxes.json'), 'utf8')) : {};
for (const [name, spec] of Object.entries(PLAN)) {
  try {
    await page.goto('http://localhost:3000' + spec.route, { waitUntil: 'networkidle', timeout: 90000 });
  } catch { console.log('goto timeout', spec.route); }
  await page.waitForTimeout(7000);
  await page.mouse.move(1919, 1079);
  await page.screenshot({ path: path.join(OUT, name + '.png') });
  boxes[name] = {};
  for (const text of spec.texts || []) {
    const loc = page.getByText(text, { exact: false }).first();
    try {
      const b = await loc.evaluate((el) => {
        const r0 = el.getBoundingClientRect();
        let card = el;
        for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
          const cs = getComputedStyle(n);
          const r = n.getBoundingClientRect();
          if (parseFloat(cs.borderRadius) > 4 && (cs.borderTopWidth !== '0px' || cs.backgroundColor !== 'rgba(0, 0, 0, 0)') && r.width > r0.width + 8) { card = n; break; }
        }
        const rc = card.getBoundingClientRect();
        const f = (r) => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) });
        return { text: f(r0), card: f(rc) };
      }, null, { timeout: 4000 });
      boxes[name][text] = b;
    } catch { console.log('  not found:', name, text); }
  }
  console.log('captured', name);
}
fs.writeFileSync(path.join(OUT, 'boxes.json'), JSON.stringify(boxes, null, 1));
await browser.close();
