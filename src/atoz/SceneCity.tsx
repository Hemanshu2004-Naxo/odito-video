/**
 * S4 (7.20 – 10.00 s): the route. The screen becomes a night city seen from above, blocks rise,
 * the camera swoops to a 3/4 view and the line draws the route itself to an orange home pin.
 */
import React, { useMemo } from "react";
import { AbsoluteFill, Easing } from "remotion";
import { getLength, getPointAtLength } from "@remotion/paths";
import { LightLine } from "./LightLine";
import { FONT } from "./Phone";
import { B, C, Layout, clamp01, ease, lerp, seg } from "./theme";

const PITCH = 280;
const BLOCK = 186;
const N = 9;
const PLANE = N * PITCH;
const SX = (i: number) => i * PITCH + BLOCK + (PITCH - BLOCK) / 2; // street centre after column i

// pseudo random
const rnd = (i: number, k = 1) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const ROUTE_PTS: [number, number][] = [
  [SX(0) - 40, SX(7)],
  [SX(3), SX(7)],
  [SX(3), SX(4)],
  [SX(5), SX(4)],
  [SX(5), SX(2)],
  [SX(6) + 118, SX(2)],
];
const routeD = (() => {
  const r = 46;
  let d = `M ${ROUTE_PTS[0][0]} ${ROUTE_PTS[0][1]}`;
  for (let i = 1; i < ROUTE_PTS.length - 1; i++) {
    const [px, py] = ROUTE_PTS[i - 1];
    const [x, y] = ROUTE_PTS[i];
    const [nx, ny] = ROUTE_PTS[i + 1];
    const d1 = Math.hypot(x - px, y - py);
    const d2 = Math.hypot(nx - x, ny - y);
    const ax = x - ((x - px) / d1) * r;
    const ay = y - ((y - py) / d1) * r;
    const bx = x + ((nx - x) / d2) * r;
    const by = y + ((ny - y) / d2) * r;
    d += ` L ${ax} ${ay} Q ${x} ${y} ${bx} ${by}`;
  }
  const last = ROUTE_PTS[ROUTE_PTS.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
})();
const ROUTE_LEN = getLength(routeD);
const PIN = { x: ROUTE_PTS[ROUTE_PTS.length - 1][0], y: ROUTE_PTS[ROUTE_PTS.length - 1][1] };

type Blk = { x: number; y: number; w: number; d: number; h: number; kind: "tower" | "house" | "park"; warm: number; delay: number };

const buildBlocks = (): Blk[] => {
  const out: Blk[] = [];
  const cx = PLANE / 2;
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const id = gy * N + gx;
      const x0 = gx * PITCH;
      const y0 = gy * PITCH;
      const nearHome = gx === 6 && gy === 2;
      const park = !nearHome && rnd(id, 9) < 0.08;
      if (park) {
        out.push({ x: x0, y: y0, w: BLOCK, d: BLOCK, h: 0, kind: "park", warm: 0, delay: 0 });
        continue;
      }
      // split some blocks into 2-4 buildings
      const split = nearHome ? 3 : rnd(id, 2) < 0.45 ? 2 : 1;
      const dist = Math.hypot(x0 + BLOCK / 2 - cx, y0 + BLOCK / 2 - cx) / cx;
      for (let s = 0; s < split; s++) {
        const w = split === 1 ? BLOCK : (BLOCK - (split - 1) * 14) / split;
        const hBase = nearHome ? 34 : 40 + Math.pow(rnd(id * 7 + s, 3), 2.2) * (200 - dist * 80);
        out.push({
          x: x0 + s * (w + 14),
          y: y0 + (nearHome ? 70 : 0),
          w,
          d: nearHome ? BLOCK - 70 : BLOCK,
          h: hBase,
          kind: nearHome ? "house" : "tower",
          warm: rnd(id * 3 + s, 5),
          delay: dist * 0.35 + rnd(id + s, 7) * 0.15,
        });
      }
    }
  }
  return out;
};

const windowPattern = (warm: number, lit: number) => {
  const col = warm > 0.5 ? `rgba(255,190,110,${0.5 * lit})` : `rgba(150,200,255,${0.32 * lit})`;
  return `repeating-linear-gradient(0deg, rgba(0,0,0,0) 0 9px, rgba(6,8,12,0.95) 9px 16px), repeating-linear-gradient(90deg, ${col} 0 7px, rgba(10,13,18,1) 7px 15px)`;
};

export const SceneCity: React.FC<{ t: number; L: Layout }> = ({ t, L }) => {
  const { W, H, portrait } = L;
  const blocks = useMemo(buildBlocks, []);

  // camera: top-down → 3/4 swoop, follows the route head
  const swoop = seg(t, 7.25, 8.35, Easing.bezier(0.45, 0, 0.2, 1));
  const tilt = lerp(0, portrait ? 44 : 46, swoop);
  const rotZ = lerp(-8, -28, swoop) + seg(t, 8.35, 10, ease.inOut) * -6;
  const drawP = seg(t, 7.55, B.pin, Easing.bezier(0.42, 0, 0.3, 1));
  const head = getPointAtLength(routeD, ROUTE_LEN * drawP);
  const lag = getPointAtLength(routeD, ROUTE_LEN * Math.max(0, drawP - 0.08));
  const focus = { x: lerp(PLANE / 2, (head.x + lag.x) / 2, seg(t, 7.2, 8.0, ease.inOut)), y: lerp(PLANE / 2, (head.y + lag.y) / 2, seg(t, 7.2, 8.0, ease.inOut)) };
  const dive = seg(t, 9.62, 10.05, Easing.bezier(0.5, 0, 0.9, 0.5));
  const zoom = lerp(portrait ? 1.9 : 1.6, portrait ? 1.05 : 0.92, swoop) * (1 + dive * 2.2) * (1 + seg(t, 8.35, 9.6, ease.inOut) * 0.12);
  const diveFocus = { x: lerp(focus.x, PIN.x, dive), y: lerp(focus.y, PIN.y, dive) };
  const fromFlash = 1 - seg(t, 7.15, 7.45, ease.out);
  const wrapBlur = fromFlash * 16 + dive * 22;
  const opacity = seg(t, 7.05, 7.3, ease.soft) * (1 - seg(t, 9.85, 10.08, ease.soft));

  const rise = (b: Blk) => seg(t, 7.3 + b.delay, 7.3 + b.delay + 0.75, Easing.bezier(0.2, 1.3, 0.4, 1));
  const pinPop = seg(t, B.pin - 0.12, B.pin + 0.22, ease.back);

  // glass card + tracker
  const cardIn = seg(t, 7.85, 8.35, ease.out);
  const step = t < 8.7 ? 2 : 3; // ordered, shipped done → out for delivery active
  const trackerFill = seg(t, 8.0, 8.7, ease.inOut);
  const cardW = portrait ? 900 : 560;

  return (
    <AbsoluteFill style={{ opacity, filter: wrapBlur > 0.3 ? `blur(${wrapBlur.toFixed(2)}px)` : undefined }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 70% at 50% 35%, #0E1722 0%, #070707 70%)" }} />
      <AbsoluteFill style={{ perspective: portrait ? 1500 : 1400, perspectiveOrigin: "50% 30%" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: PLANE,
            height: PLANE,
            transformStyle: "preserve-3d",
            transformOrigin: "0 0",
            transform: `translate(${W / 2}px, ${H * (portrait ? 0.56 : 0.6)}px) rotateX(${tilt}deg) rotateZ(${rotZ}deg) scale(${zoom}) translate(${-diveFocus.x}px, ${-diveFocus.y}px)`,
          }}
        >
          {/* ground + streets */}
          <div style={{ position: "absolute", left: -600, top: -600, width: PLANE + 1200, height: PLANE + 1200, background: "#07090C" }} />
          <svg width={PLANE} height={PLANE} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
            {Array.from({ length: N }).map((_, i) => (
              <g key={i} opacity={0.5}>
                <line x1={SX(i)} y1={-400} x2={SX(i)} y2={PLANE + 400} stroke="#1A1F27" strokeWidth={84} />
                <line x1={-400} y1={SX(i)} x2={PLANE + 400} y2={SX(i)} stroke="#1A1F27" strokeWidth={84} />
                <line x1={SX(i)} y1={-400} x2={SX(i)} y2={PLANE + 400} stroke="#3A3326" strokeWidth={1.5} strokeDasharray="18 22" />
                <line x1={-400} y1={SX(i)} x2={PLANE + 400} y2={SX(i)} stroke="#3A3326" strokeWidth={1.5} strokeDasharray="18 22" />
              </g>
            ))}
            {/* street lights */}
            {Array.from({ length: N * N }).map((_, i) => {
              const gx = i % N;
              const gy = Math.floor(i / N);
              return <circle key={i} cx={SX(gx) - 30} cy={SX(gy) - 30} r={5} fill="#FFC27A" opacity={0.55} />;
            })}
            {/* the route: the same light */}
            <LightLine d={routeD} start={0} end={Math.max(0.0005, drawP)} width={17} glow={1.6} head={1} />
          </svg>
          {/* blocks */}
          {blocks.map((b, i) => {
            if (b.kind === "park")
              return (
                <div key={i} style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.d, background: "radial-gradient(circle at 40% 40%, #12241A, #0B140F)", borderRadius: 8 }} />
              );
            const h = b.h * rise(b);
            const lit = 0.55 + b.warm * 0.45;
            const isHome = b.kind === "house";
            const topCol = isHome ? "#2A2118" : "#171C24";
            return (
              <div key={i} style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.d, transformStyle: "preserve-3d" }}>
                <div style={{ position: "absolute", inset: 0, transform: `translateZ(${h}px)`, background: topCol, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.06)" }} />
                {/* south face */}
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: b.d,
                    width: b.w,
                    height: h,
                    transformOrigin: "0 0",
                    transform: "rotateX(90deg)",
                    background: isHome ? "#3A2B1D" : windowPattern(b.warm, lit),
                    filter: "brightness(0.9)",
                  }}
                />
                {/* west + east faces */}
                <div style={{ position: "absolute", left: 0, top: 0, width: h, height: b.d, transformOrigin: "0 0", transform: "rotateY(-90deg)", background: isHome ? "#2A1F15" : windowPattern(1 - b.warm, lit * 0.7), filter: "brightness(0.55)" }} />
                <div style={{ position: "absolute", left: b.w, top: 0, width: h, height: b.d, transformOrigin: "0 0", transform: "rotateY(-90deg)", background: isHome ? "#2A1F15" : windowPattern(b.warm, lit * 0.8), filter: "brightness(0.7)" }} />
              </div>
            );
          })}
          {/* home pin, billboarded */}
          {pinPop > 0 && (
            <div
              style={{
                position: "absolute",
                left: PIN.x,
                top: PIN.y,
                width: 0,
                height: 0,
                transformStyle: "preserve-3d",
                transform: `translateZ(2px) rotateZ(${-rotZ}deg) rotateX(${-tilt}deg)`,
              }}
            >
              <div style={{ position: "absolute", left: -60, top: -60, width: 120, height: 120, borderRadius: 60, background: "radial-gradient(circle, rgba(255,153,0,0.55), rgba(255,153,0,0) 70%)", transform: `scale(${pinPop * (1.4 + 0.3 * Math.sin(t * 9))})` }} />
              <svg width={84} height={110} viewBox="0 0 84 110" style={{ position: "absolute", left: -42, top: -108, transformOrigin: "42px 108px", transform: `scale(${pinPop})` }}>
                <path d="M42 108 C 30 84, 4 66, 4 40 A 38 38 0 1 1 80 40 C 80 66, 54 84, 42 108 Z" fill={C.orange} />
                <path d="M26 46 L42 31 L58 46 V60 H26 Z" fill="#fff" />
                <rect x="38" y="49" width="8" height="11" fill={C.orange} />
              </svg>
            </div>
          )}
        </div>
      </AbsoluteFill>

      {/* glass card */}
      <div
        style={{
          position: "absolute",
          left: portrait ? (W - cardW) / 2 : 96,
          bottom: portrait ? 190 : 96,
          width: cardW,
          padding: portrait ? "34px 40px" : "26px 30px",
          borderRadius: 26,
          background: "rgba(28,30,34,0.55)",
          backdropFilter: "blur(18px)",
          boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.12), 0 30px 60px rgba(0,0,0,0.5)",
          fontFamily: FONT,
          color: C.white,
          opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 40}px)`,
        }}
      >
        <div style={{ fontSize: portrait ? 26 : 18, color: C.muted, fontWeight: 500 }}>Auralis Pro ANC Wireless Headphones</div>
        <div style={{ fontSize: portrait ? 64 : 44, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 4 }}>Arriving today</div>
        <div style={{ position: "relative", marginTop: portrait ? 34 : 24, height: portrait ? 76 : 58 }}>
          <div style={{ position: "absolute", left: 10, right: 10, top: 9, height: 4, borderRadius: 2, background: "#3A3D40" }} />
          <div style={{ position: "absolute", left: 10, top: 9, height: 4, borderRadius: 2, background: C.orange, width: `calc((100% - 20px) * ${lerp(1 / 3, 2 / 3, clamp01(trackerFill)).toFixed(4)})` }} />
          {["Ordered", "Shipped", "Out for delivery", "Delivered"].map((s, i) => {
            const activeIdx = step - 1;
            const done = i < activeIdx;
            const active = i === activeIdx;
            return (
              <div key={s} style={{ position: "absolute", left: `${(i / 3) * 100}%`, top: 0, transform: `translateX(${i === 0 ? 0 : i === 3 ? -100 : -50}%)`, textAlign: i === 0 ? "left" : i === 3 ? "right" : "center" }}>
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    background: done || active ? C.orange : "#3A3D40",
                    margin: i === 0 ? "0" : i === 3 ? "0 0 0 auto" : "0 auto",
                    boxShadow: active ? "0 0 0 6px rgba(255,153,0,0.25)" : undefined,
                  }}
                />
                <div style={{ fontSize: portrait ? 22 : 15, marginTop: 10, color: active ? C.white : C.muted, fontWeight: active ? 700 : 500, whiteSpace: "nowrap" }}>{s}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
