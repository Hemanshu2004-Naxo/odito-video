import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { brand, MONO } from "../theme";
import { BOX, REAL, SCREENS, SITE_URL } from "../data";
import { ease, ramp } from "../lib/motion";
import { Exit, Word, brandGradient } from "../components/Kinetic";
import { Grid, Pulse } from "../components/Geometry";
import { ScreenCamera, focusOn } from "../components/ScreenCamera";
import { SectionTag } from "../components/Hud";
import { OditoLogo } from "../components/OditoLogo";

/** 1470–1650: FROM INSIGHTS TO ACTION — ARIA insight → the Fix control → Fix with AI column. */
export const ActionScene: React.FC = () => {
  const insight = BOX.technical.insight;
  const row = BOX.technical.securityRow;
  const fixCol = BOX.onpage.fixColumn;
  const listFocus = { cx: (300 + fixCol.x + fixCol.w) / 2, cy: fixCol.y + fixCol.h / 2, s: 1.3 };
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid opacity={0.4} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Exit at={44} dur={12}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <Word text="FROM INSIGHTS" at={0} mode="rise" size={150} color={brand.muted} />
            <Word text="TO ACTION." at={15} mode="slam" size={190} color={brand.green} />
          </div>
        </Exit>
      </AbsoluteFill>
      <Sequence from={44} durationInFrames={80} layout="none">
        <ScreenCamera
          id="insight"
          src={SCREENS.technical}
          keys={[
            { f: 0, ...focusOn(insight, 2.0), rz: -5, o: 0 },
            { f: 10, ...focusOn(insight, 2.1), rz: 0, o: 1 },
            { f: 50, ...focusOn(insight, 2.2) },
            { f: 51, ...focusOn(row, 1.85) },
            { f: 72, ...focusOn(row, 1.95) },
            { f: 80, ...focusOn(row, 1.6), cx: -900 },
          ]}
          highlights={[
            { box: insight, from: 12, to: 44, color: brand.violet, label: `ARIA INSIGHT · +${REAL.technical.insightGain} HEALTH PTS (EST.)`, dim: 0.55 },
            { box: row, from: 53, to: 76, color: brand.red, label: "CRITICAL · 71 PAGES", pad: 4 },
            { box: BOX.technical.securityFix, from: 62, to: 76, color: brand.violet, pad: 6 },
          ]}
        />
      </Sequence>
      <Sequence from={114} durationInFrames={66} layout="none">
        <ScreenCamera
          id="fixai"
          src={SCREENS.onpage}
          keys={[
            { f: 0, ...listFocus, cx: 2700 },
            { f: 10, ...listFocus },
            { f: 54, ...listFocus, s: 1.36 },
            { f: 66, ...listFocus, s: 2.4, o: 0.35 },
          ]}
          highlights={[{ box: fixCol, from: 12, to: 60, color: brand.violet, label: "FIX WITH AI", dim: 0.45, pad: 6 }]}
        />
      </Sequence>
      <SectionTag index="05" title="AI recommendations" at={46} out={176} />
    </AbsoluteFill>
  );
};

/** 1650–1740: the real Google Visibility hub — the three Google services it connects. */
export const ConnectScene: React.FC = () => {
  const frame = useCurrentFrame();
  const G = BOX.google;
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <ScreenCamera
        id="google"
        src={SCREENS.google}
        keys={[
          { f: 0, s: 0.8, ry: -16, ox: 300, cx: 1087, cy: 600, o: 0.5 },
          { f: 4, o: 1 },
          { f: 16, s: 1.0, ry: -4, ox: 0, cx: 1087, cy: 590 },
          { f: 80, s: 1.06, ry: 0, cx: 1087, cy: 600 },
          { f: 90, s: 1.4, cx: 1087, cy: 600, o: 0.4 },
        ]}
        highlights={[
          { box: G.searchConsole, from: 18, to: 86, color: brand.cyan, label: "GOOGLE SEARCH CONSOLE", pad: 4 },
          { box: G.analytics, from: 30, to: 86, color: brand.green, label: "GOOGLE ANALYTICS", pad: 4 },
          { box: G.businessProfile, from: 42, to: 86, color: brand.violet, label: "GOOGLE BUSINESS PROFILE", pad: 4 },
        ]}
      />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,4,6,0.97) 0%, rgba(4,4,6,0.9) 22%, rgba(4,4,6,0) 32%)" }} />
      <div style={{ position: "absolute", left: 150, top: 118, opacity: ramp(frame, 80, 88, 1, 0) }}>
        <Word text="CONNECTS TO " at={2} mode="slam" size={104} />
        <Word text="GOOGLE." at={10} mode="slam" size={104} color={brand.cyan} />
      </div>
      <SectionTag index="06" title="Integrations" at={2} out={86} />
    </AbsoluteFill>
  );
};

/** 1740–1980: lock-up, the line, the URL. */
export const FinaleScene: React.FC = () => {
  const frame = useCurrentFrame();
  const W = 760;
  const H = (424 * W) / 1200;
  const top = 230;
  const urlT = ramp(frame, 104, 124, 0, 1, ease.outExpo);
  const fadeOut = ramp(frame, 226, 240, 1, 0, ease.in);
  return (
    <AbsoluteFill style={{ background: brand.bg, opacity: fadeOut }}>
      <Grid opacity={0.6} />
      <Pulse cx={(1920 - W) / 2 + (1041 * W) / 1200} cy={top + (265 * W) / 1200} at={14} every={26} color={brand.indigo} count={4} />
      <div style={{ position: "absolute", left: (1920 - W) / 2, top }}>
        <OditoLogo width={W} at={2} markAt={2} lettersAt={20} />
      </div>
      <div style={{ position: "absolute", top: top + H + 80, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <Word text="ONE PLATFORM." at={52} mode="slam" size={88} />
        <Word text="COMPLETE SEARCH INTELLIGENCE." at={64} mode="letters" size={88} gradient={brandGradient} />
      </div>
      <div style={{ position: "absolute", top: top + H + 330, width: "100%", display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: "0.12em", color: brand.text, opacity: urlT, transform: `translateY(${(1 - urlT) * 20}px)` }}>
          {SITE_URL.slice(0, Math.ceil(SITE_URL.length * ramp(frame, 104, 124)))}
          <span style={{ color: brand.green, opacity: Math.floor(frame / 8) % 2 ? 1 : 0.2 }}>_</span>
          <div style={{ height: 2, marginTop: 10, background: brandGradient, width: `${ramp(frame, 118, 140, 0, 1, ease.inOutExpo) * 100}%` }} />
        </div>
      </div>
    </AbsoluteFill>
  );
};
