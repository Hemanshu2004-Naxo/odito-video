import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { brand, MONO, QUAD } from "../theme";
import { ease, fmt, ramp } from "../lib/motion";

/** Engineering grid that draws outward from the centre, with a slow drift and dot intersections. */
export const Grid: React.FC<{ at?: number; opacity?: number; step?: number; drift?: number }> = ({
  at = 0,
  opacity = 1,
  step = 120,
  drift = 0.25,
}) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, at, at + 40, 0, 1, ease.outExpo);
  const off = (frame * drift) % step;
  const cols = Math.ceil(1920 / step) + 2;
  const rows = Math.ceil(1080 / step) + 2;
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={1920} height={1080}>
        <defs>
          <radialGradient id="gridfade" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="#fff" stopOpacity={1} />
            <stop offset="100%" stopColor="#fff" stopOpacity={0} />
          </radialGradient>
          <mask id="gridmask">
            <rect width={1920} height={1080} fill="url(#gridfade)" />
          </mask>
        </defs>
        <g mask="url(#gridmask)" transform={`translate(${-off}, ${-off * 0.4})`}>
          {Array.from({ length: cols }).map((_, i) => {
            const x = i * step;
            const len = 1080 * t + 300;
            return <line key={`v${i}`} x1={x} x2={x} y1={540 - len / 2} y2={540 + len / 2} stroke={brand.line} strokeWidth={1} />;
          })}
          {Array.from({ length: rows }).map((_, j) => {
            const y = j * step;
            const len = 1920 * t + 300;
            return <line key={`h${j}`} y1={y} y2={y} x1={960 - len / 2} x2={960 + len / 2} stroke={brand.line} strokeWidth={1} />;
          })}
          {Array.from({ length: cols * rows }).map((_, k) => {
            const i = k % cols;
            const j = Math.floor(k / cols);
            return <circle key={k} cx={i * step} cy={j * step} r={1.6} fill="rgba(255,255,255,0.22)" opacity={t} />;
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/** Concentric rings radiating from a point; used behind AI-search and finale moments. */
export const Pulse: React.FC<{ cx?: number; cy?: number; at?: number; every?: number; color?: string; count?: number }> = ({
  cx = 960,
  cy = 540,
  at = 0,
  every = 30,
  color = brand.cyan,
  count = 5,
}) => {
  const frame = useCurrentFrame();
  if (frame < at) return null;
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080}>
        {Array.from({ length: count }).map((_, i) => {
          const local = ((frame - at + (i * every) / 1) % (every * count)) / (every * count);
          const r = 60 + local * 900;
          return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={1.2} opacity={(1 - local) * 0.35} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Four brand quarter-discs sweep in from the corners and away again: Odito's mark as a transition. */
export const QuadWipe: React.FC<{ at: number; dur?: number }> = ({ at, dur = 30 }) => {
  const frame = useCurrentFrame();
  if (frame < at || frame > at + dur) return null;
  const half = dur / 2;
  const R = 1180; // each disc reaches just past the centre, so the peak frame reads as the four-colour mark
  const corners: Array<[number, number]> = [
    [0, 0],
    [1920, 0],
    [1920, 1080],
    [0, 1080],
  ];
  return (
    <AbsoluteFill>
      <svg width={1920} height={1080}>
        {corners.map(([x, y], i) => {
          const d = i * 2;
          const grow = ramp(frame, at + d, at + half + d * 0.5, 0, 1, ease.inOutExpo);
          const shrink = ramp(frame, at + half + d * 0.5, at + dur - 2 + d * 0.3, 0, 1, ease.inOutExpo);
          const r = R * grow;
          const inner = R * shrink;
          if (r <= 0) return null;
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={(r + inner) / 2} fill="none" stroke={QUAD[i]} strokeWidth={Math.max(0, r - inner)} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Animated score ring with count-up value, drawn in the same arc language as the app's gauges. */
export const ScoreRing: React.FC<{
  value: number;
  at: number;
  size: number;
  color: string;
  color2?: string;
  label: string;
  sub?: string;
  dur?: number;
  decimals?: number;
  suffix?: string;
}> = ({ value, at, size, color, color2, label, sub, dur = 34, decimals = 0, suffix = "" }) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, at, at + dur, 0, 1, ease.inOutExpo);
  const appear = ramp(frame, at - 6, at + 8, 0, 1, ease.outExpo);
  const r = size / 2 - 14;
  const circ = 2 * Math.PI * r;
  const gid = `rg-${label.replace(/\W/g, "")}`;
  return (
    <div style={{ width: size, display: "flex", flexDirection: "column", alignItems: "center", opacity: appear, transform: `scale(${0.85 + 0.15 * appear})` }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={color} />
              <stop offset="100%" stopColor={color2 ?? color} />
            </linearGradient>
          </defs>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={14} />
          {/* tick marks every 10 */}
          {Array.from({ length: 40 }).map((_, i) => {
            const a = (i / 40) * Math.PI * 2;
            const r1 = r + 22;
            const r2 = r + (i % 4 === 0 ? 34 : 28);
            return (
              <line
                key={i}
                x1={size / 2 + Math.cos(a) * r1}
                y1={size / 2 + Math.sin(a) * r1}
                x2={size / 2 + Math.cos(a) * r2}
                y2={size / 2 + Math.sin(a) * r2}
                stroke="rgba(255,255,255,0.18)"
                strokeWidth={1.5}
                opacity={ramp(frame, at + i * 0.4, at + i * 0.4 + 6)}
              />
            );
          })}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={`url(#${gid})`}
            strokeWidth={14}
            strokeLinecap="round"
            strokeDasharray={`${circ * (value / 100) * t} ${circ}`}
          />
        </svg>
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'Odito Sans'",
            fontWeight: 700,
            fontSize: size * 0.34,
            letterSpacing: "-0.05em",
            color: brand.text,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {decimals ? (value * t).toFixed(decimals) : fmt(value * t)}
          {suffix ? <span style={{ fontSize: size * 0.16, marginLeft: 4, color: brand.muted }}>{suffix}</span> : null}
        </div>
      </div>
      <div style={{ marginTop: 44, fontFamily: "'Odito Sans'", fontWeight: 700, fontSize: 40, color: brand.text, letterSpacing: "-0.02em" }}>
        {label}
      </div>
      {sub ? (
        <div style={{ marginTop: 10, fontFamily: MONO, fontSize: 17, color: brand.muted, letterSpacing: "0.14em", textTransform: "uppercase" }}>
          {sub}
        </div>
      ) : null}
    </div>
  );
};

export const CountUp: React.FC<{ value: number; at: number; dur?: number; decimals?: number; suffix?: string; style?: React.CSSProperties }> = ({
  value,
  at,
  dur = 30,
  decimals = 0,
  suffix = "",
  style,
}) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, at, at + dur, 0, 1, ease.outExpo);
  const v = value * t;
  return (
    <span style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {decimals ? v.toFixed(decimals) : fmt(v)}
      {suffix}
    </span>
  );
};
