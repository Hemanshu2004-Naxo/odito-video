/**
 * HomepageAuditV2: the animated homepage audit video. Layers: animated background -> scenes (each in a transition shell with a slow
 * camera push) -> word captions. Audio: music bed (ducked under voice when there is one), sound-effect cues, optional voice per line.
 */
import React from "react";
import { AbsoluteFill, Audio, type CalculateMetadataFunction, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BLACK, BlackGlassBackground } from "./look";
import { easeIn, easeInOut, easeOut, prog } from "../../report/promo/motion";
import { Captions, type CapWord } from "../../report/promo/text";
import { FONT, INK } from "../../report/promo/theme";
import { SceneBody } from "./scenes";
import { type Entry, FPS, type HomepageVideoProps, type SceneSpec, T } from "./timeline";

export const calculateHomepageV2Metadata: CalculateMetadataFunction<HomepageVideoProps> = ({ props }) => ({ durationInFrames: Math.max(1, props.total), fps: FPS, ...(props.format === "9x16" ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 }) });


/** Entry and exit transition for one scene, plus a slow camera push while it holds. Exit uses the next scene's entry. */
const Shell: React.FC<{ dur: number; entry: Entry; exit: Entry | null; first: boolean; children: React.ReactNode }> = ({ dur, entry, exit, first, children }) => {
  const f = useCurrentFrame();
  const { width: W } = useVideoConfig();
  const e = first ? prog(f, 0, 10, easeOut) : prog(f, 0, T, easeOut);
  const x = exit ? prog(f, dur, T, easeIn) : 0;
  const push = 1 + 0.03 * prog(f, 0, dur + T, easeInOut);
  const style: React.CSSProperties = { transformOrigin: "50% 45%" };
  const tf: string[] = [], filters: string[] = [];
  let opacity = 1;
  if (entry === "fade" || first) opacity *= e;
  if (!first) {
    if (entry === "zoom") { tf.push(`scale(${0.75 + 0.25 * e})`); opacity *= e; if (e < 1) filters.push(`blur(${(1 - e) * 10}px)`); }
    if (entry === "whip") { const tx = (fr: number) => (1 - prog(fr, 0, T, easeOut)) * W * 0.7; tf.push(`translateX(${tx(f)}px)`); const v = Math.abs(tx(f) - tx(f - 1)); if (v > 2) filters.push(`blur(${Math.min(28, v * 0.12)}px)`); }
    if (entry === "mask" && e < 1) style.clipPath = `circle(${e * 85}% at 50% 45%)`;
    if (entry === "wipe" && e < 1) { const X = -25 + e * 150; style.clipPath = `polygon(0 0, ${X}% 0, ${X - 25}% 100%, 0 100%)`; }
  }
  if (exit === "zoom" && x > 0) { tf.push(`scale(${1 + 0.5 * x})`); opacity *= 1 - x; filters.push(`blur(${x * 14}px)`); }
  if (exit === "whip" && x > 0) { const tx = (fr: number) => -prog(fr, dur, T, easeIn) * W * 0.7; tf.push(`translateX(${tx(f)}px)`); filters.push(`blur(${Math.min(28, Math.abs(tx(f) - tx(f - 1)) * 0.12)}px)`); }
  if ((exit === "fade") && x > 0) opacity *= 1 - x;
  tf.push(`scale(${push})`);
  return (
    <AbsoluteFill style={{ ...style, transform: tf.join(" "), opacity, filter: filters.length ? filters.join(" ") : undefined }}>
      {children}
      {entry === "wipe" && !first && e < 1 ? <div style={{ position: "absolute", top: -100, bottom: -100, left: `${-25 + e * 150 - 16}%`, width: "9%", background: `linear-gradient(90deg, transparent, ${INK.blue}, transparent)`, transform: "skewX(-14deg)", opacity: 0.85 }} /> : null}
    </AbsoluteFill>
  );
};

/** Caption words for a scene: each line's words spread over the line's time (or synced later from voice timings). */
function sceneWords(s: SceneSpec): { words: CapWord[]; end: number }[] {
  return s.lines.map((l) => {
    const ws = l.text.split(/\s+/).filter(Boolean);
    const per = (l.end - l.at) / ws.length;
    const synced = l.words && l.words.length === ws.length ? l.words : null;
    return { words: ws.map((w, i) => ({ w, at: synced ? l.at + synced[i] : Math.round(l.at + i * per) })), end: l.end };
  });
}

export const HomepageAuditV2: React.FC<HomepageVideoProps> = ({ scenes, total, music, sfx, domain, watermark, format }) => {
  const v = format === "9x16";
  const voiced = scenes.some((s) => s.lines.some((l) => l.voice));
  const spans = scenes.flatMap((s) => s.lines.filter((l) => l.voice).map((l) => [s.start + l.at, s.start + l.end] as const));
  const musicVol = (fr: number) => {
    const duck = spans.reduce((m, [a, b]) => Math.max(m, Math.min(prog(fr, a - 8, 8, easeInOut), 1 - prog(fr, b, 10, easeInOut))), 0);
    const fade = Math.min(prog(fr, 0, 8, easeOut), 1 - prog(fr, total - 40, 40, easeIn));
    return (voiced ? 0.28 - 0.18 * duck : 0.34) * fade;
  };
  return (
    <AbsoluteFill style={{ background: BLACK.base, fontFamily: FONT }}>
      <BlackGlassBackground cuts={scenes.slice(1).map((s) => s.start)} />
      {scenes.map((s, i) => {
        const next = scenes[i + 1];
        const last = !next;
        return (
          <Sequence key={`${s.beat.kind}${i}`} from={s.start} durationInFrames={last ? total - s.start : s.dur + T} name={s.beat.kind}>
            <Shell dur={s.dur} entry={s.entry} exit={next ? next.entry : null} first={i === 0}><SceneBody s={s} domain={domain} /></Shell>
            {sceneWords(s).map((l, li) => <Captions key={li} words={l.words} endAt={l.end} bottom={v ? 230 : 46} width={v ? 980 : 1640} size={v ? 54 : 52} />)}
          </Sequence>
        );
      })}
      {scenes.flatMap((s, i) => s.lines.map((l, li) => (l.voice ? <Sequence key={`v${i}-${li}`} from={s.start + l.at} name={`voice ${s.beat.kind} ${li}`}><Audio src={staticFile(l.voice)} /></Sequence> : null)))}
      {sfx.map((e, i) => (
        <Sequence key={`s${i}`} from={e.at} durationInFrames={60} name={`sfx ${e.sfx}`}><Audio src={staticFile(`report/sfx/${e.sfx}.wav`)} volume={() => e.vol} /></Sequence>
      ))}
      {music ? <Audio src={staticFile(music)} volume={musicVol} /> : null}
      {watermark ? <div style={{ position: "absolute", right: 40, top: 30, fontWeight: 800, fontSize: 30, color: INK.bad, opacity: 0.85 }}>{watermark}</div> : null}
    </AbsoluteFill>
  );
};
