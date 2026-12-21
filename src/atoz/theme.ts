/**
 * "From A to Z" — Amazon spec ad (not affiliated with Amazon).
 * Timeline, palette and motion helpers shared by every scene.
 * All beat times are in SECONDS (the brief is written in seconds); frames = s * FPS.
 */
import { Easing, interpolate } from "remotion";

export const FPS = 60;
export const DURATION_S = 21.2;
export const TOTAL_FRAMES = Math.round(DURATION_S * FPS); // 1272

export const C = {
  stage: "#070707",
  squid: "#232F3E",
  orange: "#FF9900",
  app: "#0F1111",
  card: "#212426",
  cardLine: "#3A3D40",
  buy: "#FFA41C",
  cart: "#FFD814",
  white: "#F7F7F7",
  muted: "#A7ACB0",
  ink: "#2A1A0F", // printed ink on kraft
  link: "#5FB4C9",
  green: "#2DB37A",
};

/** Beat sheet (seconds). */
export const B = {
  slam: 0.17,
  revealA: 0.23,
  revealZ: 0.67,
  s2: 1.6,
  phoneLand: 2.4,
  typeA: 2.5,
  typeZ: 3.3,
  cardsA: 3.4,
  cardsZ: 4.37,
  s3: 4.8,
  fillA: 5.5,
  fillZ: 5.97,
  tap: 6.03,
  s4: 7.2,
  pin: 9.6,
  s5: 10.0,
  smileLand: 10.83,
  boxLand: 12.0,
  s6: 13.3,
  arrowA: 15.2,
  arrowZ: 16.0,
  s7: 16.5,
  hero: 16.8,
  s8: 19.2,
  end: 21.2,
};

export const QUERY = "wireless headphones";

// ---------- easing ----------
export const ease = {
  out: Easing.bezier(0.16, 1, 0.3, 1), // long ease-out (expo-ish)
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  in: Easing.bezier(0.7, 0, 0.84, 0),
  soft: Easing.bezier(0.33, 0, 0.2, 1),
  back: Easing.bezier(0.34, 1.45, 0.64, 1),
  linear: (x: number) => x,
};

/** Clamped 0..1 progress of t between a and b, eased. */
export const seg = (t: number, a: number, b: number, e: (x: number) => number = ease.inOut) =>
  e(interpolate(t, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** Opacity window: fades in over [a, a+fi], out over [b-fo, b]. */
export const win = (t: number, a: number, b: number, fi = 0.15, fo = 0.15) =>
  Math.min(seg(t, a, a + fi, ease.soft), 1 - seg(t, b - fo, b, ease.soft));

/** Decaying camera shake after a hit. */
export const shake = (t: number, t0: number, amp: number, decay = 9, freq = 47) => {
  if (t < t0) return { x: 0, y: 0, r: 0 };
  const k = Math.exp(-(t - t0) * decay) * amp;
  const w = (t - t0) * freq;
  return { x: Math.sin(w) * k, y: Math.cos(w * 1.31) * k * 0.8, r: Math.sin(w * 0.7) * k * 0.02 };
};

/** Layout helper: portrait (9:16) vs landscape (16:9). */
export type Layout = { W: number; H: number; portrait: boolean; u: number };
export const layoutOf = (W: number, H: number): Layout => ({ W, H, portrait: H > W, u: Math.min(W, H) / 1080 });
