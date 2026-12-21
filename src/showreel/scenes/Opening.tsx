import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { brand, FONT, MONO, QUAD } from "../theme";
import { ease, ramp } from "../lib/motion";
import { Exit, Word, brandGradient } from "../components/Kinetic";
import { Grid, Pulse } from "../components/Geometry";
import { OditoLogo } from "../components/OditoLogo";
import { SectionTag } from "../components/Hud";

/** 0–120: "SEARCH VISIBILITY IS CHANGING." — the letters of CHANGING literally shuffle. */
export const HookScene: React.FC = () => (
  <AbsoluteFill style={{ background: brand.bg }}>
    <Grid at={0} />
    <AbsoluteFill style={{ padding: "250px 0 0 150px" }}>
      <Exit at={96} dur={14}>
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <Word text="SEARCH" at={15} mode="slam" size={210} />
          <Word text="VISIBILITY" at={30} mode="slam" size={210} />
          <div>
            <Word text="IS " at={45} mode="rise" size={210} color={brand.muted} />
            <Word text="CHANGING." at={50} mode="letters" size={210} gradient={brandGradient} shuffleFrom={72} />
          </div>
        </div>
      </Exit>
    </AbsoluteFill>
  </AbsoluteFill>
);

// Logo box centre for the zoom-through: the logo sits centred, so the mark hole is fixed.
const LOGO_W = 1100;
const LOGO_K = LOGO_W / 1200;
const LOGO_LEFT = (1920 - LOGO_W) / 2;
const LOGO_TOP = 540 - (424 * LOGO_K) / 2 - 30;
const HOLE_X = LOGO_LEFT + 1041 * LOGO_K;
const HOLE_Y = LOGO_TOP + 265 * LOGO_K;

/** 120–240: mark assembles from four quadrants, letters rise, then we fly through the mark's centre. */
export const LogoScene: React.FC = () => {
  const frame = useCurrentFrame();
  const zoom = Math.pow(60, ramp(frame, 100, 120, 0, 1, ease.in));
  const subT = ramp(frame, 52, 70, 0, 1, ease.outExpo);
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid at={0} opacity={0.6} />
      <Pulse cx={HOLE_X} cy={HOLE_Y} at={34} every={20} color={brand.indigo} count={4} />
      <AbsoluteFill style={{ transformOrigin: `${HOLE_X}px ${HOLE_Y}px`, transform: `scale(${zoom})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: LOGO_TOP - 90, textAlign: "center", fontFamily: MONO, fontSize: 24, letterSpacing: "0.5em", color: brand.muted }}>
          {"MEET".slice(0, Math.ceil(4 * ramp(frame, 8, 20)))}
        </div>
        <div style={{ position: "absolute", left: LOGO_LEFT, top: LOGO_TOP }}>
          <OditoLogo width={LOGO_W} at={4} markAt={4} lettersAt={24} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: LOGO_TOP + 424 * LOGO_K + 60,
            textAlign: "center",
            fontFamily: FONT,
            fontWeight: 500,
            fontSize: 40,
            letterSpacing: "-0.01em",
            color: brand.text,
            opacity: subT,
            transform: `translateY(${(1 - subT) * 30}px)`,
          }}
        >
          AI-powered SEO &amp; search visibility platform
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const PLATFORMS = ["chatgpt.png", "claude.png", "gemini.png", "perplexity-ai.png", "bing.png"];
const LENSES: Array<[string, string, string]> = [
  ["SEO", QUAD[0], "Search engines"],
  ["AEO", QUAD[1], "Answer engines"],
  ["GEO", QUAD[2], "Generative engines"],
  ["AISO", QUAD[3], "AI crawlers"],
];

/** 240–390: classic SEO is one of four lenses; AI search assistants orbit the brand. */
export const BeyondScene: React.FC = () => {
  const frame = useCurrentFrame();
  const cx = 1500;
  const cy = 420;
  const out = ramp(frame, 136, 150, 0, 1, ease.inOutExpo);
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid at={0} opacity={0.5} />
      <AbsoluteFill style={{ opacity: 1 - out, transform: `translateY(${-out * 120}px)` }}>
        <div style={{ position: "absolute", left: 150, top: 200, display: "flex", flexDirection: "column" }}>
          <Word text="BEYOND" at={0} mode="slam" size={150} />
          <Word text="TRADITIONAL" at={10} mode="rise" size={150} color={brand.muted} />
          <Word text="SEO." at={18} mode="rise" size={150} />
        </div>

        {/* orbit */}
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
          {[150, 250, 340].map((r, i) => {
            const t = ramp(frame, 14 + i * 5, 44 + i * 5, 0, 1, ease.inOutExpo);
            const c = 2 * Math.PI * r;
            return (
              <circle
                key={r}
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke={i === 1 ? "rgba(255,255,255,0.22)" : brand.line}
                strokeWidth={1.4}
                strokeDasharray={i === 2 ? `4 10` : `${c * t} ${c}`}
                opacity={i === 2 ? t : 1}
                transform={`rotate(${-90 + frame * 0.2} ${cx} ${cy})`}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: "absolute",
            left: cx - 70,
            top: cy - 70,
            width: 140,
            height: 140,
            borderRadius: 999,
            background: brand.surface,
            border: `1px solid ${brand.lineHi}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: MONO,
            fontSize: 15,
            letterSpacing: "0.16em",
            color: brand.text,
            textAlign: "center",
            opacity: ramp(frame, 20, 32),
            transform: `scale(${ramp(frame, 20, 34, 0.6, 1, ease.back)})`,
          }}
        >
          YOUR
          <br />
          BRAND
        </div>
        {PLATFORMS.map((p, i) => {
          const at = 30 + i * 6;
          const t = ramp(frame, at, at + 16, 0, 1, ease.back);
          const a = (i / PLATFORMS.length) * Math.PI * 2 - Math.PI / 2 + frame * 0.006;
          const r = 250;
          const x = cx + Math.cos(a) * r * t;
          const y = cy + Math.sin(a) * r * t;
          return (
            <div
              key={p}
              style={{
                position: "absolute",
                left: x - 46,
                top: y - 46,
                width: 92,
                height: 92,
                borderRadius: 24,
                background: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                opacity: ramp(frame, at, at + 6),
                boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
              }}
            >
              <Img src={staticFile(`ai-platforms/${p}`)} style={{ width: 54, height: 54, objectFit: "contain" }} />
            </div>
          );
        })}
        <div
          style={{
            position: "absolute",
            left: 1350,
            width: 520,
            top: cy + 385,
            lineHeight: 1.7,
            textAlign: "center",
            fontFamily: MONO,
            fontSize: 17,
            letterSpacing: "0.14em",
            color: brand.muted,
            opacity: ramp(frame, 58, 72),
          }}
        >
          AI CRAWLERS ODITO CHECKS
          <br />
          GPTBOT · CLAUDEBOT · PERPLEXITYBOT
          <br />
          GOOGLE-EXTENDED · BINGBOT
        </div>

        {/* four lenses, one per logo quadrant colour, on the beat */}
        <div style={{ position: "absolute", left: 150, top: 790, display: "flex", gap: 46, alignItems: "flex-end" }}>
          {LENSES.map(([name, color, sub], i) => {
            const at = 75 + i * 15;
            const t = ramp(frame, at, at + 10, 0, 1, ease.outExpo);
            return (
              <div key={name} style={{ opacity: ramp(frame, at, at + 4) }}>
                <div style={{ height: 4, width: `${t * 100}%`, background: color, marginBottom: 18, borderRadius: 2 }} />
                <div
                  style={{
                    fontFamily: FONT,
                    fontWeight: 700,
                    fontSize: 104,
                    letterSpacing: "-0.04em",
                    lineHeight: 0.9,
                    color: brand.text,
                    transform: `scale(${1 + (1 - t) * 0.4})`,
                    transformOrigin: "left bottom",
                    filter: t < 0.98 ? `blur(${(1 - t) * 12}px)` : undefined,
                  }}
                >
                  {name}
                </div>
                <div style={{ marginTop: 12, fontFamily: MONO, fontSize: 16, letterSpacing: "0.14em", color: brand.muted, textTransform: "uppercase" }}>{sub}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
      <SectionTag index="00" title="The new search" at={4} out={140} />
    </AbsoluteFill>
  );
};
