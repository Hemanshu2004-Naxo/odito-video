/** Near-black stage, a warm amber glow that drifts and breathes, a faint Squid Ink corner, fine grain. */
import React from "react";
import { AbsoluteFill, staticFile } from "remotion";
import { noise2D } from "@remotion/noise";
import { C, Layout } from "./theme";

export const Stage: React.FC<{ t: number; L: Layout; glow?: number }> = ({ t, L, glow = 1 }) => {
  const gx = 50 + noise2D("gx", t * 0.12, 0) * 16;
  const gy = 46 + noise2D("gy", 0, t * 0.12) * 12;
  const breathe = 0.75 + 0.25 * Math.sin(t * 1.3);
  return (
    <AbsoluteFill style={{ background: C.stage }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse ${L.portrait ? "95% 55%" : "60% 70%"} at ${gx}% ${gy}%, rgba(255,150,40,${0.2 * breathe * glow}) 0%, rgba(160,80,20,${0.08 * breathe * glow}) 45%, rgba(0,0,0,0) 75%)`,
        }}
      />
      <AbsoluteFill
        style={{ background: `radial-gradient(circle at 0% 100%, ${C.squid}cc 0%, ${C.squid}33 28%, rgba(0,0,0,0) 52%)` }}
      />
    </AbsoluteFill>
  );
};

/** Grain + vignette, drawn on top of everything. */
export const Finish: React.FC<{ frame: number }> = ({ frame }) => {
  const ox = (frame * 137) % 512;
  const oy = (frame * 251) % 512;
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)" }} />
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile("atoz/grain.png")})`,
          backgroundPosition: `${ox}px ${oy}px`,
          mixBlendMode: "overlay",
          opacity: 0.16,
        }}
      />
    </>
  );
};
