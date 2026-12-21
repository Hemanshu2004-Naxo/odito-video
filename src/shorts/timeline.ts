import type { ShortClip, Segment } from "./types";

export const FPS = 30;
export const W = 1080;
export const H = 1920;

export type PlacedSegment = Segment & {
  speed: number;
  outStart: number; // output frame
  outFrames: number;
};

export const placeSegments = (clip: ShortClip): PlacedSegment[] => {
  let cursor = 0;
  return clip.segments.map((s) => {
    const speed = s.speed ?? 1;
    const outFrames = Math.round(((s.to - s.from) / speed) * FPS);
    const p = { ...s, speed, outStart: cursor, outFrames };
    cursor += outFrames;
    return p;
  });
};

export const totalFramesOf = (clip: ShortClip) => {
  const segs = placeSegments(clip);
  const last = segs[segs.length - 1];
  return last.outStart + last.outFrames + (clip.endCard ? 0 : 0);
};

// Output frame -> { segment, source time }
export const sourceTimeAt = (segs: PlacedSegment[], frame: number) => {
  for (const s of segs) {
    if (frame >= s.outStart && frame < s.outStart + s.outFrames) {
      return { seg: s, t: s.from + ((frame - s.outStart) / FPS) * s.speed };
    }
  }
  const s = segs[segs.length - 1];
  return { seg: s, t: s.to };
};

// Source time -> output frames (all occurrences, captions-enabled segments only when asked)
export const outFramesFor = (segs: PlacedSegment[], t: number, captionsOnly = false) => {
  const res: number[] = [];
  for (const s of segs) {
    if (captionsOnly && s.captions === false) continue;
    if (t >= s.from && t < s.to) res.push(s.outStart + ((t - s.from) / s.speed) * FPS);
  }
  return res;
};

// Piecewise-linear interpolation over keyframes with smoothstep easing.
export const keyed = <K extends { t: number }>(keys: K[], t: number, get: (k: K) => number, fallback: number) => {
  if (!keys.length) return fallback;
  if (t <= keys[0].t) return get(keys[0]);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = (t - a.t) / Math.max(1e-6, b.t - a.t);
      const e = u * u * (3 - 2 * u);
      return get(a) + (get(b) - get(a)) * e;
    }
  }
  return get(keys[keys.length - 1]);
};
