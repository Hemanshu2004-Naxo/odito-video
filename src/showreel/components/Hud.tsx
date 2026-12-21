import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { brand, FONT, MONO, QUAD, TOTAL_FRAMES } from "../theme";
import { ease, ramp } from "../lib/motion";
import { CountUp } from "./Geometry";

/** Chapter marker, top-left: index, rule, title. Types itself on, wipes off. */
export const SectionTag: React.FC<{ index: string; title: string; at?: number; out?: number }> = ({ index, title, at = 0, out = 9999 }) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, at, at + 16, 0, 1, ease.outExpo);
  const o = ramp(frame, out - 8, out, 1, 0);
  const chars = Math.ceil(title.length * ramp(frame, at + 4, at + 22, 0, 1, ease.out));
  return (
    <div style={{ position: "absolute", left: 72, top: 60, display: "flex", alignItems: "center", gap: 18, opacity: o, fontFamily: MONO, fontSize: 17, letterSpacing: "0.18em", color: brand.muted }}>
      <div style={{ display: "grid", gridTemplateColumns: "8px 8px", gap: 3, transform: `rotate(${(1 - t) * 90}deg)`, opacity: t }}>
        {QUAD.map((c, i) => (
          <div key={i} style={{ width: 8, height: 8, background: [QUAD[0], QUAD[1], QUAD[3], QUAD[2]][i], borderRadius: [`8px 0 0 0`, `0 8px 0 0`, `0 0 0 8px`, `0 0 8px 0`][i] }} />
        ))}
      </div>
      <span style={{ color: brand.text, opacity: t }}>{index}</span>
      <div style={{ width: 56 * t, height: 1, background: brand.lineHi }} />
      <span>{title.slice(0, chars).toUpperCase()}</span>
    </div>
  );
};

/** Persistent reel chrome: crop marks, running timecode and a progress hairline. */
export const ReelChrome: React.FC = () => {
  const frame = useCurrentFrame();
  const appear = ramp(frame, 6, 30);
  const secs = frame / 30;
  const tc = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(Math.floor(secs % 60)).padStart(2, "0")}:${String(frame % 30).padStart(2, "0")}`;
  const fade = ramp(frame, TOTAL_FRAMES - 150, TOTAL_FRAMES - 120, 1, 0);
  const m = 36;
  const L = 22;
  const corner = (x: number, y: number, dx: number, dy: number) => (
    <path d={`M ${x} ${y + dy * L} L ${x} ${y} L ${x + dx * L} ${y}`} stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} fill="none" />
  );
  return (
    <AbsoluteFill style={{ opacity: appear * fade, pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {corner(m, m, 1, 1)}
        {corner(1920 - m, m, -1, 1)}
        {corner(1920 - m, 1080 - m, -1, -1)}
        {corner(m, 1080 - m, 1, -1)}
      </svg>
      <div style={{ position: "absolute", right: 72, bottom: 54, fontFamily: MONO, fontSize: 15, letterSpacing: "0.16em", color: "rgba(255,255,255,0.4)", fontVariantNumeric: "tabular-nums" }}>
        ODITO · {tc}
      </div>
      <div style={{ position: "absolute", left: 72, bottom: 62, width: 260, height: 2, background: "rgba(255,255,255,0.1)" }}>
        <div style={{ width: `${(frame / TOTAL_FRAMES) * 100}%`, height: 2, background: brand.cyan }} />
      </div>
    </AbsoluteFill>
  );
};

/** Editorial stat block: huge figure, label, and a source line naming the real screen. */
export const StatBlock: React.FC<{
  value: number;
  at: number;
  label: string;
  detail?: string;
  color?: string;
  size?: number;
  decimals?: number;
  suffix?: string;
  align?: "left" | "right";
}> = ({ value, at, label, detail, color = brand.text, size = 260, decimals, suffix, align = "left" }) => {
  const frame = useCurrentFrame();
  const t = ramp(frame, at, at + 16, 0, 1, ease.outExpo);
  const lt = ramp(frame, at + 8, at + 24, 0, 1, ease.outExpo);
  return (
    <div style={{ textAlign: align, fontFamily: FONT }}>
      <div style={{ overflow: "hidden", paddingBottom: 6 }}>
        <div style={{ fontSize: size, fontWeight: 700, letterSpacing: "-0.06em", lineHeight: 0.86, color, transform: `translateY(${(1 - t) * 100}%)` }}>
          <CountUp value={value} at={at} dur={34} decimals={decimals} suffix={suffix} />
        </div>
      </div>
      <div style={{ height: 2, width: `${lt * 100}%`, background: `linear-gradient(90deg, ${color}, transparent)`, margin: "26px 0 22px", marginLeft: align === "right" ? "auto" : 0 }} />
      <div style={{ overflow: "hidden" }}>
        <div style={{ fontSize: 46, fontWeight: 700, letterSpacing: "-0.02em", color: brand.text, transform: `translateY(${(1 - lt) * 110}%)` }}>{label}</div>
      </div>
      {detail ? (
        <div style={{ marginTop: 14, fontFamily: MONO, fontSize: 18, letterSpacing: "0.12em", color: brand.muted, opacity: lt, textTransform: "uppercase" }}>{detail}</div>
      ) : null}
    </div>
  );
};
