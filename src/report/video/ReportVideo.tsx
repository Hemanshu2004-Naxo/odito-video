/**
 * ReportVideo: the per-project report video. Everything is driven by props (written by the report CLI) and the
 * frame number. Transitions: camera push into each scene, number morphs, and the sidebar highlight. No whooshes.
 */
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import type { ChapterId } from "../story/engine";
import { AreaGrid } from "../scenes/AreaGrid";
import { CompetitorBars } from "../scenes/CompetitorBars";
import { ConnectCards, EndCard } from "../scenes/ConnectCards";
import { FixList } from "../scenes/FixList";
import { HookSplit } from "../scenes/HookSplit";
import { TopicCards } from "../scenes/TopicCards";
import { TrendLine } from "../scenes/TrendLine";
import { layoutFor, LayoutCtx, type Layout, type SceneProps } from "./layout";
import { C, MANROPE, SAFE, SIDEBAR_W, SUB_H } from "./theme";
import { FPS, SIZE, timeline, type Placed, type ReportProps } from "./timeline";
import { clamp } from "./ui";

export const calculateReportMetadata: CalculateMetadataFunction<ReportProps> = ({ props }) => {
  const { total } = timeline(props);
  return { durationInFrames: total, fps: FPS, ...SIZE[props.format] };
};

const TITLE: Record<ChapterId, string> = {
  hook: "Overview", bigPicture: "Big picture", trend: "Trend", working: "What's working", hurting: "What's holding you back",
  gap: "Competitor", quickWins: "Quick wins", unlock: "Next steps",
};
const titleOf = (s: Placed) => (s.scene === "GoodToGreatCards" ? "Good to great" : TITLE[s.id]);
/** Sidebar names: short enough to fit the 300 px sidebar at 25 px. */
const NAV: Record<ChapterId, string> = { hook: "Overview", bigPicture: "Big picture", trend: "Trend", working: "Working", hurting: "Holding you back", gap: "Competitor", quickWins: "Quick wins", unlock: "Next steps" };
const navOf = (s: Placed) => (s.scene === "GoodToGreatCards" ? "Good to great" : NAV[s.id]);

const PUSH = 18; // frames of camera push into a scene
const OUT = 8; // frames of fade at the end of a scene

export const ReportVideo: React.FC<ReportProps> = (props) => {
  const { width, height } = useVideoConfig();
  const L = layoutFor(width, height);
  const { placed, endFrom, total } = timeline(props);
  return (
    <LayoutCtx.Provider value={L}>
      <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 70% 10%, #13287A 0%, ${C.navy} 45%, ${C.navyDeep} 100%)`, fontFamily: MANROPE }}>
        {placed.map((s) => (
          <Sequence key={s.id} from={s.from} durationInFrames={s.durationInFrames} name={`${s.id} · ${s.scene}`}>
            <SceneShell spec={s} L={L}>{renderScene({ spec: s, data: props.data, topics: props.topics, L })}</SceneShell>
            {s.audio ? <Sequence from={s.voiceFrom - s.from}><Audio src={staticFile(s.audio)} /></Sequence> : null}
          </Sequence>
        ))}
        <Sequence from={endFrom} name="end card"><EndCard L={L} domain={props.data.meta.domain} /></Sequence>
        {L.vertical ? <TopProgress placed={placed} /> : <Sidebar placed={placed} endFrom={endFrom} L={L} />}
        <Logo L={L} />
        <Subtitles placed={placed} L={L} />
        {props.music ? <Audio src={staticFile(props.music)} volume={(f) => musicVolume(f, placed, total)} /> : null}
        {props.watermark ? <Watermark /> : null}
      </AbsoluteFill>
    </LayoutCtx.Provider>
  );
};

function renderScene(p: SceneProps): React.ReactNode {
  switch (p.spec.scene) {
    case "HookSplit": return <HookSplit {...p} />;
    case "AreaGrid": return <AreaGrid {...p} />;
    case "TrendLine": return <TrendLine {...p} />;
    case "WinCards": return <TopicCards {...p} variant="win" />;
    case "ProblemCards": return <TopicCards {...p} variant="problem" />;
    case "GoodToGreatCards": return <TopicCards {...p} variant="goodToGreat" />;
    case "CompetitorBars": return <CompetitorBars {...p} />;
    case "FixList": return <FixList {...p} />;
    case "ConnectCards": return <ConnectCards {...p} />;
    default: return null;
  }
}

/** Camera push in, slow drift, short fade out. Chapter title above the content. */
const SceneShell: React.FC<{ spec: Placed; L: Layout; children: React.ReactNode }> = ({ spec, L, children }) => {
  const f = useCurrentFrame();
  const inP = interpolate(f, [0, PUSH], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const outP = interpolate(f, [spec.durationInFrames - OUT, spec.durationInFrames], [1, 0], clamp);
  const drift = interpolate(f, [0, spec.durationInFrames], [0, 0.012], clamp);
  const scale = 1.06 - 0.06 * inP + drift;
  const ox = L.x + L.cw / 2, oy = L.y + L.ch / 2;
  return (
    <AbsoluteFill style={{ opacity: inP * outP, transform: `scale(${scale})`, transformOrigin: `${ox}px ${oy}px` }}>
      {spec.id === "hook" ? null : (
        <div style={{ position: "absolute", left: L.x, top: L.vertical ? 150 : SAFE.y + 8, color: C.white, fontWeight: 800, fontSize: L.vertical ? 52 : 50, letterSpacing: -0.5 }}>{titleOf(spec)}</div>
      )}
      {children}
    </AbsoluteFill>
  );
};

const Sidebar: React.FC<{ placed: Placed[]; endFrom: number; L: Layout }> = ({ placed, endFrom, L }) => {
  const f = useCurrentFrame();
  const rowH = 70, top = 230;
  // Highlight slides to the current chapter over 14 frames.
  let y = 0;
  placed.forEach((s, i) => { if (f >= s.from) y = i === 0 ? 0 : interpolate(f, [s.from, s.from + 14], [(i - 1) * rowH, i * rowH], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) }); });
  const endFade = interpolate(f, [endFrom, endFrom + 12], [1, 0], clamp);
  const cur = placed.findIndex((s) => f >= s.from && f < s.from + s.durationInFrames);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: SIDEBAR_W, height: L.h, background: "rgba(4,10,34,0.55)", borderRight: `1px solid ${C.navyLine}`, opacity: endFade }}>
      <div style={{ position: "absolute", left: 22, right: 22, top: top + y, height: rowH - 10, borderRadius: 14, background: "rgba(255,255,255,0.10)", borderLeft: `6px solid ${C.info}` }} />
      {placed.map((s, i) => (
        <div key={s.id} style={{ position: "absolute", left: 50, top: top + i * rowH, height: rowH - 10, display: "flex", alignItems: "center", fontSize: 25, fontWeight: i === cur ? 800 : 600, color: i === cur ? C.white : "rgba(255,255,255,0.5)", whiteSpace: "nowrap" }}>
          {navOf(s)}
        </div>
      ))}
    </div>
  );
};

const TopProgress: React.FC<{ placed: Placed[] }> = ({ placed }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", top: 70, left: 60, right: 60, display: "flex", gap: 10 }}>
      {placed.map((s) => {
        const p = interpolate(f, [s.from, s.from + s.durationInFrames], [0, 1], clamp);
        return <div key={s.id} style={{ flex: 1, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.18)", overflow: "hidden" }}><div style={{ width: `${p * 100}%`, height: 8, background: C.white }} /></div>;
      })}
    </div>
  );
};

const Logo: React.FC<{ L: Layout }> = ({ L }) => (
  L.vertical ? null : <Img src={staticFile("brand/odito-logo-on-dark.png")} style={{ position: "absolute", left: 50, top: SAFE.y + 6, width: 170 }} />
);

/** Burned-in subtitles: the caption text with the app's exact numbers, cue by cue. */
const Subtitles: React.FC<{ placed: Placed[]; L: Layout }> = ({ placed, L }) => {
  const f = useCurrentFrame();
  const s = placed.find((p) => f >= p.from && f < p.from + p.durationInFrames);
  if (!s) return null;
  const t = (f - s.voiceFrom) / FPS;
  const cue = s.cues.find((c, i) => t >= c.start && t < (s.cues[i + 1]?.start ?? c.end + 0.6));
  if (!cue) return null;
  const startF = s.voiceFrom + cue.start * FPS;
  const o = interpolate(f, [startF, startF + 4], [0, 1], clamp);
  const left = L.vertical ? 50 : L.x, w = L.vertical ? L.w - 100 : L.cw;
  return (
    <div style={{ position: "absolute", left, width: w, top: L.h - SAFE.y - SUB_H + 10, height: SUB_H - 10, display: "flex", alignItems: "center", justifyContent: "center", opacity: o }}>
      <div style={{ background: "rgba(3,8,28,0.78)", color: C.white, fontSize: L.vertical ? 40 : 36, fontWeight: 700, lineHeight: 1.3, padding: "12px 26px", borderRadius: 14, textAlign: "center", maxWidth: w, fontVariantNumeric: "tabular-nums" }}>
        {cue.text}
      </div>
    </div>
  );
};

const Watermark: React.FC = () => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
    <div style={{ transform: "rotate(-24deg)", color: "rgba(225,29,72,0.30)", fontSize: 230, fontWeight: 800, letterSpacing: 12, border: "12px solid rgba(225,29,72,0.30)", padding: "10px 50px", borderRadius: 30 }}>TEST DATA</div>
  </AbsoluteFill>
);

/** Music bed: 0.24 alone, ducked to 0.07 under the voice (6-frame ramps), fades in and out. */
function musicVolume(f: number, placed: Placed[], total: number): number {
  let duck = 0;
  for (const s of placed) {
    if (!s.audio) continue;
    const d = Math.min(interpolate(f, [s.voiceFrom - 8, s.voiceFrom], [0, 1], clamp), interpolate(f, [s.voiceTo, s.voiceTo + 10], [1, 0], clamp));
    duck = Math.max(duck, d);
  }
  const fade = Math.min(interpolate(f, [0, 30], [0, 1], clamp), interpolate(f, [total - 60, total - 2], [1, 0], clamp));
  return (0.24 - 0.17 * duck) * fade;
}
