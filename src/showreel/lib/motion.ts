import { Easing, interpolate } from "remotion";

export const ease = {
  outExpo: Easing.bezier(0.16, 1, 0.3, 1),
  inOutExpo: Easing.bezier(0.87, 0, 0.13, 1),
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  out: Easing.bezier(0.22, 1, 0.36, 1),
  in: Easing.bezier(0.55, 0, 1, 0.45),
  // slight overshoot for type that "lands"
  back: Easing.bezier(0.34, 1.45, 0.64, 1),
  drift: Easing.bezier(0.37, 0, 0.63, 1),
};

/** Clamped interpolation from frame range [a,b] to [from,to] with an easing curve. */
export const ramp = (
  frame: number,
  a: number,
  b: number,
  from = 0,
  to = 1,
  easing: (t: number) => number = ease.outExpo,
) =>
  interpolate(frame, [a, b], [from, to], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Deterministic hash noise in [0,1) — Remotion renders must not use Math.random. */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
