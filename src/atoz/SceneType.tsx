/**
 * S6 – S8 (13.30 – 21.20 s): "Everything you love." → "From A to Z." with the arrow A→Z,
 * the hero hit (16.80) where the arrow slots into the official smile, and the end card.
 */
import React, { useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Easing, continueRender, delayRender, staticFile } from "remotion";
import { interpolatePath } from "@remotion/paths";
import { AmazonLogo, LOGO_TIP } from "./AmazonLogo";
import { LightLine, arcD, smileD } from "./LightLine";
import { drift } from "./camera";
import { FONT } from "./Phone";
import { logoGeom } from "./SceneLogoPhone";
import { B, C, Layout, ease, lerp, seg, shake } from "./theme";

const PHOTOS = ["headphones", "watch", "plant", "mug", "lamp"].map((p) => staticFile(`atoz/${p}.jpg`));
const TYPE_FONT = "Inter, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif";

type Rect = { x: number; y: number; w: number; h: number };

export const SceneType: React.FC<{ t: number; L: Layout; fontsReady: Promise<unknown> }> = ({ t, L, fontsReady }) => {
  const { W, H, portrait } = L;
  const lg = logoGeom(L);
  const aRef = useRef<HTMLSpanElement>(null);
  const zRef = useRef<HTMLSpanElement>(null);
  const [rects, setRects] = useState<{ a: Rect; z: Rect } | null>(null);
  const [handle] = useState(() => delayRender("measure A/Z"));

  useLayoutEffect(() => {
    let alive = true;
    fontsReady.then(() => {
      requestAnimationFrame(() => {
        if (!alive) return;
        const m = (el: HTMLSpanElement | null): Rect => (el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : { x: 0, y: 0, w: 0, h: 0 });
        setRects({ a: m(aRef.current), z: m(zRef.current) });
        continueRender(handle);
      });
    });
    return () => {
      alive = false;
    };
  }, [fontsReady, handle]);

  // sizes
  const evSize = portrait ? 168 : 156;
  const azSize = portrait ? 200 : 188;
  const topEv = portrait ? H / 2 - evSize * 1.05 : H / 2 - evSize * 0.62;
  const topAz = portrait ? H / 2 - azSize * 1.08 : H / 2 - azSize * 0.62;

  // "Everything you love."
  const evIn = (i: number) => seg(t, 13.32 + i * 0.028, 13.32 + i * 0.028 + 0.5, ease.out);
  const toWhite = seg(t, 14.05, 14.5, ease.inOut);
  const evOut = seg(t, 14.7, 14.97, ease.in);
  // "From A to Z."
  const azIn = seg(t, 14.97, 15.3, ease.out);
  const azOut = seg(t, 16.45, 16.7, ease.in);

  // the arrow A → Z
  const arrowP = seg(t, B.arrowA, B.arrowZ, Easing.bezier(0.5, 0, 0.25, 1));
  let arrowD = "";
  let arrowW = 12;
  if (rects) {
    const base = topAz + rects.a.y + rects.a.h * 0.86;
    const x0 = rects.a.x + rects.a.w * 0.22;
    const x1 = rects.z.x + rects.z.w * 0.95;
    const yz = topAz + rects.z.y + rects.z.h * 0.8;
    arrowD = arcD(x0, base, x1, yz, azSize * 0.16);
    arrowW = azSize * 0.055;
  }
  // S7: the arrow travels and slots into the official smile on the hit
  const slot = seg(t, B.s7, B.hero, Easing.bezier(0.6, 0, 0.85, 0.3));
  const heroLineD = arrowD ? interpolatePath(slot, arrowD, smileD(lg.ox, lg.oy, lg.s)) : "";
  const heroW = lerp(arrowW, 5.2 * lg.s, slot);
  const lineCool = 1 - seg(t, 16.95, 17.3, ease.soft);
  const hit = t >= B.hero ? Math.exp(-(t - B.hero) * 10) : 0;
  const sh = shake(t, B.hero, portrait ? 14 : 18, 9);
  const dr = drift(t, 0.7);

  // logo
  const wordReveal = seg(t, B.hero + 0.02, B.hero + 0.46, ease.inOut);
  const logoSmile = seg(t, 16.92, 17.2, ease.soft);
  const logoVis = t >= B.hero;
  const defocus = seg(t, 18.55, 19.2, ease.in);
  const dotOn = seg(t, 18.5, 18.85, ease.soft) * (1 - seg(t, 19.35, 19.75, ease.in));
  const passX = seg(t, 17.35, 18.9, ease.inOut);
  const endIn = seg(t, 19.5, 20.0, ease.out);
  const endOut = seg(t, 21.0, 21.2, ease.soft);

  const camS = 1 + seg(t, 13.3, 16.5, ease.inOut) * 0.05 + seg(t, B.hero, 19.2, ease.inOut) * 0.035;

  const evWords = portrait ? [["Everything"], ["you", "love."]] : [["Everything", "you", "love."]];
  let li = 0;

  const tip = { x: lg.ox + LOGO_TIP.x * lg.s, y: lg.oy + LOGO_TIP.y * lg.s };

  return (
    <AbsoluteFill style={{ opacity: seg(t, 13.22, 13.45, ease.soft) }}>
      <AbsoluteFill
        style={{
          transformOrigin: "50% 50%",
          transform: `translate(${sh.x + dr.x}px, ${sh.y + dr.y}px) rotate(${dr.r * 0.5}deg) scale(${camS})`,
        }}
      >
        {/* ---------- Everything you love. ---------- */}
        {t < 15.2 && (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: topEv,
              width: W,
              textAlign: "center",
              fontFamily: TYPE_FONT,
              fontWeight: 800,
              fontSize: evSize,
              lineHeight: 1.04,
              letterSpacing: "-0.035em",
              opacity: 1 - evOut,
              filter: evOut > 0.01 ? `blur(${evOut * 18}px)` : undefined,
              transform: `translateY(${-evOut * 60}px)`,
            }}
          >
            {evWords.map((line, lnI) => (
              <div key={lnI} style={{ whiteSpace: "nowrap" }}>
                {line.map((word, wi) => (
                  <span key={wi} style={{ display: "inline-block", marginRight: wi < line.length - 1 ? "0.24em" : 0 }}>
                    {word.split("").map((ch) => {
                      const i = li++;
                      const p = evIn(i);
                      const isLove = word === "love.";
                      const photo = PHOTOS[i % PHOTOS.length];
                      return (
                        <span
                          key={i}
                          style={{
                            position: "relative",
                            display: "inline-block",
                            opacity: p,
                            transform: `translateY(${(1 - p) * 70}px)`,
                            filter: p < 0.99 ? `blur(${(1 - p) * 14}px)` : undefined,
                          }}
                        >
                          <span
                            style={{
                              backgroundImage: `url(${photo})`,
                              backgroundSize: "cover",
                              backgroundPosition: `${50 + Math.sin(t * 0.8 + i) * 20}% 50%`,
                              WebkitBackgroundClip: "text",
                              backgroundClip: "text",
                              color: "transparent",
                            }}
                          >
                            {ch}
                          </span>
                          <span style={{ position: "absolute", left: 0, top: 0, color: isLove ? C.orange : C.white, opacity: toWhite }}>{ch}</span>
                        </span>
                      );
                    })}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* ---------- From A to Z. (always mounted so it can be measured) ---------- */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: topAz,
            width: W,
            textAlign: "center",
            fontFamily: TYPE_FONT,
            fontWeight: 800,
            fontSize: azSize,
            lineHeight: 1.04,
            letterSpacing: "-0.035em",
            color: C.white,
            opacity: azIn * (1 - azOut),
            filter: azIn < 0.99 || azOut > 0.01 ? `blur(${(1 - azIn) * 16 + azOut * 14}px)` : undefined,
          }}
        >
          {portrait ? (
            <>
              <div>From</div>
              <div>
                <span ref={aRef}>A</span> to <span ref={zRef}>Z</span>.
              </div>
            </>
          ) : (
            <div>
              From <span ref={aRef}>A</span> to <span ref={zRef}>Z</span>.
            </div>
          )}
        </div>

        {/* ---------- the line ---------- */}
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {/* slow light passing beneath the resting logo — kept below it, never over it */}
          {t > 17.3 && t < 19.2 && (
            <ellipse
              cx={lerp(lg.ox - 100, lg.ox + lg.LW + 100, passX)}
              cy={lg.oy + lg.LH + (portrait ? 70 : 60)}
              rx={lg.LW * 0.22}
              ry={14}
              fill={C.orange}
              opacity={0.28 * Math.sin(passX * Math.PI) * (1 - defocus)}
              style={{ filter: "blur(18px)" }}
            />
          )}
          {arrowD && t >= B.arrowA && t < B.s7 && (
            <LightLine d={arrowD} start={0} end={Math.max(0.0005, arrowP)} width={arrowW} arrow={seg(t, 15.85, 16.05)} glow={1.2} />
          )}
          {heroLineD && t >= B.s7 && t < 17.35 && (
            <LightLine d={heroLineD} width={heroW} arrow={1 - slot * 0.999} opacity={lineCool} glow={1.2 + hit} head={0.5 + hit} />
          )}
          {dotOn > 0 && (
            <g opacity={dotOn}>
              <circle cx={tip.x} cy={tip.y} r={34} fill={C.orange} opacity={0.35} style={{ filter: "blur(14px)" }} />
              <circle cx={tip.x} cy={tip.y} r={7} fill="#FFF3DD" />
            </g>
          )}
        </svg>

        {/* ---------- hero logo ---------- */}
        {logoVis && t < 19.3 && (
          <div style={{ position: "absolute", left: lg.ox, top: lg.oy }}>
            <AmazonLogo width={lg.LW} reveal={wordReveal} smile={logoSmile} opacity={1 - defocus} blur={defocus * 18} />
          </div>
        )}
      </AbsoluteFill>

      {/* hit flash */}
      {hit > 0.01 && (
        <AbsoluteFill
          style={{
            background: `radial-gradient(ellipse 55% 45% at 50% ${(((lg.oy + 160 * lg.s) / H) * 100).toFixed(1)}%, rgba(255,236,200,${0.5 * hit}) 0%, rgba(255,153,0,${0.2 * hit}) 40%, rgba(0,0,0,0) 75%)`,
          }}
        />
      )}

      {/* ---------- end card ---------- */}
      {t >= 19.3 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", fontFamily: FONT, opacity: endIn * (1 - endOut) }}>
          <div style={{ textAlign: "center", transform: `translateY(${(1 - endIn) * 16}px)` }}>
            <div style={{ fontSize: portrait ? 30 : 24, letterSpacing: "0.32em", color: C.muted, fontWeight: 600 }}>A SPEC AD BY</div>
            <div style={{ fontSize: portrait ? 92 : 80, fontWeight: 800, color: C.white, letterSpacing: "-0.02em", marginTop: 10 }}>Naxonify</div>
            <div style={{ width: 64, height: 4, borderRadius: 2, background: C.orange, margin: "26px auto 0" }} />
          </div>
          <div style={{ position: "absolute", bottom: portrait ? 140 : 70, fontSize: portrait ? 24 : 20, color: "#6F757A", letterSpacing: "0.04em" }}>
            Spec ad · not affiliated with Amazon
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
