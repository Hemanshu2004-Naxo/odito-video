/**
 * ReportPromo: the fast, poster-style report video (behind `--style promo`; the dashboard style stays the default).
 * Layers: animated background (parallax) → scenes (each in a transition shell with a slow camera push) → captions.
 * Audio: voice per scene, ducked music bed, sound effects from the shared beat table.
 */
import React from "react";
import { AbsoluteFill, Audio, type CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame } from "remotion";
import { LEAD, T, type SfxEvent, type TransitionKind } from "./beats";
import { Background } from "./fx";
import { easeIn, easeInOut, easeOut, prog } from "./motion";
import type { PromoScene } from "./plan";
import { SceneBody } from "./scenes";
import { Captions, type CapWord } from "./text";
import { FONT, INK } from "./theme";

export interface PromoSceneSpec {
  scene: PromoScene;
  start: number; // absolute frame (always on a beat)
  dur: number; // frames (whole beats)
  entry: TransitionKind;
  voice?: string; // public path
  voiceEnd: number; // scene-relative frame where speech ends (0 = no voice)
  words: CapWord[]; // scene-relative word starts
}
export interface PromoProps {
  scenes: PromoSceneSpec[];
  total: number;
  music?: string;
  sfx: SfxEvent[]; // absolute frames
  voiced: boolean;
  watermark: boolean;
  [key: string]: unknown;
}

export const calculatePromoMetadata: CalculateMetadataFunction<PromoProps> = ({ props }) => ({ durationInFrames: Math.max(1, props.total), fps: 30, width: 1920, height: 1080 });

const W = 1920;

/** Entry/exit transition + slow camera push for one scene. Exit uses the NEXT scene's entry kind. */
const Shell: React.FC<{ dur: number; entry: TransitionKind; exit: TransitionKind | null; children: React.ReactNode }> = ({ dur, entry, exit, children }) => {
  const f = useCurrentFrame();
  if (exit === "cut" && f >= dur) return null;
  const e = entry === "none" || entry === "cut" ? 1 : prog(f, 0, T, easeOut);
  const x = exit && exit !== "cut" ? prog(f, dur, T, easeIn) : 0;
  const push = 1 + 0.035 * prog(f, 0, dur + T, easeInOut); // slow push-in during the hold
  const style: React.CSSProperties = { transformOrigin: "50% 45%" };
  const tf: string[] = [];
  const filters: string[] = [];
  let opacity = 1;
  // entry
  if (entry === "zoom") { tf.push(`scale(${0.72 + 0.28 * e})`); opacity *= e; if (e < 1) filters.push(`blur(${(1 - e) * 10}px)`); }
  if (entry === "whip") {
    const tx = (fr: number) => (1 - prog(fr, 0, T, easeOut)) * W * 0.7;
    tf.push(`translateX(${tx(f)}px)`);
    const v = Math.abs(tx(f) - tx(f - 1));
    if (v > 2) filters.push(`blur(${Math.min(28, v * 0.12)}px)`);
  }
  if (entry === "mask" && e < 1) style.clipPath = `circle(${e * 85}% at 50% 45%)`;
  if (entry === "wipe" && e < 1) { const X = -25 + e * 150; style.clipPath = `polygon(0 0, ${X}% 0, ${X - 25}% 100%, 0 100%)`; }
  if (entry === "flip") { tf.push(`perspective(2200px) rotateY(${(1 - e) * -90}deg)`); style.backfaceVisibility = "hidden"; }
  // exit
  if (exit === "zoom" && x > 0) { tf.push(`scale(${1 + 0.6 * x})`); opacity *= 1 - x; filters.push(`blur(${x * 14}px)`); }
  if (exit === "whip" && x > 0) {
    const tx = (fr: number) => -prog(fr, dur, T, easeIn) * W * 0.7;
    tf.push(`translateX(${tx(f)}px)`);
    filters.push(`blur(${Math.min(28, Math.abs(tx(f) - tx(f - 1)) * 0.12)}px)`);
  }
  if (exit === "flip" && x > 0) { tf.push(`perspective(2200px) rotateY(${x * 90}deg)`); style.backfaceVisibility = "hidden"; }
  tf.push(`scale(${push})`);
  return (
    <AbsoluteFill style={{ ...style, transform: tf.join(" "), opacity, filter: filters.length ? filters.join(" ") : undefined }}>
      {children}
      {entry === "wipe" && e < 1 ? <WipeBand e={e} /> : null}
    </AbsoluteFill>
  );
};

/** The coloured band riding the wipe edge (shape wipe). */
const WipeBand: React.FC<{ e: number }> = ({ e }) => {
  const X = -25 + e * 150;
  return <div style={{ position: "absolute", top: -100, bottom: -100, left: `${X - 16}%`, width: "9%", background: `linear-gradient(90deg, transparent, ${INK.blue}, transparent)`, transform: "skewX(-14deg)", opacity: 0.85 }} />;
};

export const PromoVideo: React.FC<PromoProps> = ({ scenes, music, sfx, watermark }) => {
  const voiceSpans = scenes.filter((s) => s.voice).map((s) => [s.start + LEAD, s.start + s.voiceEnd] as const);
  const musicVol = (fr: number) => {
    // duck under the voice with short ramps; fade in at the top, out at the end
    const d = voiceSpans.reduce((m, [a, b]) => Math.max(m, Math.min(prog(fr, a - 8, 8, easeInOut), 1 - prog(fr, b, 10, easeInOut))), 0);
    const total = scenes.length ? scenes[scenes.length - 1].start + scenes[scenes.length - 1].dur : 1;
    const fade = Math.min(prog(fr, 0, 6, easeOut), 1 - prog(fr, total - 45, 45, easeIn));
    return (0.26 - 0.18 * d) * fade;
  };
  return (
    <AbsoluteFill style={{ background: INK.navy, fontFamily: FONT }}>
      <Background cuts={scenes.slice(1).map((s) => s.start)} />
      {scenes.map((s, i) => {
        const next = scenes[i + 1];
        const overlap = next && next.entry !== "cut" ? T : 0;
        return (
          <Sequence key={s.scene.id} from={s.start} durationInFrames={s.dur + overlap} name={s.scene.id}>
            <Shell dur={s.dur} entry={s.entry} exit={next ? next.entry : null}><SceneBody s={s.scene} dur={s.dur} /></Shell>
            {s.words.length ? <Captions words={s.words} endAt={s.voiceEnd} bottom={46} width={1500} size={46} /> : null}
          </Sequence>
        );
      })}
      {scenes.map((s) => (s.voice ? <Sequence key={`v${s.scene.id}`} from={s.start + LEAD} name={`voice ${s.scene.id}`}><Audio src={staticFile(s.voice)} /></Sequence> : null))}
      {sfx.map((e, i) => (
        <Sequence key={`s${i}`} from={Math.max(0, e.at)} durationInFrames={60} name={`sfx ${e.sfx}`}><Audio src={staticFile(`report/sfx/${e.sfx}.wav`)} volume={() => e.vol} /></Sequence>
      ))}
      {music ? <Audio src={staticFile(music)} volume={musicVol} /> : null}
      {watermark ? <div style={{ position: "absolute", right: 40, top: 30, fontFamily: FONT, fontWeight: 800, fontSize: 34, color: INK.bad, opacity: 0.85 }}>TEST DATA</div> : null}
    </AbsoluteFill>
  );
};
