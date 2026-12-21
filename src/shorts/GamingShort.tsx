import React from "react";
import {
  AbsoluteFill,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { loadFont as loadAnton } from "@remotion/google-fonts/Anton";
import type { ShortClip, Word } from "./types";
import { FPS, H, W, keyed, outFramesFor, placeSegments, sourceTimeAt } from "./timeline";

const { fontFamily: ANTON } = loadAnton();

const YELLOW = "#FFD60A";
const PANEL_Y = 610;

type Props = { clip: ShortClip };

// ---------- caption pages ----------
type Page = { words: (Word & { o: number; oe: number })[]; start: number; end: number; segEnd: number };
const buildPages = (clip: ShortClip, segs: ReturnType<typeof placeSegments>): Page[] => {
  const placed: (Word & { o: number; oe: number; segEnd: number })[] = [];
  for (const w of clip.words) {
    const starts = outFramesFor(segs, w.s, true);
    for (const o of starts) {
      const seg = sourceTimeAt(segs, Math.floor(o)).seg;
      const segEnd = seg.outStart + seg.outFrames;
      const oe = o + ((Math.min(w.e, seg.to) - w.s) / seg.speed) * FPS;
      placed.push({ ...w, o, oe: Math.min(segEnd, Math.max(oe, o + 6)), segEnd });
    }
  }
  placed.sort((a, b) => a.o - b.o);
  const pages: Page[] = [];
  let cur: Page | null = null;
  for (const w of placed) {
    const gap = cur ? w.o - cur.end : Infinity;
    const chars = cur ? cur.words.reduce((n, x) => n + x.w.trim().length, 0) : 0;
    // a page never spans a cut: words from the next segment start a fresh page
    if (!cur || cur.segEnd !== w.segEnd || cur.words.length >= 3 || gap > 12 || chars + w.w.length > 16) {
      cur = { words: [], start: w.o, end: w.oe, segEnd: w.segEnd };
      pages.push(cur);
    }
    cur.words.push(w);
    cur.end = w.oe;
  }
  // keep a page on screen until the next one starts (max +18 frames, never past its own cut)
  pages.forEach((p, i) => {
    const next = pages[i + 1];
    p.end = Math.min(p.segEnd, next ? Math.min(next.start, p.end + 18) : p.end + 18);
  });
  return pages;
};

const Captions: React.FC<{ pages: Page[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const page = pages.find((p) => frame >= p.start && frame < p.end);
  if (!page) return null;
  const pop = spring({ frame: frame - page.start, fps: FPS, config: { damping: 12, stiffness: 220 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: 1430,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "0 22px",
        transform: `scale(${0.7 + 0.3 * pop})`,
      }}
    >
      {page.words.map((w, i) => {
        const active = frame >= w.o && frame < w.oe;
        const said = frame >= w.o;
        return (
          <span
            key={i}
            style={{
              fontFamily: ANTON,
              fontSize: 104,
              lineHeight: 1.05,
              textTransform: "uppercase",
              color: w.hl ? YELLOW : "#fff",
              opacity: said ? 1 : 0.55,
              WebkitTextStroke: "10px #000",
              paintOrder: "stroke fill",
              textShadow: "0 8px 0 rgba(0,0,0,0.55)",
              transform: `scale(${active ? 1.12 : 1}) rotate(${active ? -2 : 0}deg)`,
              display: "inline-block",
            }}
          >
            {w.w.trim()}
          </span>
        );
      })}
    </div>
  );
};

// ---------- list item label ("#3  TAKE A SHOWER") ----------
const ItemLabel: React.FC<{ segs: ReturnType<typeof placeSegments>; frame: number }> = ({ segs, frame }) => {
  let n = 0;
  let cur: { label: string; n: number; start: number } | null = null;
  for (const s of segs) {
    if (s.label) n++;
    if (s.outStart > frame) break;
    if (s.label) cur = { label: s.label, n, start: s.outStart };
  }
  if (!cur) return null;
  const pop = spring({ frame: frame - cur.start, fps: FPS, config: { damping: 11, stiffness: 200 } });
  return (
    <div
      style={{
        position: "absolute",
        top: PANEL_Y + 40,
        left: 0,
        right: 0,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        gap: 18,
        transform: `translateX(${(1 - pop) * -700}px) rotate(-2deg)`,
      }}
    >
      <div
        style={{
          fontFamily: ANTON,
          fontSize: 92,
          lineHeight: 1,
          color: "#000",
          background: YELLOW,
          padding: "10px 26px 14px",
          borderRadius: 18,
          border: "6px solid #000",
        }}
      >
        #{cur.n}
      </div>
      <div
        style={{
          fontFamily: ANTON,
          fontSize: 92,
          lineHeight: 1,
          color: "#fff",
          textTransform: "uppercase",
          WebkitTextStroke: "10px #000",
          paintOrder: "stroke fill",
          textShadow: "0 8px 0 rgba(0,0,0,0.55)",
        }}
      >
        {cur.label}
      </div>
    </div>
  );
};

// ---------- cropped video helper ----------
const Cropped: React.FC<{
  clip: ShortClip;
  rect: { x: number; y: number; w: number; h: number };
  boxW: number;
  boxH: number;
  from: number;
  speed: number;
  muted: boolean;
  durFrames?: number; // when set, audio fades in/out over 3 frames so hard cuts don't click
  style?: React.CSSProperties;
}> = ({ clip, rect, boxW, boxH, from, speed, muted, durFrames, style }) => {
  const k = Math.max(boxW / rect.w, boxH / rect.h);
  const volume = muted
    ? 0
    : durFrames
      ? (f: number) => Math.max(0, Math.min(1, (f + 1) / 3, (durFrames - f) / 3))
      : 1;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}>
      <OffthreadVideo
        src={staticFile(`shorts/${clip.id}.mp4`)}
        startFrom={Math.round(from * FPS)}
        playbackRate={speed}
        muted={muted}
        volume={volume}
        style={{
          position: "absolute",
          width: clip.srcW * k,
          height: clip.srcH * k,
          left: -rect.x * k + (boxW - rect.w * k) / 2,
          top: -rect.y * k + (boxH - rect.h * k) / 2,
          maxWidth: "none",
        }}
      />
    </div>
  );
};

export const GamingShort: React.FC<Props> = ({ clip }) => {
  const frame = useCurrentFrame();
  const segs = React.useMemo(() => placeSegments(clip), [clip]);
  const pages = React.useMemo(() => buildPages(clip, segs), [clip, segs]);
  const { seg, t } = sourceTimeAt(segs, frame);
  const total = segs[segs.length - 1].outStart + segs[segs.length - 1].outFrames;

  const panelH = Math.round((W * clip.crop.h) / clip.crop.w);

  // camera: zoom + focus (source-time keyed so it follows the action through slow-mo)
  const scale = keyed(clip.zooms, t, (k) => k.scale, 1);
  const fx = keyed(clip.zooms, t, (k) => k.x ?? 0.5, 0.5);
  const fy = keyed(clip.zooms, t, (k) => k.y ?? 0.5, 0.5);

  // impact shake, decays over 10 frames
  let sx = 0, sy = 0;
  for (const st of clip.shakes) {
    for (const o of outFramesFor(segs, st)) {
      const d = frame - o;
      if (d >= 0 && d < 10) {
        const a = 22 * (1 - d / 10);
        sx += Math.sin(d * 2.7 + st) * a;
        sy += Math.cos(d * 3.3 + st) * a * 0.7;
      }
    }
  }

  const panX = clip.cropPan ? keyed(clip.cropPan, t, (k) => k.x, clip.crop.x) : clip.crop.x;
  const crop = { ...clip.crop, x: panX };

  const hookIn = spring({ frame, fps: FPS, config: { damping: 14, stiffness: 160 } });
  const endIn = clip.endCard ? interpolate(frame, [total - 40, total - 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#07070a" }}>
      {segs.map((s, i) => (
        <Sequence key={i} from={s.outStart} durationInFrames={s.outFrames} layout="none">
          {/* blurred ambient background */}
          <AbsoluteFill style={{ filter: "blur(38px) brightness(0.42) saturate(1.4)", transform: "scale(1.15)" }}>
            <Cropped clip={clip} rect={{ x: 0, y: 0, w: clip.srcW, h: clip.srcH }} boxW={W} boxH={H} from={s.from} speed={s.speed} muted />
          </AbsoluteFill>

          {/* gameplay panel */}
          <div
            style={{
              position: "absolute",
              left: 0,
              top: PANEL_Y,
              width: W,
              height: panelH,
              overflow: "hidden",
              boxShadow: "0 0 0 6px rgba(255,255,255,0.08), 0 30px 80px rgba(0,0,0,0.7)",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                transformOrigin: `${fx * 100}% ${fy * 100}%`,
                transform: `translate(${sx}px, ${sy}px) scale(${scale})`,
                filter: "contrast(1.08) saturate(1.18)",
              }}
            >
              <Cropped clip={clip} rect={crop} boxW={W} boxH={panelH} from={s.from} speed={s.speed} muted={false} durFrames={s.outFrames} />
            </div>
          </div>

          {/* facecam card */}
          <div
            style={{
              position: "absolute",
              left: (W - 520) / 2,
              top: PANEL_Y - 330 + 40,
              width: 520,
              height: Math.round((520 * clip.facecam.h) / clip.facecam.w),
              borderRadius: 30,
              overflow: "hidden",
              border: `6px solid ${YELLOW}`,
              boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
              transform: `translate(${sx * 0.4}px, ${sy * 0.4}px)`,
            }}
          >
            <Cropped
              clip={clip}
              rect={clip.facecam}
              boxW={520}
              boxH={Math.round((520 * clip.facecam.h) / clip.facecam.w)}
              from={s.from}
              speed={s.speed}
              muted
            />
          </div>

          {s.flashIn ? (
            <AbsoluteFill
              style={{
                backgroundColor: "#fff",
                opacity: interpolate(frame - s.outStart, [0, 5], [0.85, 0], { extrapolateRight: "clamp" }),
              }}
            />
          ) : null}
        </Sequence>
      ))}

      {/* slow-mo tag */}
      {seg.speed < 1 ? (
        <div
          style={{
            position: "absolute",
            right: 40,
            top: PANEL_Y + 30,
            fontFamily: ANTON,
            fontSize: 44,
            color: "#000",
            background: YELLOW,
            padding: "4px 18px",
            borderRadius: 10,
            letterSpacing: 2,
          }}
        >
          SLOW-MO
        </div>
      ) : null}

      {/* hook / title */}
      <div
        style={{
          position: "absolute",
          top: 120,
          left: 50,
          right: 50,
          textAlign: "center",
          fontFamily: ANTON,
          fontSize: 78,
          lineHeight: 1.02,
          color: "#fff",
          textTransform: "uppercase",
          WebkitTextStroke: "8px #000",
          paintOrder: "stroke fill",
          transform: `translateY(${(1 - hookIn) * -60}px) scale(${0.85 + 0.15 * hookIn})`,
          opacity: hookIn,
        }}
      >
        {clip.hookAccent
          ? clip.hook.split(clip.hookAccent).flatMap((part, i, arr) =>
              i < arr.length - 1
                ? [<span key={i}>{part}</span>, <span key={`a${i}`} style={{ color: YELLOW }}>{clip.hookAccent}</span>]
                : [<span key={i}>{part}</span>]
            )
          : clip.hook}
      </div>

      <ItemLabel segs={segs} frame={frame} />

      <Captions pages={pages} />

      {clip.endCard ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: endIn }}>
          <div
            style={{
              marginTop: 300,
              fontFamily: ANTON,
              fontSize: 70,
              color: "#000",
              background: YELLOW,
              padding: "10px 34px",
              borderRadius: 16,
              transform: `scale(${0.8 + 0.2 * endIn}) rotate(-2deg)`,
            }}
          >
            {clip.endCard}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
