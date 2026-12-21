/**
 * The homepage video look: black glass. Every homepage audit video uses this (owner, 2026-12-18: "black glass bg, not navy").
 * Near-black base, very soft brand-colour light leaks, slow drifting glass outlines, film grain.
 * Cards on top are frosted glass (see GLASS): translucent white, blur, thin light border, top highlight.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { easeInOut, prog } from "../../report/promo/motion";

export const BLACK = { base: "#050608", lift: "#0B0D12", edge: "#14171F" } as const;

/** Frosted-glass surface for cards, pills, rows. */
export const GLASS: React.CSSProperties = {
  background: "linear-gradient(160deg, rgba(255,255,255,0.10), rgba(255,255,255,0.03))",
  border: "1.5px solid rgba(255,255,255,0.12)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14), 0 24px 60px rgba(0,0,0,0.55)",
  backdropFilter: "blur(14px)",
};

export const BlackGlassBackground: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const kick = cuts.reduce((s, c, i) => s + prog(f, c - 6, 16, easeInOut) * (i % 2 ? -1 : 1), 0);
  const far = kick * 50 + Math.sin(f / 140) * 30, mid = kick * 140 + Math.sin(f / 90) * 24;
  const gx = 50 + Math.sin(f / 170) * 16, gy = 30 + Math.cos(f / 210) * 10;
  const shapes = [
    { x: 0.12, y: 0.22, r: 180, k: "ring" }, { x: 0.86, y: 0.18, r: 120, k: "square" }, { x: 0.78, y: 0.8, r: 220, k: "ring" },
    { x: 0.2, y: 0.84, r: 90, k: "square" }, { x: 0.5, y: 0.08, r: 60, k: "ring" },
  ];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 75% 60% at ${gx}% ${gy}%, ${BLACK.edge} 0%, ${BLACK.lift} 40%, ${BLACK.base} 100%)`, overflow: "hidden" }}>
      {/* far layer: faint light leaks in the brand colours */}
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${far}px)` }}>
        <div style={{ position: "absolute", left: width * 0.62, top: height * -0.25, width: 1000, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(52,222,151,0.07), transparent 65%)", transform: `translateY(${Math.sin(f / 120) * 30}px)` }} />
        <div style={{ position: "absolute", left: width * -0.2, top: height * 0.45, width: 1100, height: 1100, borderRadius: "50%", background: "radial-gradient(circle, rgba(167,130,242,0.07), transparent 65%)", transform: `translateY(${Math.cos(f / 130) * 30}px)` }} />
      </div>
      {/* mid layer: glass outlines drifting slowly */}
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${mid}px)` }}>
        {shapes.map((s, i) => (
          <div key={i} style={{
            position: "absolute", left: s.x * width - s.r, top: s.y * height - s.r + Math.sin(f / (70 + i * 13) + i) * 24, width: s.r * 2, height: s.r * 2,
            border: "1.5px solid rgba(255,255,255,0.05)", background: "linear-gradient(150deg, rgba(255,255,255,0.025), transparent 60%)",
            borderRadius: s.k === "ring" ? "50%" : s.r * 0.3, transform: `rotate(${s.k === "square" ? 12 + Math.sin(f / 200 + i) * 6 : 0}deg)`,
          }} />
        ))}
      </div>
      {/* vignette */}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 90% 80% at 50% 45%, transparent 55%, rgba(0,0,0,0.65) 100%)" }} />
      <Grain />
    </AbsoluteFill>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 3) % 6;
  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.05, mixBlendMode: "overlay" }}>
      <filter id={`hgrain${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" /></filter>
      <rect width="100%" height="100%" filter={`url(#hgrain${seed})`} />
    </svg>
  );
};
