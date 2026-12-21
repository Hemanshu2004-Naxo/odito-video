/**
 * Homepage video v2 timing: story beats -> scenes with absolute frames, per-line caption times, transitions and sound-effect cues.
 * Pure (used by the render CLI and by the composition). Every scene is a whole number of music beats, so cuts land on the beat.
 * Without voice, a line lasts as long as it takes to read (2.7 words/s). With voice, a line lasts as long as its audio.
 */
import type { Beat } from "../engine/story";

export const FPS = 30;
export const BEAT = 15; // 120 BPM
export const T = 12; // transition overlap (frames)
export const LEAD = 10; // frames before the first line of a scene
const TAIL = 12; // frames after the last line
const GAP = 4; // frames between two lines
const VOICE_GAP = 7; // a breath between spoken lines

export type Entry = "fade" | "zoom" | "whip" | "wipe" | "mask";
export type Sfx = "whoosh" | "pop" | "click" | "tick" | "impact" | "riser" | "sparkle";
export interface SfxCue { at: number; sfx: Sfx; vol: number }
/** words: caption word starts in frames from the line start (from the voice timings), when known. */
export interface LineTime { text: string; at: number; end: number; voice?: string; words?: number[] }
export interface SceneSpec { beat: Beat; start: number; dur: number; entry: Entry; lines: LineTime[] }
export interface HomepageVideoProps {
  scenes: SceneSpec[];
  total: number;
  music?: string;
  sfx: SfxCue[];
  domain: string;
  watermark?: string;
  /** "16x9" (default, 1920x1080) or "9x16" (1080x1920, Reels/Shorts). */
  format?: "16x9" | "9x16";
  [key: string]: unknown;
}

const MIN_SECONDS: Record<Beat["kind"], number> = { hook: 4, score: 5.5, wins: 3, problems: 3.5, keywords: 6, local: 5, quickfix: 4, notMeasured: 3.5, cta: 6 };
const ENTRY: Record<Beat["kind"], Entry> = { hook: "fade", score: "zoom", wins: "whip", keywords: "wipe", local: "mask", problems: "whip", quickfix: "zoom", notMeasured: "wipe", cta: "zoom" };

const readFrames = (text: string) => Math.round(Math.max(1.7, text.split(/\s+/).length / 3.1 + 0.3) * FPS);

/** Voice per line (public path + seconds), when a voice was generated. Keyed `${sceneIndex}:${lineIndex}`. */
export type VoiceMap = Map<string, { file: string; seconds: number; words?: number[] }>;

export function buildTimeline(beats: Beat[], voice: VoiceMap = new Map()): { scenes: SceneSpec[]; total: number; sfx: SfxCue[] } {
  let start = 0;
  const scenes: SceneSpec[] = beats.map((beat, si) => {
    let t = LEAD + (beat.kind === "score" ? 18 : 0); // the score scene lets the ring start before speaking
    const lines: LineTime[] = beat.lines.map((text, li) => {
      const v = voice.get(`${si}:${li}`);
      const len = v ? Math.ceil(v.seconds * FPS) : readFrames(text);
      const lt: LineTime = { text, at: t, end: t + len, ...(v ? { voice: v.file } : {}), ...(v?.words ? { words: v.words.map((w) => Math.round(w * FPS)) } : {}) };
      t += len + (v ? VOICE_GAP : GAP);
      return lt;
    });
    const need = Math.max(MIN_SECONDS[beat.kind] * FPS, t - GAP + TAIL);
    const dur = Math.ceil(need / BEAT) * BEAT;
    const spec: SceneSpec = { beat, start, dur, entry: ENTRY[beat.kind], lines };
    start += dur;
    return spec;
  });
  const total = start + 30; // 1 s for the end card to breathe
  const sfx = scenes.flatMap((s, i) => cuesFor(s, i).map((c) => ({ ...c, at: s.start + c.at }))).filter((c) => c.at >= 0 && c.at < total);
  return { scenes, total, sfx };
}

// ── reveal times shared by the scenes and the sound cues (scene-relative frames) ─────────────────────────────────────

export const at = {
  hookType: 6,
  hookTypePerChar: 2,
  /** Card i (wins / problems) pops when its line starts. */
  card: (s: SceneSpec, i: number) => Math.max(4, (s.lines[i]?.at ?? LEAD) - 4),
  scoreRing: 8,
  scoreRingDur: 42,
  bar: (i: number) => 22 + i * 7,
  kwCounter: 8,
  kwRow: (i: number) => 26 + i * 9,
  localPin: 8,
  localStar: (i: number) => 26 + i * 5,
  listItem: (s: SceneSpec, i: number) => (s.lines[0]?.at ?? LEAD) + 6 + i * 11,
  ctaCount: 8,
  ctaLogo: (s: SceneSpec) => s.lines[1]?.at ?? 60,
};

function cuesFor(s: SceneSpec, index: number): SfxCue[] {
  const c: SfxCue[] = [];
  if (index > 0) c.push({ at: -6, sfx: "whoosh", vol: 0.5 });
  const b = s.beat;
  switch (b.kind) {
    case "hook": {
      const n = Math.min(b.domain.length, 24);
      for (let i = 0; i < n; i += 2) c.push({ at: at.hookType + i * at.hookTypePerChar, sfx: "tick", vol: 0.25 });
      c.push({ at: (s.lines[1]?.at ?? 40) - 2, sfx: "impact", vol: b.tone === "bad" ? 0.7 : 0.5 });
      break;
    }
    case "score":
      c.push({ at: at.scoreRing - 4, sfx: "riser", vol: 0.35 });
      b.bars.forEach((_, i) => c.push({ at: at.bar(i), sfx: "pop", vol: 0.35 }));
      c.push({ at: at.scoreRing + at.scoreRingDur, sfx: b.tone === "good" ? "sparkle" : "impact", vol: 0.45 });
      break;
    case "wins":
      b.cards.forEach((_, i) => { c.push({ at: at.card(s, i), sfx: "pop", vol: 0.5 }); c.push({ at: at.card(s, i) + 8, sfx: "sparkle", vol: 0.35 }); });
      break;
    case "problems":
      b.cards.forEach((card, i) => { c.push({ at: at.card(s, i), sfx: "pop", vol: 0.5 }); if (card.tone === "bad") c.push({ at: at.card(s, i) + 6, sfx: "impact", vol: 0.3 }); });
      break;
    case "keywords":
      if (b.state === "data") {
        c.push({ at: at.kwCounter, sfx: "riser", vol: 0.25 });
        b.rows.forEach((_, i) => c.push({ at: at.kwRow(i), sfx: "pop", vol: 0.35 }));
      } else {
        c.push({ at: at.kwCounter, sfx: b.state === "none" ? "impact" : "pop", vol: 0.4 });
        for (let i = 0; i < 5; i++) c.push({ at: at.kwRow(i), sfx: "tick", vol: 0.2 });
        if (b.state === "none") c.push({ at: at.kwRow(4) + 6, sfx: "impact", vol: 0.45 });
      }
      break;
    case "local":
      c.push({ at: at.localPin + 10, sfx: "impact", vol: 0.35 });
      for (let i = 0; i < 5; i++) c.push({ at: at.localStar(i), sfx: "tick", vol: 0.3 });
      break;
    case "quickfix":
      b.items.forEach((_, i) => c.push({ at: at.listItem(s, i) + 6, sfx: "click", vol: 0.45 }));
      break;
    case "notMeasured":
      b.items.forEach((_, i) => c.push({ at: at.listItem(s, i), sfx: "pop", vol: 0.3 }));
      break;
    case "cta":
      c.push({ at: at.ctaCount, sfx: "riser", vol: 0.3 });
      c.push({ at: at.ctaLogo(s), sfx: "sparkle", vol: 0.5 });
      break;
  }
  return c;
}
