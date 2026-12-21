/**
 * atoz-prep-assets.cjs — builds the static helper textures for the "From A to Z" spec ad.
 *   public/atoz/grain.png   (film grain tile, 512x512, mid-grey noise)
 * Usage: node scripts/atoz-prep-assets.cjs
 */
const path = require("path");
const sharp = require(path.resolve(__dirname, "../../odito_backend/node_modules/sharp"));

const N = 512;
const buf = Buffer.alloc(N * N);
let s = 987654321;
for (let i = 0; i < buf.length; i++) {
  s = (s * 1664525 + 1013904223) >>> 0;
  const a = s / 4294967296;
  s = (s * 1664525 + 1013904223) >>> 0;
  const b = s / 4294967296;
  // gaussian-ish
  const g = (a + b - 1) * 0.5;
  buf[i] = Math.max(0, Math.min(255, Math.round(128 + g * 200)));
}
sharp(buf, { raw: { width: N, height: N, channels: 1 } })
  .png()
  .toFile(path.resolve(__dirname, "../public/atoz/grain.png"))
  .then(() => console.log("grain.png written"));
