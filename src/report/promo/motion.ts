/**
 * Motion primitives for the promo report video. Every movement goes through these: custom cubic-bezier curves
 * (never linear), anticipation + overshoot, springs for pop-ups, stagger, and velocity-based motion blur.
 * Pure functions of the frame: deterministic, no clocks, no Math.random.
 */
import { Easing, interpolate, spring } from "remotion";

export const FPS = 30;
export const BPM = 120;
/** Frames per beat (0.5 s at 120 BPM). Scene cuts land on beats. */
export const BEAT = (60 / BPM) * FPS;

// ── Easing curves (custom beziers) ────────────────────────────────────────────────────────────────────────────────
/** Entries: fast start, long soft landing. */
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
/** Exits: slow start, quick leave. */
export const easeIn = Easing.bezier(0.7, 0, 0.84, 0);
/** Moves between two held states. */
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
/** Anticipation + overshoot in one curve: dips below 0 (~-6%), overshoots above 1 (~+8%), settles. */
export const backInOut = Easing.bezier(0.68, -0.55, 0.27, 1.55);
/** Overshoot only (~8%), for entries that land with energy. */
export const backOut = Easing.bezier(0.34, 1.56, 0.64, 1);

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 → 1 over [start, start + dur] with an easing curve. */
export function prog(frame: number, start: number, dur: number, ease: (t: number) => number = easeOut): number {
  return interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: ease });
}

/** Spring 0 → 1 (with physical overshoot) starting at `start`. */
export function pop(frame: number, start: number, opts: { damping?: number; stiffness?: number; mass?: number } = {}): number {
  return spring({ frame: frame - start, fps: FPS, config: { damping: opts.damping ?? 11, stiffness: opts.stiffness ?? 170, mass: opts.mass ?? 0.8 } });
}

/** Delay of item i in a staggered group (default 90 ms apart; the owner's range is 60–120 ms). */
export const stagger = (i: number, ms = 90) => Math.round((i * ms * FPS) / 1000);

/** Entry then exit for an element living in [inAt, outAt]: returns 0..1 visibility with eased edges. */
export function life(frame: number, inAt: number, outAt: number, inDur = 12, outDur = 8): number {
  return Math.min(prog(frame, inAt, inDur, easeOut), 1 - prog(frame, outAt - outDur, outDur, easeIn));
}

/**
 * Motion blur from velocity: returns a CSS filter + horizontal/vertical stretch for an element whose position is
 * `pos(frame)` (pixels). Fast moves smear along their direction; still elements stay sharp.
 */
export function motionBlur(pos: (f: number) => number, frame: number, axis: "x" | "y" = "x", strength = 0.35): { filter: string; transform: string } {
  const v = Math.abs(pos(frame) - pos(frame - 1)); // px per frame
  const blur = Math.min(18, v * strength * 0.25);
  const stretch = 1 + Math.min(0.25, v / 900);
  return {
    filter: blur > 0.4 ? `blur(${blur.toFixed(2)}px)` : "none",
    transform: blur > 0.4 ? (axis === "x" ? `scaleX(${stretch.toFixed(3)})` : `scaleY(${stretch.toFixed(3)})`) : "",
  };
}

/** Gentle shake for problems (≤ 3 cycles a second: no flashing). Amplitude decays to 0. */
export function shake(frame: number, start: number, amp = 10, dur = 18): number {
  const t = frame - start;
  if (t < 0 || t > dur) return 0;
  return Math.sin((t / FPS) * 2 * Math.PI * 3) * amp * (1 - t / dur);
}

/** Soft pulse 0..1..0 once over `dur` frames (glows, rings). */
export function pulse(frame: number, start: number, dur = 24): number {
  const t = (frame - start) / dur;
  return t < 0 || t > 1 ? 0 : Math.sin(Math.PI * t);
}
