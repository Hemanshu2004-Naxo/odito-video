/**
 * Frame-driven building blocks for report scenes. Only useCurrentFrame / interpolate / spring: no CSS animations,
 * no randomness, no clocks. Every number shown ends on the metric's exact displayText.
 */
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { Metric } from "../data/types";
import { THRESHOLDS, grade } from "../rules/thresholds";
import { C, MANROPE, TABULAR, toneOf } from "./theme";

export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0 → 1 spring starting at `delay` frames. */
export function useIn(delay = 0, damping = 18): number {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: f - delay, fps, config: { damping, mass: 0.9 } });
}

/** Number morph: animates the first number inside an app display string ("81.2K", "−56.1%", "1,274", "2.6 s")
 *  from 0 to its value, keeping decimals, grouping, sign and suffix. At p = 1 it is exactly `display`. */
export function morph(display: string, p: number): string {
  if (p >= 1 || /^#/.test(display.trim())) return display;
  const m = /([+\-−]?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?/.exec(display);
  if (!m) return display;
  const sign = m[1], intPart = m[2], dec = m[3] ?? "";
  const target = Number(intPart.replace(/,/g, "") + dec);
  const v = target * Math.max(0, p);
  const decimals = dec ? dec.length - 1 : 0;
  let s = v.toFixed(decimals);
  if (intPart.includes(",")) { const [a, b] = s.split("."); s = a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (b ? `.${b}` : ""); }
  return display.slice(0, m.index) + sign + s + display.slice(m.index + m[0].length);
}

export const Counter: React.FC<{ display: string; delay?: number; style?: React.CSSProperties; frames?: number }> = ({ display, delay = 0, style, frames = 36 }) => {
  const f = useCurrentFrame();
  const p = interpolate(f - delay, [0, frames], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  return <span style={{ ...TABULAR, ...style }}>{morph(display, p)}</span>;
};

/** Card with a coloured left border. */
export const Card: React.FC<{ tone: string; children: React.ReactNode; style?: React.CSSProperties; grey?: boolean; delay?: number }> = ({ tone, children, style, grey, delay = 0 }) => {
  const p = useIn(delay);
  return (
    <div style={{
      background: grey ? C.cardGrey : C.card, borderRadius: 20, borderLeft: `12px solid ${tone}`, padding: "30px 36px",
      boxShadow: "0 18px 40px rgba(3,10,40,0.35)", color: C.ink, fontFamily: MANROPE, overflow: "hidden", minWidth: 0,
      opacity: p, transform: `translateY(${(1 - p) * 28}px)`, ...style,
    }}>{children}</div>
  );
};

/** Arc gauge for a /100 score. */
export const ArcGauge: React.FC<{ value: number; size: number; tone: string; delay?: number; label?: string }> = ({ value, size, tone, delay = 0, label }) => {
  const f = useCurrentFrame();
  const p = interpolate(f - delay, [0, 40], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const r = size / 2 - size * 0.08, sw = size * 0.09, cx = size / 2, cy = size / 2;
  const start = Math.PI * 0.75, sweep = Math.PI * 1.5;
  const arc = (frac: number) => {
    const a0 = start, a1 = start + sweep * frac;
    const x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${sweep * frac > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
  };
  const frac = Math.max(0.001, Math.min(1, value / 100) * p);
  return (
    <div style={{ position: "relative", width: size, height: size * 0.86 }}>
      <svg width={size} height={size} style={{ position: "absolute", top: 0, left: 0 }}>
        <path d={arc(1)} stroke={C.track} strokeWidth={sw} fill="none" strokeLinecap="round" />
        <path d={arc(frac)} stroke={tone} strokeWidth={sw} fill="none" strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", top: size * 0.3, width: size, textAlign: "center", fontFamily: MANROPE, fontWeight: 800, fontSize: size * 0.28, color: C.ink, ...TABULAR }}>
        {Math.round(value * p)}
      </div>
      {label ? <div style={{ position: "absolute", top: size * 0.62, width: size, textAlign: "center", fontFamily: MANROPE, fontWeight: 600, fontSize: size * 0.11, color: C.inkMute }}>{label}</div> : null}
    </div>
  );
};

/** Threshold bar: zones from the metric's rule, a marker at the value, and the "good" line as the target. */
export const ThresholdBar: React.FC<{ metric: Metric; width: number; delay?: number }> = ({ metric, width, delay = 0 }) => {
  const f = useCurrentFrame();
  const rule = THRESHOLDS[metric.key].rule;
  if ((rule.kind !== "higher" && rule.kind !== "lower") || metric.status !== "ok") return null;
  const v = Number(metric.value);
  const lower = rule.kind === "lower";
  const max = lower ? Math.max(rule.needsWork * 1.6, v * 1.1) : Math.max((rule.great ?? rule.good) * 1.15, v * 1.05, rule.good * 1.4);
  const x = (n: number) => (Math.max(0, Math.min(max, n)) / max) * width;
  const p = interpolate(f - delay, [0, 40], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const zones = lower
    ? [{ a: 0, b: rule.good, c: C.good }, { a: rule.good, b: rule.needsWork, c: C.warn }, { a: rule.needsWork, b: max, c: C.bad }]
    : [{ a: 0, b: rule.needsWork, c: C.bad }, { a: rule.needsWork, b: rule.good, c: C.warn }, { a: rule.good, b: max, c: C.good }];
  const tone = toneOf(grade(metric));
  return (
    <div style={{ position: "relative", width, height: 70, marginTop: 14 }}>
      <div style={{ position: "absolute", top: 12, width, height: 16, borderRadius: 8, overflow: "hidden", display: "flex" }}>
        {zones.map((z, i) => <div key={i} style={{ width: x(z.b) - x(z.a), background: z.c, opacity: 0.22 }} />)}
      </div>
      <div style={{ position: "absolute", top: 12, height: 16, width: x(v) * p, borderRadius: 8, background: tone }} />
      <div style={{ position: "absolute", left: x(rule.good) - 2, top: 2, width: 4, height: 36, background: C.ink, borderRadius: 2 }} />
      <div style={{ position: "absolute", left: Math.min(width - 200, Math.max(0, x(rule.good) - 100)), top: 40, width: 200, textAlign: "center", fontFamily: MANROPE, fontSize: 22, fontWeight: 700, color: C.inkSoft, whiteSpace: "nowrap" }}>
        target {lower ? "≤" : ""}{rule.good}{metric.unit === "s" ? " s" : metric.unit === "%" ? "%" : ""}{lower ? "" : "+"}
      </div>
    </div>
  );
};

/** Diverging bar for a signed % change, centred on 0 (left = down, right = up). */
export const DivergingBar: React.FC<{ metric: Metric; width: number; delay?: number; label: string }> = ({ metric, width, delay = 0, label }) => {
  const f = useCurrentFrame();
  const v = Number(metric.value);
  const p = interpolate(f - delay, [0, 36], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const half = width / 2, len = (Math.min(100, Math.abs(v)) / 100) * half * p;
  const tone = v < 0 ? C.bad : C.good;
  const o = interpolate(f - delay, [-4, 6], [0, 1], clamp);
  return (
    <div style={{ fontFamily: MANROPE, color: C.ink, marginBottom: 22, opacity: o }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, fontWeight: 700, marginBottom: 10 }}>
        <span>{label}</span><Counter display={metric.displayText} delay={delay} style={{ color: tone, fontWeight: 800 }} />
      </div>
      <div style={{ position: "relative", width, height: 22, background: C.track, borderRadius: 11 }}>
        <div style={{ position: "absolute", left: half - 1, top: -6, width: 2, height: 34, background: C.inkMute }} />
        <div style={{ position: "absolute", top: 0, height: 22, borderRadius: 11, background: tone, left: v < 0 ? half - len : half, width: len }} />
      </div>
    </div>
  );
};

/** Shrinks text to fit one line: long domains / names never overflow. */
export function fitSize(text: string, maxWidth: number, base: number, minSize = 18, charW = 0.56): number {
  return Math.max(minSize, Math.min(base, maxWidth / Math.max(1, text.length * charW)));
}

export const Pill: React.FC<{ text: string; tone: string }> = ({ text, tone }) => (
  <span style={{ display: "inline-block", padding: "7px 18px", borderRadius: 999, background: `${tone}1F`, color: tone, fontWeight: 800, fontSize: 22, fontFamily: MANROPE, whiteSpace: "nowrap" }}>{text}</span>
);
