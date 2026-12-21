/**
 * S5 (10.00 – 13.30 s): the door. A doorstep at night, a kraft box hovering. The line runs along
 * the boards, wraps the box once and lands on its face as the smile, cooling into printed ink.
 * The box touches down on "door" (12.00). Notification: "Delivered".
 */
import React from "react";
import { AbsoluteFill, Easing, staticFile } from "remotion";
import { noise2D } from "@remotion/noise";
import { LightLine, arcD, straightD } from "./LightLine";
import { FONT } from "./Phone";
import { B, C, Layout, ease, lerp, seg, shake } from "./theme";

const kraft = (base: string, light: string) =>
  `linear-gradient(160deg, ${light} 0%, ${base} 55%, rgba(60,30,10,0.35) 100%), repeating-linear-gradient(92deg, rgba(90,50,15,0.06) 0 2px, rgba(255,220,170,0.04) 2px 5px), ${base}`;

const Face: React.FC<{ w: number; h: number; transform: string; bg: string; shade?: number; children?: React.ReactNode }> = ({ w, h, transform, bg, shade = 0, children }) => (
  <div
    style={{
      position: "absolute",
      left: -w / 2,
      top: -h / 2,
      width: w,
      height: h,
      transform,
      background: bg,
      backfaceVisibility: "hidden",
      borderRadius: 6,
      boxShadow: `inset 0 0 0 2px rgba(255,225,180,0.22), inset 0 0 ${w * 0.08}px rgba(70,35,10,0.45)`,
      overflow: "hidden",
    }}
  >
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${staticFile("atoz/grain.png")})`, mixBlendMode: "multiply", opacity: 0.25 }} />
    {children}
    {shade > 0 ? <div style={{ position: "absolute", inset: 0, background: "#000", opacity: shade }} /> : null}
  </div>
);

export const SceneDoor: React.FC<{ t: number; L: Layout }> = ({ t, L }) => {
  const { W, H, portrait } = L;
  const u = portrait ? 1.08 : 1;
  const bw = 440 * u;
  const bh = 300 * u;
  const bd = 330 * u;
  const horizon = H * (portrait ? 0.56 : 0.6);
  const restY = H * (portrait ? 0.7 : 0.77) - bh / 2; // box centre at rest

  // hover → touch down on "door" at 12.00
  const hoverY = -190 * u + noise2D("bob", t * 0.6, 0) * 10;
  const desc = seg(t, 10.9, B.boxLand, Easing.bezier(0.5, 0, 0.9, 0.55));
  const dy = lerp(hoverY, 0, desc);
  const landed = t >= B.boxLand;
  const squash = landed ? Math.exp(-(t - B.boxLand) * 14) * Math.cos((t - B.boxLand) * 40) * 0.05 : 0;
  const rotY = lerp(-30, -22, seg(t, 10, 13.3, ease.inOut)) + (1 - desc) * noise2D("ry", t * 0.4, 1) * 4;
  const rotX = -13;
  const boxCY = restY + dy;

  // the line
  const floorP = seg(t, 10.0, 10.42, ease.in);
  const wrapP = seg(t, 10.36, 10.72, ease.linear);
  const smileP = seg(t, 10.6, B.smileLand, ease.out);
  const heat = 1 - seg(t, B.smileLand, 11.45, ease.soft);

  // camera
  const push = seg(t, 9.9, 13.3, ease.inOut);
  const sh = shake(t, B.boxLand, 9, 10);
  const S = 1 + push * 0.1;
  const inBlur = (1 - seg(t, 9.85, 10.25, ease.out)) * 16;
  const outBlur = seg(t, 13.0, 13.42, ease.in) * 22;
  const opacity = seg(t, 9.85, 10.1, ease.soft) * (1 - seg(t, 13.15, 13.42, ease.soft));

  // notification
  const notif = seg(t, 12.22, 12.6, ease.back) * (1 - seg(t, 13.05, 13.3, ease.in));
  const nw = portrait ? 940 : 720;

  const boxX = W / 2 + (portrait ? 0 : 60);
  const shadowK = desc;

  // wrap ellipse in screen space around the box
  const ex = bw * 0.82;
  const ey = bh * 0.28;
  const ecy = boxCY + bh * 0.12;
  const wrapD = `M ${boxX - ex} ${ecy} A ${ex} ${ey} 0 1 0 ${boxX + ex} ${ecy} A ${ex} ${ey} 0 1 0 ${boxX - ex} ${ecy}`;

  return (
    <AbsoluteFill style={{ opacity, filter: inBlur + outBlur > 0.3 ? `blur(${(inBlur + outBlur).toFixed(2)}px)` : undefined }}>
      <AbsoluteFill style={{ transformOrigin: "50% 60%", transform: `translate(${sh.x}px, ${sh.y}px) scale(${S})` }}>
        {/* wall */}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: W,
            height: horizon,
            background: `radial-gradient(ellipse 55% 75% at 30% 20%, rgba(255,170,90,0.22), rgba(0,0,0,0) 60%), repeating-linear-gradient(90deg, #17120E 0 58px, #100C09 58px 61px), #120E0B`,
            filter: "blur(2.5px)",
          }}
        />
        {/* door */}
        <div
          style={{
            position: "absolute",
            left: W / 2 - (portrait ? 230 : 210),
            top: horizon - (portrait ? 760 : 600),
            width: portrait ? 460 : 420,
            height: portrait ? 760 : 600,
            background: "linear-gradient(180deg,#1B2622,#0E1513)",
            boxShadow: "0 0 0 18px #2A2119, 0 0 0 20px #3A2E22",
            filter: "blur(3.5px)",
          }}
        >
          {[0, 1].map((r) =>
            [0, 1].map((c) => (
              <div key={`${r}${c}`} style={{ position: "absolute", left: `${10 + c * 45}%`, top: `${8 + r * 46}%`, width: "35%", height: "38%", boxShadow: "inset 0 0 0 3px rgba(0,0,0,0.5), inset 0 0 0 5px rgba(255,255,255,0.04)" }} />
            )),
          )}
          <div style={{ position: "absolute", right: "9%", top: "52%", width: 22, height: 22, borderRadius: 11, background: "radial-gradient(circle at 35% 35%, #F5D493, #8A6A2A)" }} />
        </div>
        {/* wall lamp */}
        <div style={{ position: "absolute", left: W / 2 - (portrait ? 330 : 330), top: horizon - (portrait ? 560 : 470), width: 34, height: 64, borderRadius: 8, background: "#FFD9A0", boxShadow: "0 0 60px 30px rgba(255,170,80,0.35)", filter: "blur(2px)" }} />

        {/* deck boards (3D plane) */}
        <div style={{ position: "absolute", left: 0, top: horizon, width: W, height: H - horizon, perspective: 900, perspectiveOrigin: `50% 0%`, overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              left: W / 2 - 2000,
              top: 0,
              width: 4000,
              height: 2600,
              transformOrigin: "50% 0",
              transform: "rotateX(76deg)",
              background: `radial-gradient(ellipse 30% 40% at 50% 10%, rgba(255,160,80,0.25), rgba(0,0,0,0) 70%), repeating-linear-gradient(90deg, #3A2718 0 104px, #301F12 104px 118px, #1A110A 118px 122px), #2E1E12`,
            }}
          >
            <svg width={4000} height={2600} style={{ position: "absolute", left: 0, top: 0 }}>
              <LightLine d={straightD(2000 - 122 * 1 + 2, 2600, 2000 - 120 + 2, 300)} start={Math.max(0, floorP - 0.45)} end={Math.max(0.0005, floorP)} width={12} opacity={1 - seg(t, 10.42, 10.55)} glow={1.3} />
            </svg>
          </div>
        </div>

        {/* contact shadow — grows as the box lands */}
        <div
          style={{
            position: "absolute",
            left: boxX - bw * (0.75 + shadowK * 0.1),
            top: restY + bh / 2 + 8,
            width: bw * (1.5 + shadowK * 0.2),
            height: 70 * u,
            borderRadius: "50%",
            background: "radial-gradient(ellipse, rgba(0,0,0,0.85), rgba(0,0,0,0) 70%)",
            opacity: 0.25 + shadowK * 0.7,
            filter: `blur(${lerp(28, 10, shadowK)}px)`,
          }}
        />

        {/* dust on touchdown */}
        {landed && t < 12.9 &&
          Array.from({ length: 14 }).map((_, i) => {
            const dt = t - B.boxLand;
            const side = i % 2 ? 1 : -1;
            const sp = 120 + ((i * 53) % 90);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: boxX + side * (bw * 0.5 + sp * (1 - Math.exp(-dt * 4))) - 20,
                  top: restY + bh / 2 - 10 - ((i * 17) % 40) * (1 - Math.exp(-dt * 3)),
                  width: 40 + (i % 3) * 20,
                  height: 26,
                  borderRadius: "50%",
                  background: "rgba(220,190,150,0.25)",
                  filter: "blur(10px)",
                  opacity: Math.exp(-dt * 2.6),
                }}
              />
            );
          })}

        {/* the box */}
        <div style={{ position: "absolute", left: boxX, top: boxCY, width: 0, height: 0, perspective: 1700 }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              transformStyle: "preserve-3d",
              transform: `translateY(${(bh / 2) * squash}px) rotateX(${rotX}deg) rotateY(${rotY}deg) scale3d(${1 + squash * 0.6}, ${1 - squash}, 1)`,
            }}
          >
            {/* top */}
            <Face w={bw} h={bd} transform={`rotateX(90deg) translateZ(${bh / 2}px)`} bg={kraft("#C99A63", "#E2B985")}>
              <div style={{ position: "absolute", left: bw / 2 - 40 * u, top: 0, width: 80 * u, height: bd, background: "linear-gradient(90deg, rgba(210,165,105,0.95), rgba(235,200,150,0.9) 40%, rgba(200,155,95,0.95))", boxShadow: "0 0 6px rgba(0,0,0,0.2)" }} />
              <div style={{ position: "absolute", left: 0, top: bd / 2 - 1, width: bw, height: 2, background: "rgba(90,50,20,0.35)" }} />
            </Face>
            {/* front */}
            <Face w={bw} h={bh} transform={`translateZ(${bd / 2}px)`} bg={kraft("#B9834D", "#D7A46C")}>
              <div style={{ position: "absolute", left: bw / 2 - 40 * u, top: 0, width: 80 * u, height: 64 * u, background: "linear-gradient(180deg, rgba(225,185,130,0.95), rgba(205,160,100,0.9))", boxShadow: "0 2px 4px rgba(0,0,0,0.18)" }} />
              <div style={{ position: "absolute", left: "12%", top: "62%", width: 90, height: 60, borderRadius: "50%", background: "radial-gradient(rgba(80,40,10,0.18), rgba(0,0,0,0) 70%)" }} />
              <svg width={bw} height={bh} viewBox={`0 0 ${bw} ${bh}`} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
                <LightLine
                  d={arcD(bw * 0.22, bh * 0.5, bw * 0.79, bh * 0.47, bh * 0.15)}
                  start={0}
                  end={Math.max(0.0005, smileP)}
                  width={bh * 0.038}
                  heat={heat}
                  ink={C.ink}
                  arrow={seg(t, 10.74, B.smileLand + 0.05)}
                  head={heat}
                  glow={1.1}
                />
              </svg>
            </Face>
            {/* right */}
            <Face w={bd} h={bh} transform={`rotateY(90deg) translateZ(${bw / 2}px)`} bg={kraft("#9E6C3D", "#B98552")} shade={0.18} />
            {/* left (mostly hidden) */}
            <Face w={bd} h={bh} transform={`rotateY(-90deg) translateZ(${bw / 2}px)`} bg={kraft("#9E6C3D", "#B98552")} shade={0.35} />
          </div>
        </div>

        {/* the line wraps the box once (screen space) */}
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
          {wrapP > 0 && wrapP < 1 && (
            <LightLine d={wrapD} start={Math.max(0, wrapP - 0.38)} end={wrapP} width={9} glow={1.3} opacity={1 - seg(t, 10.62, 10.74)} />
          )}
        </svg>
      </AbsoluteFill>

      {/* notification */}
      {notif > 0.001 && (
        <div
          style={{
            position: "absolute",
            left: (W - nw) / 2,
            top: (portrait ? 120 : 60) + (1 - notif) * -160,
            width: nw,
            padding: portrait ? "26px 30px" : "20px 24px",
            borderRadius: 34,
            background: "rgba(40,40,44,0.62)",
            backdropFilter: "blur(24px)",
            boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.12), 0 20px 50px rgba(0,0,0,0.45)",
            display: "flex",
            gap: 20,
            alignItems: "center",
            fontFamily: FONT,
            color: "#fff",
            opacity: Math.min(1, notif * 1.5),
          }}
        >
          <div style={{ width: portrait ? 84 : 64, height: portrait ? 84 : 64, borderRadius: portrait ? 20 : 15, background: "linear-gradient(160deg,#FFB547,#FF9900)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="60%" height="60%" viewBox="0 0 24 24" fill="none" stroke="#2A1A0F" strokeWidth="1.8" strokeLinejoin="round">
              <path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z" />
              <path d="M3 7.5L12 12l9-4.5M12 12v9" />
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: portrait ? 24 : 18, opacity: 0.6 }}>
              <span>ORDERS</span>
              <span>now</span>
            </div>
            <div style={{ fontSize: portrait ? 34 : 26, fontWeight: 700, marginTop: 2 }}>Delivered</div>
            <div style={{ fontSize: portrait ? 26 : 20, opacity: 0.85, marginTop: 2 }}>Your package was left at the front door.</div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};
