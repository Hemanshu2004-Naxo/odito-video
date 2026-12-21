/**
 * Synthesized music bed for the report video: original, calm, 120 BPM, D major (I–vi–IV–V), made in code.
 * Pad from bar 1, plucked arpeggio from bar 2, bass + soft kick from bar 3, light hats from bar 5. The last two bars
 * are pad only, ringing out. Deterministic (seeded noise). Ducking under the voice is done in the composition.
 * Node only.
 */
import fs from "node:fs";

const SR = 44100;
const BEAT = 0.5; // 120 BPM
const BAR = BEAT * 4;
// D, Bm, G, A — MIDI notes (root, third, fifth).
const CHORDS = [[50, 54, 57], [47, 50, 54], [43, 47, 50], [45, 49, 52]];
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function synthMusic(seconds: number, file: string): void {
  const n = Math.ceil((seconds + 1) * SR);
  const L = new Float32Array(n), R = new Float32Array(n);
  let seed = 0x5eed2026;
  const noise = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const add = (i: number, v: number, pan = 0) => {
    if (i < 0 || i >= n) return;
    L[i] += v * Math.cos(((pan + 1) * Math.PI) / 4);
    R[i] += v * Math.sin(((pan + 1) * Math.PI) / 4);
  };
  const bars = Math.ceil(seconds / BAR);
  const lastFull = bars - 2; // final two bars: pad only

  for (let b = 0; b < bars; b++) {
    const t0 = b * BAR, chord = CHORDS[b % 4];
    // Pad: chord + octave, slow attack, overlapping release.
    const padLen = BAR + 1.2;
    for (const [k, m] of [...chord.map((x) => x + 12), chord[0] + 24].entries()) {
      const f = mtof(m), det = 0.18 * (k % 2 ? 1 : -1);
      const s0 = Math.floor(t0 * SR), len = Math.floor(padLen * SR);
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        const env = Math.min(1, t / 0.45) * Math.min(1, (padLen - t) / 1.1);
        const v = 0.028 * env * (Math.sin(2 * Math.PI * (f + det) * t) + 0.22 * Math.sin(4 * Math.PI * f * t));
        add(s0 + i, v, k % 2 ? 0.35 : -0.35);
      }
    }
    if (b >= lastFull) continue;
    // Pluck arpeggio, 8ths.
    if (b >= 1) {
      const pattern = [0, 1, 2, 3, 2, 1, 2, 1];
      const notes = [...chord.map((x) => x + 24), chord[0] + 36];
      pattern.forEach((p, j) => {
        const f = mtof(notes[p]), s0 = Math.floor((t0 + j * BEAT / 2) * SR), len = Math.floor(0.42 * SR);
        for (let i = 0; i < len; i++) {
          const t = i / SR, env = Math.exp(-t / 0.11) * Math.min(1, t / 0.004);
          add(s0 + i, 0.034 * env * (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(6 * Math.PI * f * t) * Math.exp(-t / 0.04)), j % 2 ? 0.45 : -0.45);
        }
      });
    }
    // Bass on beats 1 and 3.
    if (b >= 2) {
      for (const beat of [0, 2]) {
        const f = mtof(chord[0] - 12), s0 = Math.floor((t0 + beat * BEAT) * SR), len = Math.floor(0.95 * SR);
        for (let i = 0; i < len; i++) {
          const t = i / SR, env = Math.min(1, t / 0.01) * Math.exp(-t / 0.5);
          add(s0 + i, 0.09 * env * (Math.sin(2 * Math.PI * f * t) + 0.15 * Math.sin(4 * Math.PI * f * t)));
        }
      }
      // Soft kick on 1 and 3.
      for (const beat of [0, 2]) {
        const s0 = Math.floor((t0 + beat * BEAT) * SR), len = Math.floor(0.3 * SR);
        let ph = 0;
        for (let i = 0; i < len; i++) {
          const t = i / SR, f = 45 + 75 * Math.exp(-t / 0.035);
          ph += (2 * Math.PI * f) / SR;
          add(s0 + i, 0.2 * Math.exp(-t / 0.09) * Math.sin(ph));
        }
      }
    }
    // Hats on the off-beats.
    if (b >= 4) {
      for (let j = 0; j < 4; j++) {
        const s0 = Math.floor((t0 + j * BEAT + BEAT / 2) * SR), len = Math.floor(0.04 * SR);
        let prev = 0;
        for (let i = 0; i < len; i++) {
          const x = noise(), hp = x - prev; prev = x;
          add(s0 + i, 0.012 * Math.exp((-i / SR) / 0.012) * hp, 0.2);
        }
      }
    }
  }
  // Normalise to −3 dBFS peak, fade the tail.
  let peak = 1e-9;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = 0.708 / peak;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const tail = Math.min(1, (n - i) / (SR * 1.5));
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g * tail)) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g * tail)) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(file, buf);
}
