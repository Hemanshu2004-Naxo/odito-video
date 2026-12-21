/**
 * generate-showreel-score.mjs
 * Synthesises the original 120 BPM soundtrack for the OditoShowreel composition — no samples,
 * no licensed audio. Every hit is placed on the video's frame grid (30 fps, 15 frames per beat)
 * so cuts, slams and wipes in src/showreel line up with the music.
 *
 * Output: public/showreel/odito-showreel-score.wav (44.1 kHz, 16-bit stereo)
 * Usage:  node scripts/generate-showreel-score.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "showreel", "odito-showreel-score.wav");

const SR = 44100;
const FPS = 30;
const TOTAL_FRAMES = 1980;
const LEN = Math.ceil((TOTAL_FRAMES / FPS) * SR);
const BEAT_F = 15;
const sec = (frame) => frame / FPS;

const L = new Float32Array(LEN);
const R = new Float32Array(LEN);
const sendL = new Float32Array(LEN); // reverb send
const sendR = new Float32Array(LEN);
const duckBus = { L: new Float32Array(LEN), R: new Float32Array(LEN) }; // sidechained instruments

let seed = 1234567;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const noise = () => rnd() * 2 - 1;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

const add = (buf, i, v) => {
  if (i >= 0 && i < LEN) buf[i] += v;
};
const put = (i, v, pan = 0, send = 0, bus = null) => {
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  const tl = bus ? bus.L : L;
  const tr = bus ? bus.R : R;
  add(tl, i, v * gl);
  add(tr, i, v * gr);
  if (send) {
    add(sendL, i, v * gl * send);
    add(sendR, i, v * gr * send);
  }
};

// Chamberlin state-variable filter
const svf = () => {
  let low = 0;
  let band = 0;
  return (x, cutoff, q = 0.7) => {
    const f = 2 * Math.sin((Math.PI * Math.min(cutoff, SR / 6)) / SR);
    low += f * band;
    const high = x - low - q * band;
    band += f * high;
    return { low, band, high };
  };
};

// ---------- instruments ----------
const kick = (frame, amp = 1) => {
  const s0 = Math.round(sec(frame) * SR);
  let ph = 0;
  const n = Math.round(0.5 * SR);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const f = 44 + 120 * Math.exp(-t * 32);
    ph += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t * 6.5);
    const click = k < 90 ? noise() * 0.25 * (1 - k / 90) : 0;
    put(s0 + k, (Math.tanh(Math.sin(ph) * 1.6) * env + click) * 0.9 * amp);
  }
};

const snare = (frame, amp = 1) => {
  const s0 = Math.round(sec(frame) * SR);
  const f = svf();
  const n = Math.round(0.35 * SR);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const nz = f(noise(), 4200, 0.5).band * Math.exp(-t * 16);
    const tone = Math.sin(2 * Math.PI * 185 * t) * Math.exp(-t * 28) * 0.5;
    put(s0 + k, (nz * 0.55 + tone) * 0.42 * amp, 0, 0.35);
  }
};

const hat = (frame, amp = 1, open = false) => {
  const s0 = Math.round(sec(frame) * SR);
  const f = svf();
  const n = Math.round((open ? 0.22 : 0.06) * SR);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const hp = f(noise(), 7800, 0.4).high;
    put(s0 + k, hp * Math.exp(-t * (open ? 14 : 70)) * 0.16 * amp, 0.25, 0.08);
  }
};

const riser = (fromFrame, toFrame, amp = 1) => {
  const s0 = Math.round(sec(fromFrame) * SR);
  const n = Math.round(sec(toFrame - fromFrame) * SR);
  const f = svf();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const cut = 300 + 7000 * p * p;
    const nz = f(noise(), cut, 0.25).band;
    ph += (2 * Math.PI * (180 + 900 * p * p)) / SR;
    const v = (nz * 0.45 + Math.sin(ph) * 0.08) * p * p * amp;
    put(s0 + k, v, Math.sin(p * 12) * 0.3, 0.3);
  }
};

const impact = (frame, amp = 1) => {
  const s0 = Math.round(sec(frame) * SR);
  const n = Math.round(2.4 * SR);
  let ph = 0;
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (32 + 70 * Math.exp(-t * 9))) / SR;
    const boom = Math.tanh(Math.sin(ph) * 2) * Math.exp(-t * 2.2);
    const air = f(noise(), 1800, 0.6).low * Math.exp(-t * 3.5) * 0.5;
    put(s0 + k, (boom * 0.85 + air) * amp, 0, 0.5);
  }
};

const pluck = (frame, midi, amp = 1, pan = 0) => {
  const s0 = Math.round(sec(frame) * SR);
  const n = Math.round(0.5 * SR);
  const fr = mtof(midi);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const saw = ((t * fr) % 1) * 2 - 1;
    const sq = Math.sign(Math.sin(2 * Math.PI * fr * t * 1.0)) * 0.3;
    const cut = 600 + 5200 * Math.exp(-t * 18);
    const v = f(saw * 0.7 + sq, cut, 0.6).low * Math.exp(-t * 9) * 0.16 * amp;
    put(s0 + k, v, pan, 0.45, duckBus);
  }
};

// ---------- harmony ----------
// Am9 → Fmaj7(#11) → Cadd9 → G6, two bars each (120 frames).
const CHORDS = [
  { root: 45, pad: [57, 60, 64, 67, 71] },
  { root: 41, pad: [57, 60, 64, 65, 69] },
  { root: 48, pad: [55, 60, 62, 64, 67] },
  { root: 43, pad: [55, 59, 62, 64, 67] },
];
const chordAt = (frame) => CHORDS[Math.floor(Math.max(0, frame) / 120) % 4];

const pad = (fromFrame, toFrame, level = (fr) => 1) => {
  const s0 = Math.round(sec(fromFrame) * SR);
  const s1 = Math.round(sec(toFrame) * SR);
  const fl = svf();
  const fr2 = svf();
  const phases = new Float64Array(5 * 3);
  let cur = null;
  let prevNotes = null;
  for (let i = s0; i < s1 && i < LEN; i++) {
    const frame = (i / SR) * FPS;
    const ch = chordAt(frame);
    if (ch !== cur) {
      prevNotes = cur;
      cur = ch;
    }
    let vl = 0;
    let vr = 0;
    ch.pad.forEach((m, v) => {
      for (let d = 0; d < 3; d++) {
        const det = (d - 1) * 0.11;
        const fr = mtof(m + det);
        const idx = v * 3 + d;
        phases[idx] = (phases[idx] + fr / SR) % 1;
        const s = phases[idx] * 2 - 1;
        if (d === 0) vl += s;
        else if (d === 2) vr += s;
        else {
          vl += s * 0.5;
          vr += s * 0.5;
        }
      }
    });
    const lv = level(frame);
    const swell = 0.75 + 0.25 * Math.sin((frame / 60) * Math.PI);
    const cut = 700 + 900 * lv * swell;
    const a = fl(vl, cut, 0.9).low;
    const b = fr2(vr, cut, 0.9).low;
    const attack = Math.min(1, (i - s0) / (SR * 1.2));
    const release = Math.min(1, (s1 - i) / (SR * 0.4));
    const g = 0.03 * lv * attack * release;
    add(duckBus.L, i, a * g);
    add(duckBus.R, i, b * g);
    add(sendL, i, a * g * 0.6);
    add(sendR, i, b * g * 0.6);
  }
};

const bass = (fromFrame, toFrame, eighths = true) => {
  const step = eighths ? BEAT_F / 2 : BEAT_F;
  for (let fr = fromFrame; fr < toFrame; fr += step) {
    const ch = chordAt(fr);
    const s0 = Math.round(sec(fr) * SR);
    const n = Math.round(sec(step) * SR * 0.95);
    const freq = mtof(ch.root - 12 + (Math.round(fr / step) % 4 === 3 ? 12 : 0));
    const f = svf();
    for (let k = 0; k < n; k++) {
      const t = k / SR;
      const saw = ((t * freq) % 1) * 2 - 1;
      const sub = Math.sin(2 * Math.PI * freq * t);
      const v = (f(saw, 260 + 900 * Math.exp(-t * 20), 0.8).low * 0.6 + sub * 0.7) * Math.min(1, k / 80) * Math.exp(-t * 2.5) * 0.22;
      add(duckBus.L, s0 + k, v);
      add(duckBus.R, s0 + k, v);
    }
  }
};

const arp = (fromFrame, toFrame, amp = 1, every = BEAT_F / 4) => {
  let k = 0;
  for (let fr = fromFrame; fr < toFrame; fr += every, k++) {
    const notes = chordAt(fr).pad;
    const m = notes[(k * 3) % notes.length] + (k % 8 >= 4 ? 12 : 0);
    pluck(Math.round(fr), m, amp * (k % 4 === 0 ? 1 : 0.65), k % 2 ? 0.45 : -0.45);
  }
};

const groove = (fromFrame, toFrame, { snareOn = true, hats = true, kickAmp = 1 } = {}) => {
  for (let fr = fromFrame; fr < toFrame; fr += BEAT_F) {
    const beat = Math.round(fr / BEAT_F);
    kick(fr, kickAmp);
    kicks.push(fr);
    if (snareOn && beat % 2 === 1) snare(fr, 0.9);
    if (hats) {
      hat(fr + BEAT_F / 2, 1, beat % 4 === 3);
      hat(fr + BEAT_F / 4, 0.45);
      hat(fr + (3 * BEAT_F) / 4, 0.45);
    }
  }
};

// ---------- arrangement (frames match src/showreel/theme.ts) ----------
const kicks = [];
const hitKick = (fr, a = 1) => {
  kick(fr, a);
  kicks.push(fr);
};

// 0–120 hook: word slams, rising tension
pad(0, 1980, (fr) => {
  if (fr < 120) return 0.35 + 0.4 * (fr / 120);
  if (fr >= 1110 && fr < 1200) return 1.2;
  if (fr >= 1860) return 1.15;
  return 0.85;
});
[15, 30, 45].forEach((f) => hitKick(f, 0.9));
snare(45, 0.6);
riser(60, 120, 0.7);

// 120–240 logo: impact, half-time pulse
impact(120, 1);
for (let f = 150; f < 240; f += BEAT_F * 2) hitKick(f, 0.8);
arp(150, 240, 0.6, BEAT_F / 2);
riser(196, 240, 0.6);

// 240–1050 full groove
groove(240, 1050);
bass(240, 1050);
arp(390, 1050, 0.7);
// transition accents
[630, 930].forEach((f) => impact(f, 0.35));

// 1050–1110 build into the AI section
for (let f = 1050; f < 1080; f += BEAT_F / 2) hitKick(f, 0.8);
for (let f = 1080; f < 1110; f += BEAT_F / 4) {
  kick(f, 0.55);
  kicks.push(f);
  snare(f, 0.35);
}
riser(1030, 1110, 1);

// 1110–1200 breath: no drums, big pad + arp; 1200 drop
impact(1110, 1.1);
arp(1110, 1200, 0.85);
groove(1200, 1440);
bass(1200, 1440);
arp(1200, 1440, 0.9);
[1200, 1215, 1230].forEach((f) => impact(f, 0.25));

// 1440–1470 fill, 1470–1740 groove
for (let f = 1440; f < 1470; f += BEAT_F / 2) {
  kick(f, 0.7);
  kicks.push(f);
  snare(f + BEAT_F / 4, 0.4);
}
groove(1470, 1710);
bass(1470, 1740);
arp(1470, 1740, 0.75);
riser(1680, 1740, 1);
for (let f = 1710; f < 1740; f += BEAT_F / 2) hitKick(f, 0.7);

// 1740–1980 finale: impact, half-time pulse under the lock-up, then the chord rings out
impact(1740, 1.2);
for (let f = 1770; f < 1860; f += BEAT_F * 2) hitKick(f, 0.75);
arp(1760, 1860, 0.7, BEAT_F / 2);
bass(1740, 1860, false);
impact(1860, 0.5);
pluck(1860, 69, 1.2, 0);
pluck(1860, 76, 1.0, 0.3);
pluck(1860, 81, 0.9, -0.3);

// ---------- sidechain the pad/bass/arp bus against every kick ----------
kicks.sort((a, b) => a - b);
let ki = 0;
let last = -1e9;
for (let i = 0; i < LEN; i++) {
  const fr = (i / SR) * FPS;
  while (ki < kicks.length && kicks[ki] <= fr) last = kicks[ki++];
  const dt = (fr - last) / FPS;
  const duck = 1 - 0.55 * Math.exp(-dt * 9);
  L[i] += duckBus.L[i] * duck;
  R[i] += duckBus.R[i] * duck;
}

// ---------- Schroeder reverb on the send bus ----------
const reverb = (input, offsets) => {
  const out = new Float32Array(LEN);
  const combs = offsets.combs.map((d) => ({ buf: new Float32Array(d), i: 0, fb: 0.83, lp: 0 }));
  const aps = offsets.aps.map((d) => ({ buf: new Float32Array(d), i: 0 }));
  for (let n = 0; n < LEN; n++) {
    const x = input[n] * 0.25;
    let s = 0;
    for (const c of combs) {
      const y = c.buf[c.i];
      c.lp = y * 0.65 + c.lp * 0.35;
      c.buf[c.i] = x + c.lp * c.fb;
      c.i = (c.i + 1) % c.buf.length;
      s += y;
    }
    for (const a of aps) {
      const b = a.buf[a.i];
      const y = -s + b;
      a.buf[a.i] = s + b * 0.5;
      a.i = (a.i + 1) % a.buf.length;
      s = y;
    }
    out[n] = s;
  }
  return out;
};
const wetL = reverb(sendL, { combs: [1557, 1617, 1491, 1422], aps: [225, 556] });
const wetR = reverb(sendR, { combs: [1580, 1640, 1514, 1445], aps: [248, 579] });

// ---------- master ----------
let peak = 0;
for (let i = 0; i < LEN; i++) {
  L[i] = Math.tanh((L[i] + wetL[i] * 0.9) * 1.15);
  R[i] = Math.tanh((R[i] + wetR[i] * 0.9) * 1.15);
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
}
const gain = 0.89 / peak;
const pcm = Buffer.alloc(44 + LEN * 4);
pcm.write("RIFF", 0);
pcm.writeUInt32LE(36 + LEN * 4, 4);
pcm.write("WAVEfmt ", 8);
pcm.writeUInt32LE(16, 16);
pcm.writeUInt16LE(1, 20);
pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24);
pcm.writeUInt32LE(SR * 4, 28);
pcm.writeUInt16LE(4, 32);
pcm.writeUInt16LE(16, 34);
pcm.write("data", 36);
pcm.writeUInt32LE(LEN * 4, 40);
for (let i = 0; i < LEN; i++) {
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * gain)) * 32767), 44 + i * 4);
  pcm.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * gain)) * 32767), 46 + i * 4);
}
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, pcm);
console.log(`[score] ${OUT}  ${(LEN / SR).toFixed(2)}s  peak-normalised x${gain.toFixed(2)}  kicks=${kicks.length}`);
