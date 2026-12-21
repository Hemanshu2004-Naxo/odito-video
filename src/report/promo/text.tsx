/** Kinetic typography: masked word reveals, marker sweeps, rolling-digit numbers, word-by-word captions. */
import React from "react";
import { useCurrentFrame } from "remotion";
import { FONT, INK } from "./theme";
import { backOut, easeIn, easeOut, prog, stagger } from "./motion";

/** Words slide up out of a mask, staggered; they leave the same way (eased in) at `outAt`. */
export const Kinetic: React.FC<{
  text: string; at: number; outAt?: number; size: number; weight?: 600 | 800; color?: string; gapMs?: number;
  highlight?: { word: number; color: string; at: number }; align?: "left" | "center"; letter?: boolean; lineHeight?: number; maxWidth?: number;
}> = ({ text, at, outAt, size, weight = 800, color = INK.white, gapMs = 80, highlight, align = "center", letter = false, lineHeight = 1.08, maxWidth }) => {
  const f = useCurrentFrame();
  const words = text.split(" ");
  let unit = 0;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: align === "center" ? "center" : "flex-start", columnGap: size * 0.26, rowGap: size * 0.05, fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight, color, maxWidth, letterSpacing: size > 120 ? -size * 0.025 : -size * 0.01, fontVariantNumeric: "tabular-nums" }}>
      {words.map((w, i) => {
        const pieces = letter ? [...w] : [w];
        const isHi = highlight && highlight.word === i;
        const sweep = isHi ? prog(f, highlight!.at, 14, easeOut) : 0;
        return (
          <span key={i} style={{ position: "relative", display: "inline-flex", overflow: "hidden", paddingBottom: size * 0.08, marginBottom: -size * 0.08 }}>
            {isHi ? <span style={{ position: "absolute", left: -size * 0.08, right: -size * 0.08, bottom: size * 0.1, height: size * 0.42, background: highlight!.color, opacity: 0.9, borderRadius: size * 0.08, transform: `scaleX(${sweep})`, transformOrigin: "left center" }} /> : null}
            {pieces.map((p, j) => {
              const d = at + stagger(unit++, letter ? 35 : gapMs);
              const y = (1 - prog(f, d, 14, backOut)) * 110 + (outAt !== undefined ? prog(f, outAt + stagger(i, 40), 10, easeIn) * -110 : 0);
              return <span key={j} style={{ position: "relative", display: "inline-block", transform: `translateY(${y}%)`, whiteSpace: "pre" }}>{p}</span>;
            })}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Rolling-digit number (odometer). Animates from `from` to `to` (both in the display unit, e.g. 185 → 81.2 for
 * "185K" → "81.2K"); the last frame shows exactly `finalText`. Digits roll; higher places turn as lower ones wrap.
 */
export const Rolling: React.FC<{ from: number; to: number; finalText: string; at: number; dur: number; size: number; color: string; weight?: 600 | 800 }> = ({ from, to, finalText, at, dur, size, color, weight = 800 }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, dur, easeOut);
  if (p >= 1) return <span style={{ fontFamily: FONT, fontWeight: weight, fontSize: size, color, fontVariantNumeric: "tabular-nums", letterSpacing: -size * 0.03, lineHeight: 1 }}>{finalText}</span>;
  const m = /^([^\d]*)(\d[\d,]*)(\.(\d+))?(.*)$/.exec(finalText);
  if (!m) return <span>{finalText}</span>;
  const [, pre, intPart, , dec = "", post] = m;
  const decimals = dec.length;
  const v = from + (to - from) * p;
  const intDigits = Math.max(String(Math.floor(Math.max(from, to))).length, intPart.replace(/,/g, "").length);
  const scale = Math.pow(10, decimals);
  const units = v * scale; // value in the smallest displayed place
  const places = intDigits + decimals;
  // Continuous offset for each column, lowest place first, with odometer carry.
  const offsets: number[] = [];
  for (let k = 0; k < places; k++) {
    const u = units / Math.pow(10, k);
    if (k === 0) offsets.push(((u % 10) + 10) % 10);
    else { const d = Math.floor(u) % 10, lower = offsets[k - 1]; offsets.push(d + Math.max(0, lower - 9)); }
  }
  const lead = Math.floor(Math.abs(v)).toString().length;
  const cols: React.ReactNode[] = [];
  for (let k = places - 1; k >= 0; k--) {
    const isInt = k >= decimals;
    const intPos = k - decimals; // 0 = ones
    if (isInt && intPos >= lead && intPos > 0) continue; // no leading zeros
    cols.push(<Digit key={k} offset={offsets[k]} size={size} />);
    if (isInt && intPos > 0 && intPos % 3 === 0 && intPart.includes(",")) cols.push(<span key={`c${k}`}>,</span>);
    if (k === decimals && decimals > 0) cols.push(<span key="dot">.</span>);
  }
  return (
    <span style={{ display: "inline-flex", alignItems: "baseline", fontFamily: FONT, fontWeight: weight, fontSize: size, color, fontVariantNumeric: "tabular-nums", letterSpacing: -size * 0.03, lineHeight: 1 }}>
      {pre}{cols}{post}
    </span>
  );
};

const Digit: React.FC<{ offset: number; size: number }> = ({ offset, size }) => (
  <span style={{ display: "inline-block", height: size, overflow: "hidden", position: "relative", width: "0.62em" }}>
    <span style={{ position: "absolute", left: 0, top: 0, transform: `translateY(${-offset * size}px)`, display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d, i) => <span key={i} style={{ height: size, lineHeight: `${size}px` }}>{d}</span>)}
    </span>
  </span>
);

/** One caption word with its start time in frames (scene-relative). */
export interface CapWord { w: string; at: number }

/** Bold word-by-word captions: the current line's words pop in as spoken; the spoken word is brightest. */
export const Captions: React.FC<{ words: CapWord[]; endAt: number; bottom: number; width: number; size: number }> = ({ words, endAt, bottom, width, size }) => {
  const f = useCurrentFrame();
  if (!words.length || f < words[0].at - 2 || f > endAt + 6) return null;
  // Lines of up to 6 words (the owner's limit is 8 on screen at once, including the headline).
  const lines: CapWord[][] = [];
  for (let i = 0; i < words.length; i += 6) lines.push(words.slice(i, i + 6));
  const li = Math.max(0, lines.findIndex((l, i) => f < (lines[i + 1]?.[0].at ?? Infinity)));
  const line = lines[li];
  const out = prog(f, endAt, 6, easeIn);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom, display: "flex", justifyContent: "center", opacity: 1 - out }}>
      <div style={{ maxWidth: width, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `0 ${size * 0.28}px`, padding: `${size * 0.22}px ${size * 0.55}px`, borderRadius: size * 0.4, background: "rgba(4,9,30,0.82)", fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1.25 }}>
        {line.map((cw, i) => {
          const p = prog(f, cw.at - 1, 6, backOut);
          const spoken = f >= cw.at;
          return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - p) * 30}%) scale(${0.85 + 0.15 * p})`, opacity: p, color: spoken ? INK.white : "rgba(255,255,255,0.55)" }}>{cw.w}</span>;
        })}
      </div>
    </div>
  );
};
