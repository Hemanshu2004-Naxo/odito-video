import React from "react";
import { Img, staticFile, useCurrentFrame } from "remotion";
import { QUAD } from "../theme";
import { ease, ramp } from "../lib/motion";

// The real logo file is public/brand/odito-logo-on-dark.png (1200x424).
// The mark is rebuilt in SVG from the file's measured geometry so its four quadrants can
// animate; once assembled it cross-fades to the real PNG so the final lock-up is exact.
const PNG_W = 1200;
const PNG_H = 424;
const MARK = { cx: 1041, cy: 265, R: 134, gap: 40, hole: 116, holeR: 20 };
const LETTERS: Array<[number, number]> = [
  [0, 308],
  [308, 612],
  [612, 720],
  [720, 893],
];
const MARK_SEG: [number, number] = [893, 1200];

export const MarkSVG: React.FC<{ size: number; at: number; spread?: number; spin?: number; style?: React.CSSProperties }> = ({
  size,
  at,
  spread = 1,
  spin = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { R, gap, hole, holeR } = MARK;
  const c = R + 2;
  const vb = c * 2;
  const id = `mk-${at}-${size}`;
  // quadrant order: TL, TR, BR, BL — direction vectors for the fly-in
  const dirs: Array<[number, number]> = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${vb} ${vb}`} style={{ overflow: "visible", ...style }}>
      <defs>
        <mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={vb} height={vb}>
          <circle cx={c} cy={c} r={R} fill="white" />
          <rect x={c - gap / 2} y={0} width={gap} height={vb} fill="black" />
          <rect x={0} y={c - gap / 2} width={vb} height={gap} fill="black" />
          <rect x={c - hole / 2} y={c - hole / 2} width={hole} height={hole} rx={holeR} fill="black" />
        </mask>
      </defs>
      {dirs.map(([dx, dy], i) => {
        const st = at + i * 3;
        const t = ramp(frame, st, st + 22, 0, 1, ease.back);
        const o = ramp(frame, st, st + 6);
        const dist = (1 - t) * 260 * spread;
        const rot = (1 - t) * -90 * spread + spin;
        const qx = dx < 0 ? 0 : c;
        const qy = dy < 0 ? 0 : c;
        return (
          <g key={i} opacity={o} transform={`rotate(${rot} ${c} ${c}) translate(${dx * dist} ${dy * dist})`}>
            <rect x={qx} y={qy} width={c} height={c} fill={QUAD[i]} mask={`url(#${id})`} />
          </g>
        );
      })}
    </svg>
  );
};

/** Full lock-up: letters rise out of masks one by one, the mark assembles in place. */
export const OditoLogo: React.FC<{ width: number; at: number; markAt?: number; lettersAt?: number }> = ({
  width,
  at,
  markAt = at,
  lettersAt = at + 16,
}) => {
  const frame = useCurrentFrame();
  const k = width / PNG_W;
  const h = PNG_H * k;
  const markSize = (MARK.R + 2) * 2 * k;
  const swap = ramp(frame, markAt + 30, markAt + 38);
  return (
    <div style={{ position: "relative", width, height: h }}>
      {LETTERS.map(([x0, x1], i) => {
        const st = lettersAt + i * 3;
        const t = ramp(frame, st, st + 16, 0, 1, ease.outExpo);
        return (
          <div key={i} style={{ position: "absolute", left: x0 * k, top: 0, width: (x1 - x0) * k, height: h, overflow: "hidden" }}>
            <Img
              src={staticFile("brand/odito-logo-on-dark.png")}
              style={{ position: "absolute", left: -x0 * k, top: 0, width, height: h, transform: `translateY(${(1 - t) * 105}%)` }}
            />
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: MARK_SEG[0] * k,
          top: 0,
          width: (MARK_SEG[1] - MARK_SEG[0]) * k,
          height: h,
          overflow: "hidden",
          opacity: swap,
        }}
      >
        <Img src={staticFile("brand/odito-logo-on-dark.png")} style={{ position: "absolute", left: -MARK_SEG[0] * k, top: 0, width, height: h }} />
      </div>
      <div
        style={{
          position: "absolute",
          left: (MARK.cx - MARK.R - 2) * k,
          top: (MARK.cy - MARK.R - 2) * k,
          opacity: 1 - swap,
        }}
      >
        <MarkSVG size={markSize} at={markAt} />
      </div>
    </div>
  );
};

export const LOGO_GEOMETRY = { PNG_W, PNG_H, MARK };
