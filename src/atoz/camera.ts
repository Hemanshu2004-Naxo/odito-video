import { noise2D } from "@remotion/noise";
import { ease, lerp, seg } from "./theme";

export type CamKey = { t: number; fx: number; fy: number; S: number; e?: (x: number) => number };
export type Cam = { fx: number; fy: number; S: number };

/** Piecewise camera: holds outside keys, eases between consecutive keys. */
export const camAt = (keys: CamKey[], t: number): Cam => {
  if (t <= keys[0].t) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1];
    const b = keys[i];
    if (t <= b.t) {
      const p = seg(t, a.t, b.t, b.e || ease.inOut);
      // zoom interpolates in log space so pushes feel linear to the eye
      const S = Math.exp(lerp(Math.log(a.S), Math.log(b.S), p));
      return { fx: lerp(a.fx, b.fx, p), fy: lerp(a.fy, b.fy, p), S };
    }
  }
  return keys[keys.length - 1];
};

/** Always-alive handheld-free drift: slow, small, smooth. */
export const drift = (t: number, amt = 1) => ({
  x: noise2D("cx", t * 0.25, 0) * 9 * amt,
  y: noise2D("cy", 0, t * 0.25) * 7 * amt,
  r: noise2D("cr", t * 0.18, 3) * 0.35 * amt,
});

/** Motion-blur amount (px) from camera speed between two frames. */
export const camBlur = (a: Cam, b: Cam, W: number, k = 0.22, max = 16) => {
  const d = Math.abs(a.fx - b.fx) * b.S + Math.abs(a.fy - b.fy) * b.S + (Math.abs(a.S - b.S) / b.S) * W * 0.5;
  return Math.min(max, Math.max(0, d * k - 0.4));
};

export const camTransform = (W: number, H: number, c: Cam, extra: { x: number; y: number; r: number }) =>
  `translate(${W / 2 + extra.x}px, ${H / 2 + extra.y}px) rotate(${extra.r}deg) scale(${c.S}) translate(${-c.fx}px, ${-c.fy}px)`;
