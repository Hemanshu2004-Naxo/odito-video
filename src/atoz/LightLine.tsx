/**
 * THE line. Every scene draws the orange light through this one component, so the
 * slam, the search focus line, the Buy Now fill edge, the city route, the smile on the box,
 * the A→Z arrow and the final slot into the logo are all literally the same light.
 *
 * It renders inside any <svg> (any coordinate system); widths are in that system's units.
 */
import React, { useId, useMemo } from "react";
import { getLength, getPointAtLength, getTangentAtLength } from "@remotion/paths";
import { C, clamp01 } from "./theme";

export type LightLineProps = {
  d: string;
  /** visible span along the path, 0..1 */
  start?: number;
  end?: number;
  width?: number;
  /** 1 = hot light (glow + white core + head), 0 = cold printed ink */
  heat?: number;
  ink?: string;
  opacity?: number;
  /** bright leading head */
  head?: number;
  /** extra parallel strands (the slam streak) 0..1 */
  strands?: number;
  strandSpread?: number;
  /** arrowhead barb at the end (the smile's hook) 0..1 */
  arrow?: number;
  /** glow radius multiplier */
  glow?: number;
};

const mixHex = (a: string, b: string, p: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - p) + ((pb >> s) & 255) * p);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};

export const LightLine: React.FC<LightLineProps> = ({
  d,
  start = 0,
  end = 1,
  width = 6,
  heat = 1,
  ink = C.ink,
  opacity = 1,
  head = 1,
  strands = 0,
  strandSpread = 1,
  arrow = 0,
  glow = 1,
}) => {
  const rid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const len = useMemo(() => getLength(d), [d]);
  const s = clamp01(Math.min(start, end));
  const e = clamp01(Math.max(start, end));
  if (opacity <= 0.001 || e - s <= 0.0005) return null;
  const vis = len * (e - s);
  const dash = { strokeDasharray: `${vis} ${len * 2 + 10}`, strokeDashoffset: -len * s };
  const h = clamp01(heat);
  const core = mixHex(ink, "#FFF4DE", h);
  const body = mixHex(ink, C.orange, Math.min(1, h * 1.4));
  const p = getPointAtLength(d, len * e);
  const tan = getTangentAtLength(d, len * e);
  const ang = (Math.atan2(tan.y, tan.x) * 180) / Math.PI;
  const g = glow * width;

  const strandEls =
    strands > 0.01
      ? [-2.2, -1.1, 1.3, 2.4].map((k, i) => (
          <path
            key={i}
            d={d}
            fill="none"
            stroke={i % 2 ? "#FFD08A" : C.orange}
            strokeWidth={width * 0.28}
            strokeLinecap="round"
            opacity={strands * (0.55 - i * 0.07) * opacity}
            transform={`translate(0 ${k * width * 1.6 * strandSpread})`}
            style={{ ...dash, strokeDasharray: `${vis * (0.75 + i * 0.06)} ${len * 2 + 10}` }}
          />
        ))
      : null;

  return (
    <g opacity={opacity}>
      <defs>
        <filter id={`g1${rid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={g * 2.6} />
        </filter>
        <filter id={`g2${rid}`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={g * 0.8} />
        </filter>
        <radialGradient id={`hd${rid}`}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="0.25" stopColor="#FFE2B0" stopOpacity="0.9" />
          <stop offset="0.6" stopColor={C.orange} stopOpacity="0.35" />
          <stop offset="1" stopColor={C.orange} stopOpacity="0" />
        </radialGradient>
      </defs>
      {h > 0.02 && (
        <path d={d} fill="none" stroke={C.orange} strokeWidth={width * 3.2} strokeLinecap="round" opacity={0.42 * h} filter={`url(#g1${rid})`} style={dash} />
      )}
      {strandEls}
      {h > 0.02 && (
        <path d={d} fill="none" stroke={C.orange} strokeWidth={width * 1.5} strokeLinecap="round" opacity={0.85 * h} filter={`url(#g2${rid})`} style={dash} />
      )}
      <path d={d} fill="none" stroke={body} strokeWidth={width} strokeLinecap="round" style={dash} />
      {h > 0.02 && <path d={d} fill="none" stroke={core} strokeWidth={width * 0.42} strokeLinecap="round" opacity={h} style={dash} />}
      {arrow > 0.01 && (
        <g transform={`translate(${p.x} ${p.y}) rotate(${ang})`} opacity={arrow}>
          {/* the hook: a short swept barb, like the smile's arrowhead */}
          <path
            d={`M ${-width * 3.4} ${-width * 2.6} Q ${-width * 1.2} ${-width * 0.6} ${width * 0.4} 0 Q ${-width * 0.6} ${width * 1.6} ${-width * 1.6} ${width * 3.6}`}
            fill="none"
            stroke={body}
            strokeWidth={width * 0.95}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {h > 0.02 && (
            <path
              d={`M ${-width * 3.4} ${-width * 2.6} Q ${-width * 1.2} ${-width * 0.6} ${width * 0.4} 0 Q ${-width * 0.6} ${width * 1.6} ${-width * 1.6} ${width * 3.6}`}
              fill="none"
              stroke={core}
              strokeWidth={width * 0.4}
              strokeLinecap="round"
              opacity={h}
            />
          )}
        </g>
      )}
      {head > 0.01 && h > 0.02 && (
        <circle cx={p.x} cy={p.y} r={width * 3.2 * glow} fill={`url(#hd${rid})`} opacity={head * h} />
      )}
    </g>
  );
};

// ---------- path builders (all scenes share these) ----------

/** The smile's centre line in official-logo units (603 x 182 viewBox), from under the "a" to the hook under the "z". */
export const SMILE_PTS = { a: [88, 119], c1: [150, 160], c2: [300, 182], z: [376, 138], hook: [396, 124] } as const;

/** Smile line in screen space for a logo drawn at (ox, oy) with scale s. */
export const smileD = (ox: number, oy: number, s: number) => {
  const P = (q: readonly number[]) => `${(ox + q[0] * s).toFixed(2)} ${(oy + q[1] * s).toFixed(2)}`;
  return `M ${P(SMILE_PTS.a)} C ${P(SMILE_PTS.c1)} ${P(SMILE_PTS.c2)} ${P(SMILE_PTS.z)} L ${P(SMILE_PTS.hook)}`;
};

/** Generic a→z smile between two points: sags by `sag`, hooks up at the end. Same command structure as smileD so they interpolate. */
export const arcD = (x0: number, y0: number, x1: number, y1: number, sag: number) => {
  const w = x1 - x0;
  const f = (n: number) => n.toFixed(2);
  const zx = x0 + w * 0.94;
  const zy = y0 + (y1 - y0) * 0.94 + sag * 0.32;
  return `M ${f(x0)} ${f(y0)} C ${f(x0 + w * 0.2)} ${f(y0 + sag * 0.9)} ${f(x0 + w * 0.68)} ${f(y1 + sag * 1.25)} ${f(zx)} ${f(zy)} L ${f(x1)} ${f(y1 - sag * 0.12)}`;
};

/** Straight line with the same command structure (M C L) so it can interpolate with the smile. */
export const straightD = (x0: number, y0: number, x1: number, y1: number) => {
  const f = (n: number) => n.toFixed(2);
  const X = (k: number) => f(x0 + (x1 - x0) * k);
  const Y = (k: number) => f(y0 + (y1 - y0) * k);
  return `M ${X(0)} ${Y(0)} C ${X(0.33)} ${Y(0.33)} ${X(0.66)} ${Y(0.66)} ${X(0.94)} ${Y(0.94)} L ${X(1)} ${Y(1)}`;
};
