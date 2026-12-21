/**
 * Sound for the promo video, synthesized in code (original, royalty-free, deterministic). Node only.
 *  - synthSfx(dir): whoosh, pop, click, tick, impact, riser, sparkle → <dir>/<name>.wav
 *  - synthPromoMusic(seconds, file): 120 BPM with a clear beat from bar 1 (kick on every beat, claps on 2 and 4,
 *    off-beat hats, 8th-note bass, plucked arpeggio, pad). Chords D–Bm–G–A. Last bar rings out.
 */
import fs from "node:fs";
import path from "node:path";

const SR = 44100;

function writeWav(file: string, L: Float32Array, R: Float32Array = L, peakTo = 0.708) {
  const n = L.length;
  let peak = 1e-9;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = peakTo / peak;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    // 3 ms fade at both ends: no clicks
    const edge = Math.min(1, i / (SR * 0.003), (n - 1 - i) / (SR * 0.003));
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * edge)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g * edge)) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
}

/** One-pole low-pass with a per-sample cutoff (Hz). */
function lowpass(x: Float32Array, cutoff: (i: number) => number) {
  const y = new Float32Array(x.length);
  let prev = 0;
  for (let i = 0; i < x.length; i++) {
    const a = 1 - Math.exp((-2 * Math.PI * cutoff(i)) / SR);
    prev += a * (x[i] - prev);
    y[i] = prev;
  }
  return y;
}

const buf = (sec: number) => new Float32Array(Math.ceil(sec * SR));

const SFX: Record<string, () => [Float32Array, number]> = {
  whoosh: () => {
    const n = rng(11), len = 0.42, x = buf(len);
    for (let i = 0; i < x.length; i++) x[i] = n();
    const y = lowpass(x, (i) => 300 + 2600 * Math.sin((Math.PI * i) / x.length));
    for (let i = 0; i < y.length; i++) { const t = i / y.length; y[i] *= Math.pow(Math.sin(Math.PI * t), 2); }
    return [y, 0.5];
  },
  pop: () => {
    const x = buf(0.14);
    let ph = 0;
    for (let i = 0; i < x.length; i++) { const t = i / SR, f = 380 + 620 * Math.exp(-t / 0.018); ph += (2 * Math.PI * f) / SR; x[i] = Math.sin(ph) * Math.exp(-t / 0.035) * Math.min(1, t / 0.002); }
    return [x, 0.55];
  },
  click: () => {
    const n = rng(5), x = buf(0.05);
    for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = (0.6 * Math.sin(2 * Math.PI * 2200 * t) + 0.4 * n()) * Math.exp(-t / 0.006); }
    return [x, 0.5];
  },
  tick: () => {
    const x = buf(0.04);
    for (let i = 0; i < x.length; i++) { const t = i / SR; x[i] = Math.sin(2 * Math.PI * 2600 * t) * Math.exp(-t / 0.006); }
    return [x, 0.35];
  },
  impact: () => {
    const n = rng(7), x = buf(0.7);
    let ph = 0;
    const noise = lowpass(Float32Array.from({ length: x.length }, () => n()), () => 400);
    for (let i = 0; i < x.length; i++) { const t = i / SR, f = 40 + 70 * Math.exp(-t / 0.05); ph += (2 * Math.PI * f) / SR; x[i] = Math.sin(ph) * Math.exp(-t / 0.18) + 1.5 * noise[i] * Math.exp(-t / 0.05); }
    return [x, 0.7];
  },
  riser: () => {
    const n = rng(3), len = 1.0, x = buf(len);
    for (let i = 0; i < x.length; i++) x[i] = n();
    const y = lowpass(x, (i) => 200 + 5000 * Math.pow(i / x.length, 2));
    let ph = 0;
    for (let i = 0; i < y.length; i++) { const t = i / y.length, f = 260 + 700 * t * t; ph += (2 * Math.PI * f) / SR; y[i] = (0.7 * y[i] + 0.12 * Math.sin(ph)) * Math.pow(t, 1.6) * Math.min(1, (1 - t) / 0.04); }
    return [y, 0.45];
  },
  sparkle: () => {
    const x = buf(0.7);
    [[0, 2637], [0.06, 3136], [0.12, 3951], [0.19, 3520]].forEach(([at, f]) => {
      const s0 = Math.floor(at * SR);
      for (let i = 0; i < x.length - s0; i++) { const t = i / SR; x[s0 + i] += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / 0.12) * 0.5; }
    });
    return [x, 0.4];
  },
};

export function synthSfx(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, make] of Object.entries(SFX)) {
    const f = path.join(dir, `${name}.wav`);
    if (fs.existsSync(f)) continue;
    const [x, peak] = make();
    writeWav(f, x, x, peak);
  }
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = [[50, 54, 57], [47, 50, 54], [43, 47, 50], [45, 49, 52]]; // D Bm G A

export function synthPromoMusic(seconds: number, file: string): void {
  const BEAT = 0.5, BAR = 2;
  const n = Math.ceil((seconds + 0.5) * SR);
  const L = new Float32Array(n), R = new Float32Array(n);
  const noise = rng(0x2026);
  const add = (i: number, v: number, pan = 0) => { if (i >= 0 && i < n) { L[i] += v * Math.cos(((pan + 1) * Math.PI) / 4); R[i] += v * Math.sin(((pan + 1) * Math.PI) / 4); } };
  const bars = Math.ceil(seconds / BAR);
  for (let b = 0; b < bars; b++) {
    const t0 = b * BAR, chord = CHORDS[b % 4], last = b === bars - 1;
    // pad
    for (const [k, m] of [...chord.map((x) => x + 12), chord[0] + 24].entries()) {
      const fr = mtof(m), s0 = Math.floor(t0 * SR), len = Math.floor((BAR + (last ? 1.5 : 0.6)) * SR);
      for (let i = 0; i < len; i++) { const t = i / SR, env = Math.min(1, t / 0.3) * Math.min(1, (len / SR - t) / 0.5); add(s0 + i, 0.022 * env * Math.sin(2 * Math.PI * (fr + (k % 2 ? 0.2 : -0.2)) * t), k % 2 ? 0.4 : -0.4); }
    }
    if (last) continue;
    for (let beat = 0; beat < 4; beat++) {
      const bt = t0 + beat * BEAT;
      // kick on every beat
      { const s0 = Math.floor(bt * SR); let ph = 0; for (let i = 0; i < 0.28 * SR; i++) { const t = i / SR, fr = 48 + 90 * Math.exp(-t / 0.03); ph += (2 * Math.PI * fr) / SR; add(s0 + i, 0.32 * Math.exp(-t / 0.1) * Math.sin(ph)); } }
      // clap on 2 and 4
      if (beat % 2 === 1) { const s0 = Math.floor(bt * SR); let prev = 0; for (let i = 0; i < 0.16 * SR; i++) { const t = i / SR, x = noise(), hp = x - prev; prev = x; add(s0 + i, 0.07 * hp * Math.exp(-t / 0.05), 0.1); } }
      // off-beat hat
      { const s0 = Math.floor((bt + BEAT / 2) * SR); let prev = 0; for (let i = 0; i < 0.05 * SR; i++) { const x = noise(), hp = x - prev; prev = x; add(s0 + i, 0.03 * hp * Math.exp(-(i / SR) / 0.015), 0.3); } }
      // bass 8ths (root, octave bounce)
      for (const h of [0, 1]) {
        const fr = mtof(chord[0] - 12 + (h ? 12 : 0)), s0 = Math.floor((bt + h * BEAT / 2) * SR);
        for (let i = 0; i < 0.22 * SR; i++) { const t = i / SR; add(s0 + i, 0.1 * Math.min(1, t / 0.005) * Math.exp(-t / 0.12) * (Math.sin(2 * Math.PI * fr * t) + 0.2 * Math.sin(4 * Math.PI * fr * t))); }
      }
    }
    // pluck arpeggio 16ths on bars ≥ 1
    if (b >= 1) {
      const notes = [...chord.map((x) => x + 24), chord[0] + 36];
      [0, 2, 1, 3, 2, 1, 3, 2].forEach((p, j) => {
        const fr = mtof(notes[p]), s0 = Math.floor((t0 + j * BEAT / 2) * SR);
        for (let i = 0; i < 0.3 * SR; i++) { const t = i / SR; add(s0 + i, 0.03 * Math.exp(-t / 0.09) * Math.min(1, t / 0.003) * Math.sin(2 * Math.PI * fr * t), j % 2 ? 0.5 : -0.5); }
      });
    }
  }
  writeWav(file, L, R);
}
