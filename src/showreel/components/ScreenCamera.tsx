import React from "react";
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import type { Box } from "../data";
import { brand, MONO } from "../theme";
import { ease, lerp, ramp } from "../lib/motion";

// A real product screenshot (1920x1080 CSS px, captured at 2x) filmed by a virtual camera.
// The camera looks at a focus point (cx, cy) at zoom s, with optional 3D tilt and offset.
// Moving fast between keys adds directional motion blur from the per-frame velocity.

export type CamKey = {
  f: number;
  cx?: number;
  cy?: number;
  s?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  ox?: number; // screen-space offset of the whole shot (px)
  oy?: number;
  o?: number; // opacity
};

type CamState = Required<Omit<CamKey, "f">>;

const DEFAULT: CamState = { cx: 960, cy: 540, s: 1, rx: 0, ry: 0, rz: 0, ox: 0, oy: 0, o: 1 };

export const focusOn = (b: Box, s: number) => ({ cx: b.x + b.w / 2, cy: b.y + b.h / 2, s });

const sample = (keys: CamKey[], frame: number, easing: (t: number) => number): CamState => {
  const filled: Array<CamState & { f: number }> = [];
  let prev: CamState = DEFAULT;
  for (const k of keys) {
    prev = { ...prev, ...k };
    filled.push({ ...prev, f: k.f });
  }
  if (frame <= filled[0].f) return filled[0];
  const last = filled[filled.length - 1];
  if (frame >= last.f) return last;
  let i = 0;
  while (frame > filled[i + 1].f) i++;
  const a = filled[i];
  const b = filled[i + 1];
  // Long segments are drifts/holds: a steep expo curve would lurch mid-hold, so they get a
  // gentle sine curve. Short segments (moves, whips) keep the scene's punchier easing.
  const segEase = b.f - a.f > 18 ? ease.drift : easing;
  const t = segEase((frame - a.f) / (b.f - a.f));
  const out = { ...DEFAULT };
  (Object.keys(DEFAULT) as Array<keyof CamState>).forEach((k) => {
    out[k] = lerp(a[k], b[k], t);
  });
  // zoom feels linear when interpolated in log space
  out.s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), t));
  return out;
};

export type Highlight = {
  box: Box;
  from: number;
  to?: number;
  color?: string;
  label?: string;
  dim?: number; // 0..1 darkening outside the box
  pad?: number;
};

export const ScreenCamera: React.FC<{
  src: string;
  keys: CamKey[];
  highlights?: Highlight[];
  easing?: (t: number) => number;
  blur?: boolean;
  id: string;
  frameOverride?: number;
}> = ({ src, keys, highlights = [], easing = ease.inOutExpo, blur = true, id, frameOverride }) => {
  const current = useCurrentFrame();
  const frame = frameOverride ?? current;
  const c = sample(keys, frame, easing);
  const p = sample(keys, frame - 1, easing);

  // screen-space velocity of the frame centre → directional blur
  const toScreen = (st: CamState) => ({ x: st.ox - st.cx * st.s, y: st.oy - st.cy * st.s });
  const a = toScreen(c);
  const b = toScreen(p);
  // A 1-frame key step is an intentional hard cut: no smear on the cut frame.
  const isCut = keys.some((k, i) => i > 0 && k.f - keys[i - 1].f <= 1 && frame === k.f);
  const zoomV = Math.abs(Math.log(c.s) - Math.log(p.s)) * 90;
  const bx = blur && !isCut ? Math.min(Math.abs(a.x - b.x) * 0.1 + zoomV, 14) : 0;
  const by = blur && !isCut ? Math.min(Math.abs(a.y - b.y) * 0.1 + zoomV, 14) : 0;
  const filterId = `mb-${id}`;
  const hasBlur = bx > 0.6 || by > 0.6;

  const radius = 14;

  return (
    <AbsoluteFill style={{ perspective: 2400, perspectiveOrigin: "50% 50%", opacity: c.o }}>
      {hasBlur ? (
        <svg width={0} height={0} style={{ position: "absolute" }}>
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation={`${bx.toFixed(2)} ${by.toFixed(2)}`} />
          </filter>
        </svg>
      ) : null}
      <AbsoluteFill
        style={{
          transform: `translate(${c.ox}px, ${c.oy}px) rotateX(${c.rx}deg) rotateY(${c.ry}deg) rotateZ(${c.rz}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: 1920,
            height: 1080,
            transformOrigin: "0 0",
            transform: `translate(${960 - c.cx * c.s}px, ${540 - c.cy * c.s}px) scale(${c.s})`,
            filter: hasBlur ? `url(#${filterId})` : undefined,
          }}
        >
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: radius,
              overflow: "hidden",
              boxShadow: `0 0 0 ${1.2 / c.s}px rgba(255,255,255,0.14), 0 ${40 / c.s}px ${120 / c.s}px rgba(0,0,0,0.75)`,
              background: "#000",
            }}
          >
            <Img src={staticFile(src)} style={{ width: 1920, height: 1080, display: "block" }} />
          </div>
          {highlights.map((h, i) => (
            <HighlightRing key={i} h={h} frame={frame} scale={c.s} />
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const HighlightRing: React.FC<{ h: Highlight; frame: number; scale: number }> = ({ h, frame, scale }) => {
  const end = h.to ?? 99999;
  const inT = ramp(frame, h.from, h.from + 14, 0, 1, ease.outExpo);
  const outT = ramp(frame, end - 8, end, 1, 0, ease.in);
  const t = Math.min(inT, outT);
  if (t <= 0.001) return null;
  const pad = h.pad ?? 8;
  const x = h.box.x - pad;
  const y = h.box.y - pad;
  const w = h.box.w + pad * 2;
  const hh = h.box.h + pad * 2;
  const color = h.color ?? brand.cyan;
  const sw = 2.4 / scale;
  const perim = 2 * (w + hh);
  const draw = ramp(frame, h.from, h.from + 18, 0, 1, ease.inOut);
  const corner = Math.min(26, w / 4, hh / 4);
  const r = 12;
  const maskId = `hl-${h.from}-${Math.round(x)}-${Math.round(y)}`;
  return (
    <svg
      width={1920}
      height={1080}
      viewBox="0 0 1920 1080"
      style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}
    >
      {h.dim ? (
        <>
          <mask id={maskId}>
            <rect x={0} y={0} width={1920} height={1080} fill="white" />
            <rect x={x} y={y} width={w} height={hh} rx={r} fill="black" />
          </mask>
          <rect
            x={0}
            y={0}
            width={1920}
            height={1080}
            fill="#000"
            opacity={h.dim * t}
            mask={`url(#${maskId})`}
          />
        </>
      ) : null}
      <rect
        x={x}
        y={y}
        width={w}
        height={hh}
        rx={r}
        fill="none"
        stroke={color}
        strokeWidth={sw}
        strokeDasharray={`${perim * draw} ${perim}`}
        opacity={t}
      />
      {/* corner brackets: a precise "focus" reticle */}
      {[
        [x, y, 1, 1],
        [x + w, y, -1, 1],
        [x + w, y + hh, -1, -1],
        [x, y + hh, 1, -1],
      ].map(([px, py, dx, dy], i) => {
        const g = (6 + 10 * (1 - inT)) / scale;
        const ox = px - dx * g;
        const oy = py - dy * g;
        return (
          <path
            key={i}
            d={`M ${ox} ${oy + dy * corner} L ${ox} ${oy} L ${ox + dx * corner} ${oy}`}
            fill="none"
            stroke="#fff"
            strokeWidth={sw * 1.3}
            opacity={t}
            strokeLinecap="round"
          />
        );
      })}
      {h.label ? (
        <g opacity={t} transform={`translate(${x}, ${y - 14 / scale}) scale(${1 / scale})`}>
          <rect x={0} y={-34} width={h.label.length * 11.2 + 28} height={30} rx={6} fill={color} />
          <text x={14} y={-13} fill="#05060A" fontFamily={MONO} fontSize={16} fontWeight={500} letterSpacing={0.6}>
            {h.label.slice(0, Math.ceil(h.label.length * ramp(frame, h.from + 4, h.from + 20, 0, 1, ease.out)))}
          </text>
        </g>
      ) : null}
    </svg>
  );
};
