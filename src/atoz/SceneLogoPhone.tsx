/**
 * S1 – S3 (0.00 – 7.20 s): the slam, search, one tap — one world, one camera.
 */
import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { interpolatePath } from "@remotion/paths";
import { AmazonLogo, LOGO_H, LOGO_W } from "./AmazonLogo";
import { LightLine, smileD, straightD } from "./LightLine";
import { camAt, camBlur, camTransform, drift, CamKey } from "./camera";
import {
  APP_H,
  APP_W,
  BUY,
  OrderSheet,
  Phone,
  ProductCard,
  ProductScreen,
  RESULT_SLOTS,
  ResultsScreen,
  SearchScreen,
  appToWorld,
  phoneGeom,
} from "./Phone";
import { B, C, Layout, QUERY, clamp01, ease, lerp, seg, shake } from "./theme";

export const logoGeom = (L: Layout) => {
  const LW = L.portrait ? 860 : 880;
  const s = LW / LOGO_W;
  const LH = LOGO_H * s;
  const cy = L.portrait ? L.H / 2 - 40 : L.H / 2 - 20;
  return { LW, LH, s, ox: L.W / 2 - LW / 2, oy: cy - LH / 2 };
};

const ROUND_RECT = "M 12 0.6 H 160 Q 171.4 0.6 171.4 12 V 238 Q 171.4 249.4 160 249.4 H 12 Q 0.6 249.4 0.6 238 V 12 Q 0.6 0.6 12 0.6";

export const SceneLogoPhone: React.FC<{ t: number; L: Layout }> = ({ t, L }) => {
  const { W, H, portrait } = L;
  const lg = logoGeom(L);
  const g = phoneGeom(W / 2, H / 2 + (portrait ? 20 : 6), portrait ? 720 : 420);
  const A = (x: number, y: number) => appToWorld(g, x, y);

  // ---------- fan geometry ----------
  const fanC = { x: W / 2, y: H / 2 + (portrait ? 60 : 30) };
  const spacing = portrait ? 178 : 300;
  const fanScale = portrait ? 1.7 : 1.55;
  const FAN = [0, -1, 1, -2, 2, 3];
  const fanTarget = (i: number) => {
    const f = FAN[i] - (portrait ? 0 : 0.25);
    return { x: fanC.x + f * spacing, y: fanC.y + Math.abs(f) * (portrait ? 46 : 26), z: 240 - Math.abs(f) * 120, ry: -f * 9, rz: f * 2.2 };
  };

  // ---------- camera ----------
  const typeF = A(0, portrait ? 330 : 250);
  const pageF = A(0, 470);
  const buyF = A(BUY.x + BUY.w / 2, BUY.y + BUY.h / 2 - (portrait ? 60 : 30));
  const sheetF = A(0, 640);
  const flyF = A(APP_W / 2, 560);
  const keys: CamKey[] = [
    { t: 0, fx: W / 2, fy: H / 2, S: 1 },
    { t: 1.6, fx: W / 2, fy: H / 2, S: 1.035, e: ease.linear },
    { t: 2.4, fx: W / 2, fy: H / 2, S: 1.0 },
    { t: 2.85, fx: W / 2, fy: typeF.y, S: portrait ? 1.12 : 1.5 },
    { t: 3.3, fx: W / 2, fy: typeF.y, S: portrait ? 1.14 : 1.53, e: ease.linear },
    { t: 3.85, fx: W / 2, fy: fanC.y - 10, S: portrait ? 0.98 : 0.97, e: ease.out },
    { t: 4.35, fx: fanC.x + (portrait ? 0 : -0.25 * spacing), fy: fanC.y, S: portrait ? 1.12 : 1.32 },
    { t: 4.9, fx: W / 2, fy: pageF.y, S: portrait ? 1.0 : 1.15 },
    { t: 5.45, fx: buyF.x, fy: buyF.y, S: portrait ? 1.42 : 1.95 },
    { t: 6.05, fx: buyF.x, fy: buyF.y, S: portrait ? 1.46 : 2.0, e: ease.linear },
    { t: 6.5, fx: W / 2, fy: sheetF.y, S: portrait ? 1.25 : 1.55 },
    { t: 6.78, fx: W / 2, fy: flyF.y, S: portrait ? 1.3 : 1.62 },
    { t: 7.25, fx: W / 2, fy: flyF.y, S: 14, e: Easing.bezier(0.55, 0, 0.9, 0.35) },
  ];
  const cam = camAt(keys, t);
  const camPrev = camAt(keys, t - 1 / 60);
  const sh = shake(t, B.slam, portrait ? 20 : 24, 8);
  const dr = drift(t);
  const blurCam = camBlur(camPrev, cam, W);

  // ---------- S1: slam ----------
  const smileMid = { x: lg.ox + 246 * lg.s, y: lg.oy + 160 * lg.s };
  const rushScale = (tt: number) => {
    if (tt >= B.slam) return 1 + 0.07 * Math.exp(-(tt - B.slam) * 16);
    const p = (tt + 0.06) / (B.slam + 0.06);
    return 1 / (1 + 13 * Math.pow(1 - p, 1.6));
  };
  const reveal = seg(t, B.revealA, B.revealZ, ease.inOut);
  const lineBaseOpacity = 1 - seg(t, 0.66, 0.92, ease.soft);
  const logoSmile = seg(t, 0.52, 0.86, ease.soft);
  const flash = t >= B.slam ? Math.exp(-(t - B.slam) * 13) : 0;

  // ---------- S2: logo rises away ----------
  const rise = seg(t, B.s2, 2.25, Easing.bezier(0.55, 0, 0.75, 0.6));
  const logoY = -rise * H * 0.62;
  const logoScale = 1 - rise * 0.22;
  const logoOpacity = 1 - seg(t, 1.95, 2.25, ease.soft);
  const logoBlur = rise * 7;
  const logoAt = (dy: number, sc: number) => {
    // logo scales around its own centre
    const cx = lg.ox + lg.LW / 2;
    const cy = lg.oy + lg.LH / 2;
    return { ox: cx - (lg.LW * sc) / 2, oy: cy - (lg.LH * sc) / 2 + dy, s: lg.s * sc };
  };

  // the light copy that peels off and becomes the search focus line
  const focusA = A(16, 106);
  const focusB = A(374, 106);
  const peelQ = seg(t, 1.72, B.phoneLand, ease.inOut);
  const peelFollow = 1 - seg(t, 1.6, 1.85, ease.soft); // the copy first rides with the logo, then lets go
  const lp = logoAt(logoY * peelFollow * 0.4, 1 - rise * 0.22 * peelFollow);
  const peelD = interpolatePath(peelQ, smileD(lp.ox, lp.oy, lp.s), straightD(focusA.x, focusA.y, focusB.x, focusB.y));
  const peelW = lerp(5.2 * lg.s, 2.6 * g.k, peelQ);

  // ---------- phone ----------
  const phoneIn = seg(t, 1.85, B.phoneLand, Easing.bezier(0.18, 0.9, 0.32, 1));
  const landBounce = t > B.phoneLand ? Math.sin((t - B.phoneLand) * 26) * Math.exp(-(t - B.phoneLand) * 9) * 10 : 0;
  const phoneDY = (1 - phoneIn) * H * 0.95 + landBounce;
  const phoneTilt = (1 - phoneIn) * 28;
  const showPhone = t >= 1.85;

  // ---------- typing ----------
  const nChars = t < B.typeA ? 0 : Math.min(QUERY.length, Math.floor(((t - B.typeA) / (B.typeZ - B.typeA - 0.04)) * QUERY.length) + 1);
  const typed = QUERY.slice(0, nChars);
  const caretOn = t < B.typeZ ? Math.floor(t * 4) % 2 === 0 || (t > B.typeA && t < B.typeZ) : false;
  const listOpacity = 1 - seg(t, B.typeZ, B.typeZ + 0.08, ease.soft);

  // ---------- cards ----------
  const fanAll = seg(t, B.cardsA, 3.8, ease.out);
  const toPage = seg(t, 4.42, 4.92, ease.inOut);
  const phoneDim = Math.max(0, fanAll - toPage) * 0.55;
  const cards = RESULT_SLOTS.map((slot, i) => {
    const c0 = A(slot.x + 86, slot.y + 125);
    const tg = fanTarget(i);
    const p = seg(t, B.cardsA + i * 0.07, B.cardsA + i * 0.07 + 0.62, Easing.bezier(0.2, 1.15, 0.35, 1));
    const lift = Math.sin(clamp01(p) * Math.PI) * 160;
    let x = lerp(c0.x, tg.x, p);
    let y = lerp(c0.y, tg.y, p);
    let z = lerp(0, tg.z, p) + lift;
    let sc = lerp(g.k, fanScale, p);
    let ry = lerp(0, tg.ry, p);
    let rz = lerp(0, tg.rz, p);
    let op = 1;
    let blur = 0;
    if (i === 0) {
      const ph = A(APP_W / 2, 368);
      x = lerp(x, ph.x, toPage);
      y = lerp(y, ph.y, toPage);
      z = lerp(z, 0, toPage);
      sc = lerp(sc, g.k * 2.27, toPage);
      ry = lerp(ry, 0, toPage);
      rz = lerp(rz, 0, toPage);
      op = 1 - seg(t, 4.78, 4.95, ease.soft);
    } else {
      const away = seg(t, 4.36, 4.8, ease.in);
      z -= away * 600;
      op = 1 - away;
      blur = away * 10 + seg(t, 4.0, 4.35, ease.soft) * 2.5;
    }
    return { i, x, y, z, sc, ry, rz, op, blur };
  });
  const showCards = t >= B.cardsA && t < 4.96;
  const traceP = seg(t, 3.86, 4.42, ease.inOut);
  const traceOpacity = 1 - seg(t, 4.6, 4.85, ease.soft);

  // ---------- S3: product page, Buy Now ----------
  const fill = seg(t, B.fillA, B.fillZ, Easing.bezier(0.45, 0, 0.4, 1));
  const press = t >= B.tap - 0.02 ? Math.max(0, Math.sin(clamp01((t - B.tap + 0.02) / 0.16) * Math.PI)) : 0;
  const sheet = seg(t, 6.1, 6.52, ease.out);
  const ripple = seg(t, B.tap, B.tap + 0.42, ease.out);
  const buyY = BUY.y + BUY.h / 2;
  const bx0 = BUY.x - 230;
  const bx1 = BUY.x + BUY.w;
  const headX = t < B.fillA ? lerp(bx0, BUY.x, seg(t, 5.36, B.fillA, ease.in)) : BUY.x + fill * BUY.w;
  const buyLen = bx1 - bx0;
  const buyEnd = (headX - bx0) / buyLen;
  const buyStart = Math.max(0, buyEnd - 150 / buyLen);
  const buyHeat = 1 - seg(t, 6.0, 6.25, ease.soft);
  const shootEnd = seg(t, 6.52, 6.8, ease.in);
  const shootStart = seg(t, 6.62, 6.95, ease.in);
  const screenGlow = seg(t, 6.92, 7.2, ease.in) * 0.95;

  const screen =
    t < B.typeZ ? (
      <SearchScreen typed={typed} caretOn={caretOn} listOpacity={listOpacity} />
    ) : t < 4.75 ? (
      <ResultsScreen hideCards={t >= B.cardsA} gridOpacity={seg(t, B.typeZ, B.typeZ + 0.1, ease.soft)} />
    ) : (
      <>
        <ProductScreen fill={fill} press={press} photoOpacity={seg(t, 4.78, 4.95, ease.soft)} />
        {sheet > 0 ? <OrderSheet p={sheet} /> : null}
      </>
    );

  const overlay = (
    <>
      {t >= B.phoneLand && t < 3.95 && (
        <LightLine
          d={straightD(16, 106, 374, 106)}
          start={seg(t, 3.45, 3.92, ease.inOut)}
          end={1}
          width={2.6}
          head={0.6}
          glow={1.1}
        />
      )}
      {t >= 5.3 && t < 6.3 && (
        <LightLine d={straightD(bx0, buyY, bx1, buyY)} start={buyStart} end={Math.max(buyEnd, 0.0001)} width={4} heat={buyHeat} opacity={buyHeat} glow={1.2} />
      )}
      {ripple > 0 && ripple < 1 && (
        <circle cx={BUY.x + BUY.w * 0.62} cy={buyY} r={10 + ripple * 120} fill="rgba(255,255,255,0.35)" opacity={1 - ripple} />
      )}
      {t >= 6.5 && t < 7.0 && (
        <LightLine d={straightD(APP_W / 2, 560, APP_W / 2, -260)} start={shootStart} end={Math.max(shootEnd, 0.001)} width={5} glow={1.4} />
      )}
    </>
  );

  // ---------- render ----------
  const worldBlur = blurCam + seg(t, 6.95, 7.25, ease.in) * 18;
  return (
    <AbsoluteFill style={{ filter: worldBlur > 0.3 ? `blur(${worldBlur.toFixed(2)}px)` : undefined }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: W,
          height: H,
          transformOrigin: "0 0",
          transform: camTransform(W, H, cam, { x: sh.x + dr.x, y: sh.y + dr.y, r: sh.r + dr.r }),
        }}
      >
        {/* ---- logo ---- */}
        {t < 2.3 && (
          <div
            style={{
              position: "absolute",
              left: lg.ox,
              top: lg.oy + logoY,
              transformOrigin: "50% 50%",
              transform: `scale(${logoScale})`,
            }}
          >
            <AmazonLogo width={lg.LW} reveal={reveal} smile={logoSmile} opacity={logoOpacity} blur={logoBlur} />
          </div>
        )}

        {/* ---- phone ---- */}
        {showPhone && (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: W,
              height: H,
              transform: `translateY(${phoneDY}px) perspective(2200px) rotateX(${phoneTilt}deg)`,
              transformOrigin: `${W / 2}px ${g.top + g.PH}px`,
              filter: phoneDim > 0.02 ? `blur(${(phoneDim * 5).toFixed(2)}px)` : undefined,
            }}
          >
            <Phone g={g} overlay={overlay} screenGlow={screenGlow}>
              {screen}
            </Phone>
            {phoneDim > 0.01 && (
              <div style={{ position: "absolute", left: g.left, top: g.top, width: g.PW, height: g.PH, borderRadius: g.PW * 0.15, background: "#000", opacity: phoneDim }} />
            )}
          </div>
        )}

        {/* ---- result cards in real 3D ---- */}
        {showCards && (
          <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, perspective: 2000, perspectiveOrigin: `${fanC.x}px ${fanC.y - 200}px`, transformStyle: "preserve-3d" }}>
            {cards.map((c) => (
              <div
                key={c.i}
                style={{
                  position: "absolute",
                  left: c.x - 86,
                  top: c.y - 125,
                  width: 172,
                  height: 250,
                  opacity: c.op,
                  filter: c.blur > 0.2 ? `blur(${c.blur.toFixed(2)}px)` : undefined,
                  transform: `translate3d(0,0,${c.z}px) rotateY(${c.ry}deg) rotateZ(${c.rz}deg) scale(${c.sc})`,
                  boxShadow: "0 30px 60px rgba(0,0,0,0.55)",
                  borderRadius: 12,
                }}
              >
                <ProductCard i={c.i} />
                {c.i === 0 && traceP > 0 && (
                  <svg width={172} height={250} viewBox="0 0 172 250" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                    <LightLine d={ROUND_RECT} start={0} end={traceP} width={2.2} opacity={traceOpacity} head={1 - seg(t, 4.4, 4.6)} />
                  </svg>
                )}
              </div>
            ))}
          </div>
        )}

        {/* ---- the line in world space (S1 slam + S2 peel) ---- */}
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {t < 1.0 &&
            [3, 2, 1, 0].map((k) => {
              const tt = t - k * 0.01;
              const sc = rushScale(tt);
              const ghost = t < B.slam + 0.05 ? (k === 0 ? 1 : 0.32 / k) : k === 0 ? 1 : 0;
              if (ghost <= 0) return null;
              return (
                <g key={k} transform={`translate(${smileMid.x} ${smileMid.y}) scale(${sc}) translate(${-smileMid.x} ${-smileMid.y})`}>
                  <LightLine
                    d={smileD(lg.ox, lg.oy, lg.s)}
                    width={5.2 * lg.s}
                    opacity={ghost * lineBaseOpacity}
                    strands={k === 0 ? 1 - seg(t, B.slam, 0.45, ease.soft) : 0}
                    strandSpread={1 + (1 - Math.min(1, sc)) * 6}
                    arrow={1}
                    head={t < B.slam ? 1 : 0.4}
                    glow={t < B.slam ? 1.5 : 1}
                  />
                </g>
              );
            })}
          {/* the light runs a → z under the wordmark */}
          {t >= B.revealA && t < 0.9 && (
            <LightLine
              d={smileD(lg.ox, lg.oy, lg.s)}
              start={Math.max(0, reveal - 0.22)}
              end={Math.min(1, reveal + 0.02)}
              width={6.5 * lg.s}
              opacity={1 - seg(t, 0.62, 0.8)}
              glow={1.5}
            />
          )}
          {/* slam shards */}
          {t >= B.slam && t < 0.8 &&
            Array.from({ length: 18 }).map((_, i) => {
              const a = (i / 18) * Math.PI * 2 + (i % 3) * 0.3;
              const sp = (0.55 + ((i * 37) % 10) / 14) * (portrait ? 900 : 1100);
              const dt = t - B.slam;
              const r0 = 30 + sp * (1 - Math.exp(-dt * 5)) * 0.35;
              const len = 70 * Math.exp(-dt * 4) + 6;
              const cx = smileMid.x + Math.cos(a) * r0 * 1.6;
              const cy = smileMid.y + Math.sin(a) * r0 * 0.7;
              return (
                <line
                  key={i}
                  x1={cx}
                  y1={cy}
                  x2={cx + Math.cos(a) * len}
                  y2={cy + Math.sin(a) * len * 0.5}
                  stroke={i % 2 ? "#FFE3B5" : C.orange}
                  strokeWidth={i % 4 === 0 ? 4 : 2.2}
                  strokeLinecap="round"
                  opacity={Math.exp(-dt * 4.5)}
                />
              );
            })}
          {/* peel-off copy → search focus line */}
          {t >= B.s2 && t < B.phoneLand && (
            <LightLine d={peelD} width={peelW} opacity={seg(t, B.s2, 1.7, ease.soft)} arrow={1 - peelQ} glow={1.2} head={0.7} />
          )}
        </svg>
      </div>

      {/* slam flash */}
      {flash > 0.01 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse 60% 50% at 50% ${((smileMid.y / H) * 100).toFixed(1)}%, rgba(255,236,200,${0.55 * flash}) 0%, rgba(255,153,0,${0.22 * flash}) 40%, rgba(0,0,0,0) 75%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};

export const PHONE_APP_H = APP_H;
