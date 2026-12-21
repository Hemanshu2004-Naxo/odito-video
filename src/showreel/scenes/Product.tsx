import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { brand, QUAD } from "../theme";
import { BOX, REAL, SCREENS, type Box } from "../data";
import { ease, ramp } from "../lib/motion";
import { Exit, Word, brandGradient } from "../components/Kinetic";
import { Grid, ScoreRing } from "../components/Geometry";
import { ScreenCamera, focusOn } from "../components/ScreenCamera";
import { SectionTag, StatBlock } from "../components/Hud";

const shift = (b: Box, dx: number): Box => ({ ...b, x: b.x + dx });
const D = REAL.dashboard;

/** 390–630: EVERY PAGE / EVERY ISSUE / ONE PLATFORM → the real Overview Dashboard. */
export const PlatformScene: React.FC = () => {
  const g = BOX.dashboard.seoHealth;
  const gauge = (i: number) => shift(g, i * 399);
  const gaugeLabels: Array<[string, string]> = [
    [`SEO HEALTH · ${D.seoHealth}/100`, QUAD[0]],
    [`AI VISIBILITY · ${D.aiVisibility}/100`, brand.cyan],
    [`PERFORMANCE · ${D.performance}/100`, brand.green],
    [`TECHNICAL HEALTH · ${D.technicalHealth}/100`, "#FB6B4B"],
  ];
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid opacity={0.55} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
        <Exit at={50} dur={12} mode="up">
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <Word text="EVERY PAGE." at={0} mode="slam" size={150} />
            <Word text="EVERY ISSUE." at={15} mode="slam" size={150} />
            <Word text="ONE PLATFORM." at={30} mode="letters" size={150} gradient={brandGradient} />
          </div>
        </Exit>
      </AbsoluteFill>
      <Sequence from={50} layout="none">
        <ScreenCamera
          id="dash"
          src={SCREENS.dashboard}
          keys={[
            { f: 0, s: 0.5, rx: 34, ry: -12, oy: 320, o: 0 },
            { f: 12, o: 1 },
            { f: 32, s: 0.8, rx: 9, ry: -7, oy: 24 },
            { f: 52, ...focusOn(BOX.dashboard.gauges, 1.12), rx: 0, ry: 0, oy: 0 },
            { f: 112, ...focusOn(BOX.dashboard.gauges, 1.16) },
            { f: 128, ...focusOn(BOX.dashboard.summary, 1.75) },
            { f: 160, ...focusOn(BOX.dashboard.summary, 1.85) },
            { f: 182, ...focusOn(BOX.dashboard.summary, 1.9) },
            { f: 190, cx: 3400, s: 1.4, o: 1 },
          ]}
          highlights={[
            ...gaugeLabels.map(([label, color], i) => ({
              box: gauge(i),
              from: 55 + i * 15,
              to: 55 + i * 15 + 22,
              color,
              label,
              pad: 6,
            })),
            { box: BOX.dashboard.summary, from: 134, to: 184, color: brand.cyan, label: `${D.pagesCrawled} PAGES · ${D.totalIssues.toLocaleString("en-US")} ISSUES · ${D.critical} CRITICAL`, dim: 0.55 },
          ]}
        />
      </Sequence>
      <SectionTag index="01" title="Website intelligence" at={52} out={226} />
    </AbsoluteFill>
  );
};

const T = REAL.technical;

/** 630–930: technical → on-page → accessibility → speed, cut on the beat. */
export const AuditScene: React.FC = () => {
  const techFocus = { cx: 920, cy: 300, s: 1.3 };
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid opacity={0.4} />
      {/* A · technical checks */}
      <Sequence from={0} durationInFrames={92} layout="none">
        <ScreenCamera
          id="tech"
          src={SCREENS.technical}
          keys={[
            { f: 0, ...techFocus, cx: -900, s: 1.1 },
            { f: 14, ...techFocus },
            { f: 74, ...techFocus, s: 1.36 },
            { f: 88, ...techFocus, cy: 1900, s: 1.2 },
          ]}
          highlights={[
            { box: BOX.technical.health, from: 16, to: 72, color: brand.cyan, label: `TECHNICAL HEALTH · ${T.health}%` },
            { box: BOX.technical.priority, from: 30, to: 72, color: brand.violet, label: "ARIA · PRIORITY ANALYSIS" },
            { box: BOX.technical.kpis, from: 46, to: 72, color: brand.amber, label: `${T.totalChecks} CHECKS · ${T.critical} CRITICAL · ${T.warnings} WARNINGS · ${T.passed} PASSED` },
          ]}
        />
      </Sequence>

      {/* B · on-page — editorial split */}
      <Sequence from={82} durationInFrames={84} layout="none">
        <SplitShot
          exitAt={66}
          src={SCREENS.onpage}
          side="right"
          value={REAL.onpage.issues}
          label="On-page SEO issues"
          detail={`${REAL.onpage.types} issue types · ${REAL.onpage.pages} pages analyzed`}
          color={brand.violet}
          id="onpage"
        />
      </Sequence>

      {/* C · accessibility — mirrored */}
      <Sequence from={146} durationInFrames={80} layout="none">
        <SplitShot
          exitAt={68}
          src={SCREENS.accessibility}
          side="left"
          value={REAL.accessibility.issues}
          label="Accessibility issues"
          detail="Focus · contrast · labels · tap targets"
          color={brand.green}
          id="a11y"
        />
      </Sequence>

      {/* D · PageSpeed */}
      <Sequence from={222} durationInFrames={78} layout="none">
        <ScreenCamera
          id="speed"
          src={SCREENS.pagespeed}
          keys={[
            { f: 0, s: 0.7, rx: 22, oy: 260, o: 0 },
            { f: 8, o: 1 },
            { f: 16, s: 1, rx: 0, oy: 0 },
            { f: 26, ...focusOn(BOX.pagespeed.core, 1.32) },
            { f: 48, ...focusOn(BOX.pagespeed.core, 1.38) },
            { f: 58, ...focusOn(BOX.pagespeed.score, 1.45) },
            { f: 68, ...focusOn(BOX.pagespeed.score, 1.5), o: 1 },
            { f: 75, ...focusOn(BOX.pagespeed.score, 3.2), o: 0 },
          ]}
          highlights={[
            { box: BOX.pagespeed.lcp, from: 30, to: 54, color: brand.red, label: `LCP ${REAL.pagespeed.lcp} · MOBILE`, dim: 0.5, pad: 4 },
            { box: BOX.pagespeed.score, from: 58, to: 74, color: brand.amber, label: `PERFORMANCE ${REAL.pagespeed.performance} · CORE WEB VITALS` },
          ]}
        />
      </Sequence>
      <SectionTag index="02" title="Technical · on-page · speed" at={6} out={296} />
    </AbsoluteFill>
  );
};

/** Screenshot tilted to one side, a giant real figure on the other. */
const SplitShot: React.FC<{
  src: string;
  side: "left" | "right";
  value: number;
  label: string;
  detail: string;
  color: string;
  id: string;
  exitAt: number;
}> = ({ src, side, value, label, detail, color, id, exitAt }) => {
  const frame = useCurrentFrame();
  const dir = side === "right" ? 1 : -1;
  const out = ramp(frame, exitAt, exitAt + 12, 0, 1, ease.inOutExpo);
  return (
    <AbsoluteFill>
      <ScreenCamera
        id={id}
        src={src}
        keys={[
          { f: 0, s: 0.6, ry: -26 * dir, ox: 1500 * dir, cy: 520 },
          { f: 14, s: 0.64, ry: -20 * dir, ox: 400 * dir, cy: 520 },
          { f: exitAt, s: 0.66, ry: -16 * dir, ox: 380 * dir, cy: 600 },
          { f: exitAt + 12, s: 0.66, ry: -10 * dir, ox: 380 * dir, oy: -1400, cy: 600 },
        ]}
        easing={ease.inOutExpo}
      />
      <div
        style={{
          position: "absolute",
          top: 300,
          ...(side === "right" ? { left: 150 } : { right: 150 }),
          width: 640,
          transform: `translateY(${-out * 220}px)`,
          opacity: 1 - out,
        }}
      >
        <StatBlock value={value} at={8} label={label} detail={detail} color={color} align={side === "right" ? "left" : "right"} />
      </div>
    </AbsoluteFill>
  );
};

const B = REAL.backlinks;

/** 930–1110: Backlink Overview — rank, counts, then the dofollow split as a drawn ring. */
export const OffPageScene: React.FC = () => {
  const frame = useCurrentFrame();
  const panel = ramp(frame, 100, 116, 0, 1, ease.outExpo);
  const follow = BOX.backlinks.follow;
  const s = 1.3;
  return (
    <AbsoluteFill style={{ background: brand.bg }}>
      <Grid opacity={0.4} />
      <div style={{ position: "absolute", left: 150, top: 330 }}>
        <Exit at={34} dur={12} mode="up">
          <div style={{ display: "flex", flexDirection: "column" }}>
            <Word text="WHO LINKS" at={0} mode="slam" size={170} />
            <Word text="TO YOU." at={10} mode="rise" size={170} color={brand.cyan} />
          </div>
        </Exit>
      </div>
      <Sequence from={30} layout="none">
        <ScreenCamera
          id="links"
          src={SCREENS.backlinks}
          keys={[
            { f: 0, s: 0.7, rx: 36, oy: 900, o: 0 },
            { f: 8, o: 1 },
            { f: 22, s: 0.86, rx: 10, oy: 30 },
            { f: 34, cx: 1090, cy: 350, s: 1.15, rx: 0, oy: 0 },
            { f: 66, cx: 1090, cy: 350, s: 1.18 },
            { f: 80, cx: follow.x + follow.w / 2 - 380 / s, cy: follow.y + follow.h / 2, s },
            { f: 136, cx: follow.x + follow.w / 2 - 380 / s, cy: follow.y + follow.h / 2, s: s * 1.04, o: 1 },
            { f: 150, cx: follow.x + follow.w / 2 - 380 / s, cy: follow.y + follow.h / 2 + 600, s: s * 1.1, o: 0 },
          ]}
          highlights={[
            { box: BOX.backlinks.rank, from: 36, to: 66, color: brand.indigo, label: `DOMAIN RANK · ${B.domainRank}/1000` },
            { box: BOX.backlinks.counts, from: 48, to: 70, color: brand.cyan, label: `${B.backlinks} BACKLINKS · ${B.referringDomains} REFERRING DOMAINS` },
            { box: follow, from: 84, to: 146, color: brand.cyan, label: "FOLLOW VS NOFOLLOW" },
          ]}
        />
      </Sequence>
      {/* left motion-graphic panel */}
      <AbsoluteFill
        style={{
          background: `linear-gradient(90deg, rgba(4,4,6,0.97) 0%, rgba(4,4,6,0.94) 38%, rgba(4,4,6,0) 55%)`,
          opacity: panel * ramp(frame, 166, 178, 1, 0),
        }}
      />
      {frame >= 104 ? (
        <div style={{ position: "absolute", left: 170, top: 240, opacity: ramp(frame, 166, 178, 1, 0) }}>
          <ScoreRing
            value={B.dofollowDomainsPct}
            decimals={1}
            suffix="%"
            at={106}
            size={430}
            color={brand.cyan}
            color2={brand.green}
            label="Dofollow referring domains"
            sub={`${B.referringDomains} domains · ${B.backlinks} backlinks`}
          />
        </div>
      ) : null}
      <SectionTag index="03" title="Off-page · backlinks" at={34} out={176} />
    </AbsoluteFill>
  );
};
