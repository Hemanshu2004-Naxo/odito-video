import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { brand, MONO } from "../theme";
import { BOX, REAL, SCREENS } from "../data";
import { ease, ramp } from "../lib/motion";
import { Exit, Word, brandGradient } from "../components/Kinetic";
import { Grid, Pulse, ScoreRing } from "../components/Geometry";
import { ScreenCamera } from "../components/ScreenCamera";
import { SectionTag } from "../components/Hud";

const RING = 300;
const RING_Y = 300; // top of ring row
const RING_CY = RING_Y + RING / 2;
const RING_R = RING / 2 - 14;
const COLS = [480, 960, 1440];

// AISO screen pose that puts the app's own score ring exactly over the motion-graphic ring.
const A = BOX.aiso.ring;
const MATCH_S = RING_R / A.r;
const MATCH = { cx: A.cx - (COLS[0] - 960) / MATCH_S, cy: A.cy - (RING_CY - 540) / MATCH_S, s: MATCH_S };

const CARD_S = 0.3;
const CARD_X = 620;

/** 1110–1470: the hero section. Kinetic line → three real scores → the real AISO/AEO/GEO hubs. */
export const AiSearchScene: React.FC = () => {
  const frame = useCurrentFrame();
  const ringsOut = ramp(frame, 166, 180, 0, 1, ease.inOutExpo);
  const finalOut = ramp(frame, 344, 360, 0, 1, ease.inOutExpo);
  const rings: Array<[number, string, string, string, string]> = [
    [REAL.aiso.score, "AISO", "AI search optimization", brand.cyan, brand.indigo],
    [REAL.aeo.score, "AEO", "Answer engine optimization", brand.violet, brand.indigo],
    [REAL.geo.score, "GEO", "Generative engine optimization", brand.green, brand.cyan],
  ];
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid opacity={0.45} step={90} drift={0.6} />
      <Pulse at={0} every={22} color={brand.violet} count={5} />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Exit at={72} dur={14}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <Word text="OPTIMIZE FOR" at={4} mode="rise" size={96} color={brand.muted} />
            <Word text="THE NEXT GENERATION" at={15} mode="slam" size={140} />
            <Word text="OF SEARCH." at={30} mode="letters" size={140} gradient={brandGradient} />
          </div>
        </Exit>
      </AbsoluteFill>

      {frame >= 86 && frame < 182 ? (
        <AbsoluteFill>
          <div
            style={{
              position: "absolute",
              top: 170,
              width: "100%",
              textAlign: "center",
              fontFamily: MONO,
              fontSize: 18,
              letterSpacing: "0.3em",
              color: brand.muted,
              opacity: ramp(frame, 92, 104) * (1 - ringsOut),
            }}
          >
            LIVE AUDIT · NAXONIFY.COM
          </div>
          {rings.map(([v, label, sub, c1, c2], i) => {
            const away = i === 0 ? 0 : ringsOut;
            return (
              <div
                key={label}
                style={{
                  position: "absolute",
                  left: COLS[i] - RING / 2,
                  top: RING_Y,
                  transform: `translate(${away * (i === 1 ? 0 : 600)}px, ${away * (i === 1 ? 700 : 300)}px)`,
                  opacity: i === 0 ? 1 - ramp(frame, 172, 180) : 1 - away,
                }}
              >
                <ScoreRing value={v} at={96 + i * 15} size={RING} color={c1} color2={c2} label={label} sub={sub} />
              </div>
            );
          })}
        </AbsoluteFill>
      ) : null}

      <AbsoluteFill style={{ opacity: 1 - finalOut, transform: `scale(${1 + finalOut * 0.2})` }}>
        <Sequence from={166} layout="none">
          <ScreenCamera
            id="aiso"
            src={SCREENS.aiso}
            keys={[
              { f: 0, ...MATCH, o: 0 },
              { f: 12, ...MATCH, o: 1 },
              { f: 30, cx: 960, cy: 540, s: 1 },
              { f: 46, cx: 1090, cy: 598, s: 1.18 },
              { f: 92, cx: 1090, cy: 598, s: 1.22 },
              { f: 112, cx: 960, cy: 540, s: CARD_S, ox: -CARD_X, ry: 14, rx: 6 },
              { f: 178, cx: 960, cy: 540, s: CARD_S * 1.05, ox: -CARD_X * 1.04, ry: 10, rx: 4 },
            ]}
            highlights={[
              { box: BOX.aiso.gptbot, from: 50, to: 94, color: brand.green, label: "GPTBOT · PASS" },
              { box: { ...BOX.aiso.gptbot, x: 832 }, from: 57, to: 94, color: brand.green, label: "CLAUDEBOT · PASS" },
              { box: { ...BOX.aiso.gptbot, x: 1364 }, from: 64, to: 94, color: brand.green, label: "PERPLEXITYBOT · PASS" },
            ]}
          />
        </Sequence>
        <Sequence from={266} layout="none">
          <ScreenCamera
            id="aeo"
            src={SCREENS.aeo}
            keys={[
              { f: 0, s: CARD_S, oy: 900, rx: -30, o: 0 },
              { f: 6, o: 1 },
              { f: 18, s: CARD_S, oy: 0, rx: 6 },
              { f: 78, s: CARD_S * 1.05, oy: 0, rx: 4 },
            ]}
          />
        </Sequence>
        <Sequence from={276} layout="none">
          <ScreenCamera
            id="geo"
            src={SCREENS.geo}
            keys={[
              { f: 0, s: CARD_S, ox: 1400, ry: -50, o: 0 },
              { f: 6, o: 1 },
              { f: 18, s: CARD_S, ox: CARD_X, ry: -14, rx: 6 },
              { f: 68, s: CARD_S * 1.05, ox: CARD_X * 1.04, ry: -10, rx: 4 },
            ]}
          />
        </Sequence>
        {[
          ["AISO HUB", REAL.aiso.score, 286],
          ["AEO HUB", REAL.aeo.score, 292],
          ["GEO HUB", REAL.geo.score, 298],
        ].map(([name, v, at], i) => (
          <div
            key={String(name)}
            style={{
              position: "absolute",
              top: 735,
              left: 960 + (i - 1) * CARD_X - 200,
              width: 400,
              textAlign: "center",
              fontFamily: MONO,
              fontSize: 20,
              letterSpacing: "0.2em",
              color: brand.text,
              opacity: ramp(frame, Number(at), Number(at) + 10),
            }}
          >
            {name} <span style={{ color: brand.muted }}>· {v}/100</span>
          </div>
        ))}
      </AbsoluteFill>
      <SectionTag index="04" title="AI search visibility" at={92} out={352} />
    </AbsoluteFill>
  );
};
