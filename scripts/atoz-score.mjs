/**
 * atoz-score.mjs — the whole soundtrack of the "From A to Z" spec ad, made in code (no samples).
 *  • Music: original, warm/optimistic, 100 BPM (bar = 2.4 s), F major. Felt keys, plucks, sub + pad
 *    from frame 0; kick/claps/hats from the drop (7.20); lift on the box landing (12.00); a breath
 *    at 16.50 (only a reversed swell); full warm chord + low hit on 16.80 ringing under the end card.
 *  • SFX: ~90 synthesized cues — every visible move has a sound. Nothing but the hero hit within
 *    60 ms of 16.80.
 *  • VO: the ElevenLabs lines from src/atoz/narration.generated.ts, placed at their start times.
 *  • Mix: music ducked so it sits ≥ 12 dB under every word; master normalised to −14 LUFS
 *    (BS.1770 K-weighted, gated) with a peak limiter at −1.25 dBFS (sample peak, 4x-interp check).
 * Writes public/atoz/atoz-mix.wav + stems (music / sfx / vo) and src/atoz/score.generated.ts.
 * Usage: node scripts/atoz-score.mjs
 */
import fs from "fs";
import path from "path";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "atoz");
const FFMPEG = path.join(ROOT, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe");
const SR = 44100;
const DUR = 21.2;
const LEN = Math.ceil(DUR * SR);
const BEAT = 0.6;
const HERO = 16.8;

// ---------- buses ----------
const bus = () => ({ L: new Float32Array(LEN), R: new Float32Array(LEN) });
const music = bus();
const sfx = bus();
const vo = bus();
const verbSend = bus();

let seed = 20261121;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const noise = () => rnd() * 2 - 1;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const put = (b, i, v, pan = 0, send = 0) => {
  if (i < 0 || i >= LEN) return;
  const gl = Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = Math.sin(((pan + 1) * Math.PI) / 4);
  b.L[i] += v * gl;
  b.R[i] += v * gr;
  if (send) {
    verbSend.L[i] += v * gl * send;
    verbSend.R[i] += v * gr * send;
  }
};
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
const S = (sec) => Math.round(sec * SR);

// ======================= MUSIC =======================
// I – V/3 – vi – IV in F, one chord per bar (2.4 s)
const CHORDS = [
  [53, 57, 60, 65], // F
  [52, 55, 60, 64], // C/E
  [50, 57, 62, 65], // Dm
  [46, 58, 62, 65], // Bb
  [53, 57, 60, 65],
  [52, 55, 60, 64],
  [50, 57, 62, 65],
  [46, 58, 62, 65],
];
const chordAt = (t) => CHORDS[Math.min(CHORDS.length - 1, Math.floor(t / 2.4))];

const feltKey = (b, t0, midi, dur, amp, pan = 0) => {
  const f = mtof(midi);
  const n = S(dur + 1.2);
  const lp = svf();
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.012) * Math.exp(-t * 2.2) * (t > dur ? Math.exp(-(t - dur) * 6) : 1);
    const x = Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 5) + 0.12 * Math.sin(6 * Math.PI * f * t) * Math.exp(-t * 8);
    const v = lp(x, 1800 + 2200 * Math.exp(-t * 6), 0.6).low;
    put(b, S(t0) + k, v * env * amp, pan, 0.35);
  }
};
const pluck = (b, t0, midi, amp, pan = 0) => {
  const f = mtof(midi);
  const n = S(0.6);
  const lp = svf();
  let ph = 0;
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    ph += f / SR;
    const saw = 2 * (ph % 1) - 1;
    const v = lp(saw, 700 + 5200 * Math.exp(-t * 18), 0.5).low;
    put(b, S(t0) + k, v * Math.exp(-t * 7) * amp, pan, 0.3);
  }
};
const padChord = (b, t0, dur, notes, amp) => {
  const n = S(dur);
  const lp = svf();
  const lp2 = svf();
  const phs = notes.flatMap(() => [rnd(), rnd()]);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.6) * Math.min(1, (dur - t) / 0.6);
    let l = 0;
    let r = 0;
    notes.forEach((m, j) => {
      const f = mtof(m + 12);
      const a = 2 * (((phs[j * 2] + f * 1.003 * t) % 1)) - 1;
      const c = 2 * (((phs[j * 2 + 1] + f * 0.997 * t) % 1)) - 1;
      l += a;
      r += c;
    });
    const cut = 900 + 300 * Math.sin(t * 0.8);
    put(b, S(t0) + k, lp(l, cut, 0.8).low * env * amp, -0.6, 0.4);
    put(b, S(t0) + k, lp2(r, cut, 0.8).low * env * amp, 0.6, 0.4);
  }
};
const sub = (b, t0, midi, dur, amp) => {
  const f = mtof(midi);
  const n = S(dur);
  for (let k = 0; k < n; k++) {
    const t = k / SR;
    const env = Math.min(1, t / 0.03) * Math.min(1, (dur - t) / 0.08);
    put(b, S(t0) + k, Math.sin(2 * Math.PI * f * t) * env * amp);
  }
};
const kick = (b, t0, amp = 1) => {
  let ph = 0;
  for (let k = 0; k < S(0.45); k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (46 + 110 * Math.exp(-t * 30))) / SR;
    put(b, S(t0) + k, Math.tanh(Math.sin(ph) * 1.5) * Math.exp(-t * 7) * amp + (k < 70 ? noise() * 0.15 * amp : 0));
  }
};
const clap = (b, t0, amp = 1) => {
  const f = svf();
  for (let k = 0; k < S(0.3); k++) {
    const t = k / SR;
    const burst = t < 0.03 ? (Math.floor(t / 0.009) % 2 ? 0.6 : 1) : 1;
    put(b, S(t0) + k, f(noise(), 1500, 0.6).band * Math.exp(-t * 18) * burst * 0.55 * amp, 0.1, 0.45);
  }
};
const hat = (b, t0, amp = 1, pan = 0.3) => {
  const f = svf();
  for (let k = 0; k < S(0.06); k++) {
    const t = k / SR;
    put(b, S(t0) + k, f(noise(), 8000, 0.4).high * Math.exp(-t * 75) * 0.14 * amp, pan, 0.05);
  }
};

// keys + plucks + pad + sub (frame 0 → breath at 16.5)
for (let bar = 0; bar < 7; bar++) {
  const t0 = bar * 2.4;
  const ch = CHORDS[bar];
  const tail = Math.min(2.4, 16.5 - t0);
  if (tail <= 0) break;
  padChord(music, t0, tail + 0.3, ch.slice(1), 0.018);
  sub(music, t0, ch[0] - 12, Math.min(tail, 2.35), 0.16);
  // felt keys: chord on beat 1, arpeggio notes on 2-4
  ch.slice(1).forEach((m, j) => feltKey(music, t0 + j * 0.012, m + 12, 0.9, 0.05, -0.3 + j * 0.3));
  [1, 2, 3].forEach((bt) => {
    if (t0 + bt * BEAT < 16.4) feltKey(music, t0 + bt * BEAT, ch[(bt % 3) + 1] + 24, 0.3, 0.032, bt % 2 ? 0.4 : -0.4);
  });
  // plucks on 8ths from the search onwards
  if (t0 >= 2.4)
    for (let e = 0; e < 8; e++) {
      const tt = t0 + e * 0.3;
      if (tt >= 16.45) break;
      pluck(music, tt, ch[[1, 2, 3, 2][e % 4]] + 24, e % 2 ? 0.045 : 0.06, e % 2 ? 0.5 : -0.5);
    }
}
// drums from the drop
for (let bt = 0; ; bt++) {
  const t = 7.2 + bt * BEAT;
  if (t >= 16.45) break;
  kick(music, t, 0.75);
  if (bt % 2 === 1) clap(music, t, 0.8);
  hat(music, t + 0.3, 0.9);
  hat(music, t + 0.15, 0.4, -0.3);
  hat(music, t + 0.45, 0.4, -0.3);
}
// the lift when the box lands (12.00): riser into it, extra octave keys after
{
  const f = svf();
  for (let k = 0; k < S(1.2); k++) {
    const p = k / S(1.2);
    put(music, S(10.8) + k, f(noise(), 400 + 6000 * p * p, 0.3).band * p * p * 0.18, Math.sin(p * 9) * 0.3, 0.3);
  }
  [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1].forEach((d, i) => feltKey(music, 12.0 + d, [77, 81, 84, 81][i % 4], 0.25, 0.03, i % 2 ? 0.5 : -0.5));
}
// breath: reversed swell 16.1 → 16.78 (ends 20 ms before the hit)
{
  const n = S(0.68);
  const lp = svf();
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const t = (n - k) / SR;
    let v = 0;
    [65, 69, 72, 77].forEach((m) => (v += Math.sin(2 * Math.PI * mtof(m) * t)));
    v = v * 0.25 + lp(noise(), 900 + 4000 * p, 0.4).band * 0.6;
    put(music, S(16.1) + k, v * Math.pow(p, 3) * 0.12, 0, 0.5);
  }
}
// hero: full warm chord + low hit, ringing under the end card
{
  const ch = [41, 53, 57, 60, 65, 69, 72];
  ch.forEach((m, j) => feltKey(music, HERO, m + (j ? 0 : 0), 4.4 - j * 0.1, j ? 0.055 : 0.0, -0.6 + j * 0.2));
  padChord(music, HERO, DUR - HERO, [53, 57, 60, 65], 0.022);
  sub(music, HERO, 29, 3.6, 0.22);
  let ph = 0;
  const f = svf();
  for (let k = 0; k < S(3.5); k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (34 + 60 * Math.exp(-t * 10))) / SR;
    put(music, S(HERO) + k, (Math.tanh(Math.sin(ph) * 2) * Math.exp(-t * 1.6) * 0.5 + f(noise(), 1400, 0.6).low * Math.exp(-t * 4) * 0.25), 0, 0.5);
  }
}

// ======================= SFX =======================
const cues = [];
const cue = (name, t, fn) => {
  cues.push([name, t]);
  fn(t);
};
const whoosh = (t0, dur, amp = 1, pan0 = -0.6, pan1 = 0.6, fLo = 300, fHi = 3500) => {
  const n = S(dur);
  const f = svf();
  for (let k = 0; k < n; k++) {
    const p = k / n;
    const env = Math.sin(Math.PI * Math.pow(p, 0.8));
    const cut = fLo + (fHi - fLo) * Math.sin(Math.PI * p);
    put(sfx, S(t0) + k, f(noise(), cut, 0.35).band * env * env * 0.5 * amp, pan0 + (pan1 - pan0) * p, 0.25);
  }
};
const tick = (t0, amp = 1, freq = 3200, pan = 0) => {
  for (let k = 0; k < S(0.03); k++) {
    const t = k / SR;
    put(sfx, S(t0) + k, (Math.sin(2 * Math.PI * freq * t) * 0.6 + noise() * 0.4) * Math.exp(-t * 260) * 0.22 * amp, pan, 0.05);
  }
};
const click = (t0, amp = 1) => {
  tick(t0, 1.6 * amp, 2100);
  for (let k = 0; k < S(0.05); k++) {
    const t = k / SR;
    put(sfx, S(t0) + k, Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 80) * 0.25 * amp);
  }
};
const thud = (t0, amp = 1, f0 = 70) => {
  let ph = 0;
  const lp = svf();
  for (let k = 0; k < S(0.5); k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (f0 + 60 * Math.exp(-t * 25))) / SR;
    put(sfx, S(t0) + k, (Math.sin(ph) * Math.exp(-t * 9) * 0.7 + lp(noise(), 600, 0.7).low * Math.exp(-t * 20) * 0.5) * amp, 0, 0.15);
  }
};
const cardboard = (t0, amp = 1) => {
  thud(t0, 0.9 * amp, 62);
  const bp = svf();
  for (let k = 0; k < S(0.35); k++) {
    const t = k / SR;
    const crackle = rnd() < 0.02 ? noise() * 3 : 0;
    put(sfx, S(t0) + k, (bp(noise(), 900 + 600 * Math.exp(-t * 10), 0.8).band * 0.6 + crackle * 0.1) * Math.exp(-t * 11) * 0.5 * amp, 0.1, 0.1);
  }
};
const chime = (t0, notes, amp = 1, gap = 0.07) => notes.forEach((m, i) => feltKey(sfx, t0 + i * gap, m, 0.25, 0.07 * amp, i % 2 ? 0.3 : -0.3));
const sparkle = (t0, dur, amp = 1) => {
  for (let i = 0; i < Math.round(dur * 30); i++) tick(t0 + rnd() * dur, 0.35 * amp, 5000 + rnd() * 4000, noise());
};
const impact = (t0, amp = 1) => {
  let ph = 0;
  const f = svf();
  for (let k = 0; k < S(1.6); k++) {
    const t = k / SR;
    ph += (2 * Math.PI * (38 + 90 * Math.exp(-t * 14))) / SR;
    put(sfx, S(t0) + k, (Math.tanh(Math.sin(ph) * 2.2) * Math.exp(-t * 3) * 0.8 + f(noise(), 2500, 0.5).low * Math.exp(-t * 9) * 0.6) * amp, 0, 0.45);
  }
};
const riseTone = (t0, dur, f0, f1, amp = 1) => {
  let ph = 0;
  for (let k = 0; k < S(dur); k++) {
    const p = k / S(dur);
    ph += (2 * Math.PI * (f0 + (f1 - f0) * p)) / SR;
    put(sfx, S(t0) + k, Math.sin(ph) * Math.sin(Math.PI * p) * 0.08 * amp, -0.4 + 0.8 * p, 0.2);
  }
};
const pop = (t0, amp = 1) => {
  for (let k = 0; k < S(0.12); k++) {
    const t = k / SR;
    put(sfx, S(t0) + k, Math.sin(2 * Math.PI * (500 + 900 * Math.exp(-t * 40)) * t) * Math.exp(-t * 35) * 0.3 * amp, 0, 0.2);
  }
};

// S1
cue("rush", -0.05, (t) => whoosh(0, 0.19, 1.6, 0, 0, 800, 6000));
cue("slam", 0.17, (t) => impact(t, 1.1));
cue("shards", 0.18, (t) => sparkle(t, 0.45, 1.2));
cue("reveal swipe", 0.23, (t) => whoosh(t, 0.46, 0.7, -0.7, 0.7, 1500, 7000));
// S2
cue("logo rise", 1.6, (t) => whoosh(t, 0.6, 0.6, 0, 0, 400, 2500));
cue("peel", 1.72, (t) => riseTone(t, 0.6, 900, 500, 0.8));
cue("phone rise", 1.9, (t) => whoosh(t, 0.5, 0.7, 0, 0, 200, 1800));
cue("phone land", 2.4, (t) => thud(t, 0.55, 90));
const per = (3.26 - 2.5) / 19;
for (let i = 0; i < 19; i++) cue(`key ${i}`, 2.5 + i * per, (t) => tick(t, 0.9 + rnd() * 0.3, 2600 + rnd() * 900, 0.1));
cue("submit", 3.3, (t) => click(t, 0.8));
for (let i = 0; i < 6; i++) cue(`card ${i}`, 3.4 + i * 0.07, (t) => whoosh(t, 0.35, 0.45, -0.5 + i * 0.2, 0.5 - i * 0.2, 600, 3500));
cue("cards settle", 4.1, (t) => tick(t, 0.6, 1800));
cue("trace", 3.86, (t) => riseTone(t, 0.56, 700, 1400, 0.7));
cue("push", 4.3, (t) => whoosh(t, 0.55, 0.6, 0, 0, 300, 2000));
// S3
cue("page land", 4.86, (t) => thud(t, 0.3, 120));
cue("glide", 5.0, (t) => whoosh(t, 0.5, 0.4, -0.3, 0.3, 300, 1500));
cue("fill", 5.5, (t) => riseTone(t, 0.47, 400, 1200, 1.2));
cue("tap", 6.03, (t) => click(t, 1.2));
cue("success", 6.12, (t) => chime(t, [84, 88, 91], 1));
cue("sheet", 6.1, (t) => whoosh(t, 0.35, 0.35, 0, 0, 800, 3000));
cue("shoot", 6.52, (t) => whoosh(t, 0.35, 0.9, 0, 0, 1500, 7000));
cue("fly through", 6.75, (t) => whoosh(t, 0.6, 1.3, -0.4, 0.4, 200, 5000));
// S4
cue("drop", 7.2, (t) => impact(t, 0.45));
cue("swoop", 7.3, (t) => whoosh(t, 1.0, 0.6, -0.8, 0.8, 200, 1600));
for (let i = 0; i < 8; i++) cue(`block ${i}`, 7.35 + i * 0.09, (t) => thud(t, 0.12, 60 + i * 6));
cue("route", 7.6, (t) => whoosh(t, 2.0, 0.45, -0.6, 0.6, 500, 2500));
[8.15, 8.55, 8.95, 9.3].forEach((tt, i) => cue(`route turn ${i}`, tt, (t) => tick(t, 0.5, 2200)));
cue("card in", 7.85, (t) => whoosh(t, 0.3, 0.3, 0, 0, 1000, 4000));
cue("tracker", 8.7, (t) => tick(t, 0.9, 1600));
cue("pin", 9.6, (t) => pop(t, 1.2));
cue("dive", 9.62, (t) => whoosh(t, 0.45, 0.9, 0, 0, 200, 3000));
// S5
cue("boards", 10.0, (t) => whoosh(t, 0.42, 0.55, -0.3, 0.1, 1200, 5000));
cue("wrap", 10.36, (t) => whoosh(t, 0.36, 0.6, 0.6, -0.6, 1500, 6000));
cue("smile land", 10.83, (t) => tick(t, 1.0, 1400));
cue("ink", 10.86, (t) => riseTone(t, 0.5, 600, 300, 0.5));
cue("hover", 10.9, (t) => whoosh(t, 1.1, 0.25, 0, 0, 150, 600));
cue("cardboard thud", 12.0, (t) => cardboard(t, 1.2));
cue("notification", 12.25, (t) => chime(t, [88, 93], 1.1, 0.09));
cue("defocus", 13.05, (t) => whoosh(t, 0.45, 0.5, 0, 0, 300, 2500));
// S6
for (let i = 0; i < 18; i += 3) cue(`letter ${i}`, 13.32 + i * 0.028, (t) => tick(t, 0.4, 3500));
cue("settle", 14.05, (t) => sparkle(t, 0.4, 0.8));
cue("reform", 14.8, (t) => whoosh(t, 0.45, 0.6, 0, 0, 500, 3500));
cue("A→Z swipe", 15.2, (t) => whoosh(t, 0.8, 0.9, -0.8, 0.8, 900, 6000));
cue("hook", 15.95, (t) => tick(t, 0.8, 2400));
// S7 (nothing within 60 ms of 16.80 but the hero hit, which lives in the music)
cue("logo pass", 17.4, (t) => sparkle(t, 1.2, 0.35));
cue("defocus out", 18.55, (t) => whoosh(t, 0.6, 0.35, 0, 0, 300, 1500));
cue("dot", 18.65, (t) => chime(t, [96], 0.5));
cue("end card", 19.5, (t) => chime(t, [77, 84], 0.45, 0.12));
for (const [n, t] of cues) if (Math.abs(t - HERO) < 0.06) throw new Error(`cue ${n} too close to the hero hit`);

// ======================= VO =======================
const narr = fs.readFileSync(path.join(ROOT, "src", "atoz", "narration.generated.ts"), "utf8");
const NARR = JSON.parse(narr.slice(narr.indexOf("= [") + 2,narr.lastIndexOf("]") + 1));
const readWavMono = (file) => {
  const b = fs.readFileSync(file);
  let o = 12;
  let data = null;
  while (o < b.length) {
    const id = b.toString("ascii", o, o + 4);
    const sz = b.readUInt32LE(o + 4);
    if (id === "data") data = b.subarray(o + 8, o + 8 + sz);
    o += 8 + sz;
  }
  const out = new Float32Array(data.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = data.readInt16LE(i * 2) / 32768;
  return out;
};
const tmp = path.join(OUT, "vo", "_tmp.wav");
const voWindows = [];
for (const n of NARR) {
  execFileSync(FFMPEG, ["-v", "error", "-y", "-i", path.join(ROOT, "public", n.file), "-ac", "1", "-ar", String(SR), "-c:a", "pcm_s16le", tmp], { cwd: path.dirname(FFMPEG) });
  const x = readWavMono(tmp);
  const s0 = S(n.from);
  for (let i = 0; i < x.length; i++) put(vo, s0 + i, x[i] * 1.0);
  voWindows.push([n.from, n.from + x.length / SR]);
}
fs.rmSync(tmp, { force: true });

// ======================= reverb (simple stereo FDN-ish) =======================
const reverb = (src, dst, amt) => {
  const delays = [1557, 1617, 1491, 1422, 1277, 1356, 1188, 1116];
  for (const ch of ["L", "R"]) {
    const x = src[ch];
    const y = new Float32Array(LEN);
    delays.forEach((d0, j) => {
      const d = d0 + (ch === "R" ? 23 : 0);
      const buf = new Float32Array(d);
      let idx = 0;
      let lp = 0;
      for (let i = 0; i < LEN; i++) {
        const out = buf[idx];
        lp = lp * 0.3 + out * 0.7;
        buf[idx] = x[i] + lp * 0.84;
        idx = (idx + 1) % d;
        y[i] += out / delays.length;
      }
    });
    for (let i = 0; i < LEN; i++) dst[ch][i] += y[i] * amt;
  }
};
reverb(verbSend, music, 0.5);

// ======================= loudness (BS.1770) =======================
const biquad = (b0, b1, b2, a0, a1, a2) => {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
};
const kweight = () => {
  const G = 4.0, Q1 = 1 / Math.SQRT2, fc1 = 1500;
  const A = Math.pow(10, G / 40), w = (2 * Math.PI * fc1) / SR, al = Math.sin(w) / (2 * Q1), c = Math.cos(w), sA = Math.sqrt(A);
  const s1 = biquad(A * (A + 1 + (A - 1) * c + 2 * sA * al), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - 2 * sA * al), A + 1 - (A - 1) * c + 2 * sA * al, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - 2 * sA * al);
  const w2 = (2 * Math.PI * 38) / SR, al2 = Math.sin(w2) / (2 * 0.5), c2 = Math.cos(w2);
  const s2 = biquad((1 + c2) / 2, -(1 + c2), (1 + c2) / 2, 1 + al2, -2 * c2, 1 - al2);
  return (x) => s2(s1(x));
};
const loudness = (b, from = 0, to = DUR) => {
  const kl = kweight(), kr = kweight();
  const a = S(from), z = Math.min(LEN, S(to));
  const yl = new Float32Array(z - a), yr = new Float32Array(z - a);
  for (let i = a; i < z; i++) { yl[i - a] = kl(b.L[i]); yr[i - a] = kr(b.R[i]); }
  const blk = S(0.4), hop = S(0.1);
  const ms = [];
  for (let s = 0; s + blk <= yl.length; s += hop) {
    let e = 0;
    for (let i = s; i < s + blk; i++) e += yl[i] * yl[i] + yr[i] * yr[i];
    ms.push(e / blk);
  }
  const L = (m) => -0.691 + 10 * Math.log10(m + 1e-12);
  let g = ms.filter((m) => L(m) > -70);
  if (!g.length) return -99;
  const rel = L(g.reduce((p, q) => p + q, 0) / g.length) - 10;
  g = g.filter((m) => L(m) > rel);
  return L(g.reduce((p, q) => p + q, 0) / g.length);
};
const gainBus = (b, g) => { for (let i = 0; i < LEN; i++) { b.L[i] *= g; b.R[i] *= g; } };
const db = (x) => Math.pow(10, x / 20);

// VO to about −16 LUFS (measured over the spoken windows)
const voL = voWindows.reduce((acc, [a, z]) => acc + Math.pow(10, loudness(vo, a, z) / 10) * (z - a), 0) / voWindows.reduce((p, [a, z]) => p + (z - a), 0);
gainBus(vo, db(-16 - 10 * Math.log10(voL)));

// music under each word: duck envelope, then verify ≥ 12 dB gap per line
const duck = new Float32Array(LEN).fill(1);
for (const [a, z] of voWindows) {
  for (let i = S(a - 0.25); i < S(z + 0.35); i++) {
    if (i < 0 || i >= LEN) continue;
    const t = i / SR;
    const k = t < a ? (t - (a - 0.25)) / 0.25 : t > z ? 1 - (t - z) / 0.35 : 1;
    duck[i] = Math.min(duck[i], 1 - 0.55 * Math.max(0, Math.min(1, k)));
  }
}
const bed = bus();
for (let i = 0; i < LEN; i++) { bed.L[i] = music.L[i] * duck[i]; bed.R[i] = music.R[i] * duck[i]; }
// set music so the loudest overlap still leaves ≥ 12 dB (with a 1 dB margin)
let worst = -99;
for (const [a, z] of voWindows) worst = Math.max(worst, loudness(bed, a, z) - loudness(vo, a, z));
const musicTrim = Math.min(db(-1), db(-13 - worst));
gainBus(bed, musicTrim);
gainBus(sfx, 0.9);

// report per-line gap
for (let j = 0; j < voWindows.length; j++) {
  const [a, z] = voWindows[j];
  console.log(`line ${NARR[j].id.padEnd(7)} vo ${loudness(vo, a, z).toFixed(1)} LUFS  music ${loudness(bed, a, z).toFixed(1)} LUFS  gap ${(loudness(vo, a, z) - loudness(bed, a, z)).toFixed(1)} dB`);
}

// master
const mix = bus();
for (let i = 0; i < LEN; i++) { mix.L[i] = bed.L[i] + sfx.L[i] + vo.L[i]; mix.R[i] = bed.R[i] + sfx.R[i] + vo.R[i]; }
const preL = loudness(mix);
const masterGain = db(-14 - preL);
for (const b of [mix, bed, sfx, vo]) gainBus(b, masterGain);
// look-ahead peak limiter, ceiling −1.25 dBFS with 0.5 dB headroom for inter-sample peaks
const ceil = db(-1.75);
const la = S(0.003);
const env = new Float32Array(LEN);
for (let i = 0; i < LEN; i++) {
  const p = Math.max(Math.abs(mix.L[i]), Math.abs(mix.R[i]));
  env[i] = p > ceil ? ceil / p : 1;
}
const gr = new Float32Array(LEN).fill(1);
for (let i = 0; i < LEN; i++) if (env[i] < 1) for (let k = Math.max(0, i - la); k <= i; k++) gr[k] = Math.min(gr[k], env[i]);
let g = 1;
for (let i = 0; i < LEN; i++) {
  g = gr[i] < g ? gr[i] : g + (1 - g) * 0.0008; // instant attack (pre-smoothed by look-ahead), slow release
  mix.L[i] *= g;
  mix.R[i] *= g;
}
// inter-sample peak estimate (4x cubic)
let tp = 0;
for (const ch of ["L", "R"]) {
  const x = mix[ch];
  for (let i = 1; i < LEN - 2; i++) {
    for (let k = 0; k < 4; k++) {
      const u = k / 4;
      const y = x[i] + 0.5 * u * (x[i + 1] - x[i - 1] + u * (2 * x[i - 1] - 5 * x[i] + 4 * x[i + 1] - x[i + 2] + u * (3 * (x[i] - x[i + 1]) + x[i + 2] - x[i - 1])));
      tp = Math.max(tp, Math.abs(y));
    }
  }
}
console.log(`master ${loudness(mix).toFixed(2)} LUFS, true peak ≈ ${(20 * Math.log10(tp)).toFixed(2)} dBTP, cues ${cues.length}`);

// ======================= write =======================
const writeWav = (file, b) => {
  const data = Buffer.alloc(LEN * 4);
  for (let i = 0; i < LEN; i++) {
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b.L[i])) * 32767), i * 4);
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, b.R[i])) * 32767), i * 4 + 2);
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0); h.writeUInt32LE(36 + data.length, 4); h.write("WAVE", 8); h.write("fmt ", 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
};
fs.mkdirSync(path.join(OUT, "stems"), { recursive: true });
writeWav(path.join(OUT, "atoz-mix.wav"), mix);
writeWav(path.join(OUT, "stems", "music.wav"), bed);
writeWav(path.join(OUT, "stems", "sfx.wav"), sfx);
writeWav(path.join(OUT, "stems", "vo.wav"), vo);
fs.writeFileSync(path.join(ROOT, "src", "atoz", "score.generated.ts"), `// Generated by scripts/atoz-score.mjs — do not edit by hand.\nexport const SCORE_FILE: string = "atoz/atoz-mix.wav";\n`);
console.log("wrote public/atoz/atoz-mix.wav + stems");
