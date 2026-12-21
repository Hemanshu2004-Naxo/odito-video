/**
 * Effects library for the promo report video. Each effect is frame-driven (useCurrentFrame), deterministic, and
 * meant to explain the data or guide the eye. Pop-ups/callouts, polish, mockups, cursor, confetti, gauges, logo.
 */
import React from "react";
import { AbsoluteFill, Img, interpolate, random, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BG, FONT, INK, MARK, type Tone, toneColor, toneIcon } from "./theme";
import { backInOut, backOut, easeIn, easeInOut, easeOut, motionBlur, pop, prog, pulse } from "./motion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ── Background: animated gradient, 3 parallax layers, soft grain ──────────────────────────────────────────────────────
/** `cuts`: frames where scenes change. Each cut kicks the layers sideways by different amounts (parallax). */
export const Background: React.FC<{ cuts: number[] }> = ({ cuts }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const kick = cuts.reduce((s, c, i) => s + prog(f, c - 6, 16, easeInOut) * (i % 2 ? -1 : 1), 0);
  const far = kick * 60 + Math.sin(f / 140) * 40, mid = kick * 160 + Math.sin(f / 90) * 30;
  const gx = 50 + Math.sin(f / 170) * 18, gy = 40 + Math.cos(f / 210) * 14;
  const shapes = [
    { x: 0.12, y: 0.22, r: 180, k: "ring" }, { x: 0.86, y: 0.18, r: 120, k: "square" }, { x: 0.78, y: 0.8, r: 220, k: "ring" },
    { x: 0.2, y: 0.84, r: 90, k: "square" }, { x: 0.5, y: 0.08, r: 60, k: "ring" },
  ];
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at ${gx}% ${gy}%, ${BG.glow} 0%, ${BG.mid} 45%, ${BG.deep} 100%)`, overflow: "hidden" }}>
      {/* far layer: two soft colour blobs */}
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${far}px)` }}>
        <div style={{ position: "absolute", left: width * 0.62, top: height * -0.2, width: 900, height: 900, borderRadius: "50%", background: "radial-gradient(circle, rgba(52,222,151,0.16), transparent 65%)", transform: `translateY(${Math.sin(f / 120) * 30}px)` }} />
        <div style={{ position: "absolute", left: width * -0.15, top: height * 0.45, width: 1000, height: 1000, borderRadius: "50%", background: "radial-gradient(circle, rgba(167,130,242,0.16), transparent 65%)", transform: `translateY(${Math.cos(f / 130) * 30}px)` }} />
      </div>
      {/* mid layer: slow drifting outline shapes */}
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${mid}px)` }}>
        {shapes.map((s, i) => (
          <div key={i} style={{
            position: "absolute", left: s.x * width - s.r, top: s.y * height - s.r + Math.sin(f / (70 + i * 13) + i) * 24, width: s.r * 2, height: s.r * 2,
            border: "2px solid rgba(255,255,255,0.07)", borderRadius: s.k === "ring" ? "50%" : s.r * 0.3, transform: `rotate(${s.k === "square" ? 12 + Math.sin(f / 200 + i) * 6 : 0}deg)`,
          }} />
        ))}
      </div>
      <Grain />
    </AbsoluteFill>
  );
};

/** Film grain: static-frequency noise whose seed changes every 3 frames (10/s, very low opacity: not a flash). */
const Grain: React.FC = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 3) % 6;
  return (
    <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.06, mixBlendMode: "overlay" }}>
      <filter id={`grain${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} stitchTiles="stitch" /></filter>
      <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
    </svg>
  );
};

// ── Pop-in card: spring with overshoot, 3D tilt settling, shadow settles after landing (secondary motion) ────────────
export const PopCard: React.FC<{ at: number; outAt?: number; w?: number | string; tilt?: number; pad?: number; tone?: Tone; glowAt?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, outAt, w, tilt = 10, pad = 48, tone, glowAt, style, children }) => {
  const f = useCurrentFrame();
  const s = pop(f, at);
  const land = prog(f, at + 8, 16, easeOut); // shadow settles after the card lands
  const out = outAt === undefined ? 0 : prog(f, outAt, 8, easeIn);
  const g = glowAt === undefined ? 0 : pulse(f, glowAt, 30);
  const c = tone ? toneColor(tone) : "transparent";
  return (
    <div style={{ perspective: 1400, width: w, ...style }}>
      <div style={{
        transform: `translateY(${(1 - s) * 80 + out * 40}px) scale(${(0.7 + 0.3 * s) * (1 - out * 0.1)}) rotateX(${(1 - s) * tilt}deg) rotateY(${(1 - s) * -tilt * 0.6}deg)`,
        opacity: Math.min(1, s * 2) * (1 - out), padding: pad, borderRadius: 36,
        background: "linear-gradient(160deg, rgba(255,255,255,0.13), rgba(255,255,255,0.05))", border: `2px solid ${tone ? c : "rgba(255,255,255,0.14)"}`,
        boxShadow: `0 ${10 + 30 * land}px ${30 + 50 * land}px rgba(0,0,0,${0.25 + 0.2 * land})${g ? `, 0 0 ${80 * g}px ${c}` : ""}`,
        backdropFilter: "blur(12px)", position: "relative", overflow: "hidden",
      }}>
        {children}
      </div>
    </div>
  );
};

// ── Phone-style notification toast, slides down with motion blur ──────────────────────────────────────────────────────
export const Toast: React.FC<{ at: number; outAt: number; title: string; body: string; tone: Tone; width?: number }> = ({ at, outAt, title, body, tone, width = 760 }) => {
  const f = useCurrentFrame();
  const y = (fr: number) => (1 - prog(fr, at, 14, backOut)) * -260 + prog(fr, outAt, 10, easeIn) * -300;
  const mb = motionBlur(y, f, "y");
  const c = toneColor(tone);
  return (
    <div style={{ width, transform: `translateY(${y(f)}px) ${mb.transform}`, filter: mb.filter, display: "flex", gap: 26, alignItems: "center", padding: "26px 32px", borderRadius: 32, background: "rgba(236,241,255,0.96)", boxShadow: "0 24px 60px rgba(0,0,0,0.4)", fontFamily: FONT }}>
      <div style={{ width: 104, height: 104, borderRadius: 26, background: c, display: "grid", placeItems: "center", color: INK.navy, fontSize: 56, fontWeight: 800, flexShrink: 0 }}>{toneIcon(tone)}</div>
      <div>
        <div style={{ fontSize: 34, fontWeight: 600, color: "#4A5578" }}>{title}</div>
        <div style={{ fontSize: 72, fontWeight: 800, color: INK.navy, lineHeight: 1.15 }}>{body}</div>
      </div>
    </div>
  );
};

// ── Badge / sticker that stamps in with a scale punch + expanding ring ────────────────────────────────────────────────
export const Badge: React.FC<{ at: number; text: string; tone: Tone; size?: number; rotate?: number }> = ({ at, text, tone, size = 200, rotate = -8 }) => {
  const f = useCurrentFrame();
  const t = f - at;
  if (t < 0) return null;
  // stamp: comes down from 1.9× and slams to 1, with a small overshoot below 1 (punch), then settles
  const sc = interpolate(t, [0, 5, 9, 14], [1.9, 0.92, 1.04, 1], { ...clamp, easing: easeOut });
  const ring = prog(f, at + 4, 18, easeOut);
  const c = toneColor(tone);
  return (
    <div style={{ position: "relative", width: size * 1.5, height: size * 1.5, display: "grid", placeItems: "center" }}>
      <div style={{ position: "absolute", width: size * 1.5, height: size * 1.5, borderRadius: "50%", border: `6px solid ${c}`, transform: `scale(${0.6 + ring * 0.8})`, opacity: (1 - ring) * 0.8 }} />
      <div style={{ transform: `scale(${sc}) rotate(${rotate}deg)`, opacity: Math.min(1, t / 3), width: size * 1.3, height: size * 1.3, borderRadius: "50%", background: c, display: "grid", placeItems: "center", boxShadow: `0 20px 50px rgba(0,0,0,0.35), inset 0 0 0 8px rgba(255,255,255,0.35)`, fontFamily: FONT, fontWeight: 800, fontSize: size * 0.62, color: INK.navy, letterSpacing: -size * 0.02 }}>{text}</div>
    </div>
  );
};

// ── Speech-bubble callout pointing at something ───────────────────────────────────────────────────────────────────────
export const Bubble: React.FC<{ at: number; text: string; tone: Tone; point?: "down" | "left" | "up"; size?: number }> = ({ at, text, tone, point = "down", size = 40 }) => {
  const f = useCurrentFrame();
  const s = pop(f, at, { damping: 10, stiffness: 200 });
  const c = toneColor(tone);
  const tail: React.CSSProperties = point === "down" ? { left: "50%", bottom: -18, marginLeft: -18, borderWidth: "20px 18px 0 18px", borderColor: `${c} transparent transparent transparent` }
    : point === "up" ? { left: "50%", top: -18, marginLeft: -18, borderWidth: "0 18px 20px 18px", borderColor: `transparent transparent ${c} transparent` }
    : { left: -18, top: "50%", marginTop: -18, borderWidth: "18px 20px 18px 0", borderColor: `transparent ${c} transparent transparent` };
  const origin = point === "down" ? "50% 120%" : point === "up" ? "50% -20%" : "-10% 50%";
  return (
    <div style={{ position: "relative", display: "inline-block", transform: `scale(${s})`, transformOrigin: origin, opacity: Math.min(1, s * 3) }}>
      <div style={{ background: c, color: INK.navy, fontFamily: FONT, fontWeight: 800, fontSize: size, padding: `${size * 0.4}px ${size * 0.7}px`, borderRadius: size * 0.6, whiteSpace: "nowrap", boxShadow: "0 16px 40px rgba(0,0,0,0.35)" }}>{text}</div>
      <div style={{ position: "absolute", width: 0, height: 0, borderStyle: "solid", ...tail }} />
    </div>
  );
};

// ── Animated cursor with click ripple ─────────────────────────────────────────────────────────────────────────────────
export interface CursorStop { f: number; x: number; y: number }
export const Cursor: React.FC<{ path: CursorStop[]; clicks: number[]; appearAt: number; outAt?: number }> = ({ path, clicks, appearAt, outAt }) => {
  const f = useCurrentFrame();
  if (f < appearAt) return null;
  const pos = (fr: number) => {
    let x = path[0].x, y = path[0].y;
    for (let i = 1; i < path.length; i++) {
      const p = prog(fr, path[i - 1].f, path[i].f - path[i - 1].f, easeInOut);
      if (fr >= path[i - 1].f) { x = path[i - 1].x + (path[i].x - path[i - 1].x) * p; y = path[i - 1].y + (path[i].y - path[i - 1].y) * p; }
    }
    return { x, y };
  };
  const { x, y } = pos(f);
  const press = clicks.reduce((m, c) => Math.max(m, pulse(f, c, 8)), 0);
  const o = Math.min(prog(f, appearAt, 8, easeOut), outAt === undefined ? 1 : 1 - prog(f, outAt, 8, easeIn));
  const v = Math.hypot(x - pos(f - 1).x, y - pos(f - 1).y);
  return (
    <>
      {clicks.map((c) => {
        const r = prog(f, c, 18, easeOut);
        if (f < c || r >= 1) return null;
        const at = pos(c);
        return <div key={c} style={{ position: "absolute", left: at.x - 70, top: at.y - 70, width: 140, height: 140, borderRadius: "50%", border: `5px solid ${INK.white}`, transform: `scale(${0.2 + r})`, opacity: 1 - r }} />;
      })}
      <svg width={64} height={64} viewBox="0 0 24 24" style={{ position: "absolute", left: x - 8, top: y - 4, opacity: o, transform: `scale(${1 - press * 0.18})`, transformOrigin: "8px 4px", filter: `drop-shadow(0 6px 10px rgba(0,0,0,0.45))${v > 25 ? ` blur(${Math.min(4, v / 25)}px)` : ""}` }}>
        <path d="M4 2 L4 19 L8.6 15 L11.6 21.6 L14.6 20.3 L11.7 13.9 L18 13.6 Z" fill={INK.white} stroke={INK.navy} strokeWidth={1.4} strokeLinejoin="round" />
      </svg>
    </>
  );
};

// ── Light sweep / shine across a box ──────────────────────────────────────────────────────────────────────────────────
export const Shine: React.FC<{ at: number; dur?: number; radius?: number }> = ({ at, dur = 22, radius = 36 }) => {
  const f = useCurrentFrame();
  const p = prog(f, at, dur, easeInOut);
  if (p <= 0 || p >= 1) return null;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: radius, pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: "-50%", height: "200%", width: "35%", left: `${-40 + p * 150}%`, transform: "rotate(18deg)", background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)", mixBlendMode: "overlay" }} />
    </div>
  );
};

// ── Confetti burst (ONCE per video, for the biggest win). Deterministic seeded particles with gravity. ────────────────
export const Confetti: React.FC<{ at: number; x: number; y: number; n?: number }> = ({ at, x, y, n = 70 }) => {
  const f = useCurrentFrame();
  const t = (f - at) / 30;
  if (t < 0 || t > 1.8) return null;
  const cols = [MARK.tl, MARK.tr, MARK.bl, MARK.br, INK.warn, INK.white];
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const a = random(`a${i}`) * Math.PI * 2, sp = 600 + random(`s${i}`) * 900;
        const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp - 700;
        const drag = 1 - Math.min(0.6, t * 0.4);
        const px = x + vx * t * drag, py = y + vy * t * drag + 1400 * t * t;
        const rot = random(`r${i}`) * 720 * t + i * 30;
        const o = interpolate(t, [0, 0.05, 1.3, 1.8], [0, 1, 1, 0], clamp);
        const w = 14 + random(`w${i}`) * 12;
        return <div key={i} style={{ position: "absolute", left: px, top: py, width: w, height: w * 0.55, background: cols[i % cols.length], opacity: o, transform: `rotate(${rot}deg) rotateX(${rot * 1.3}deg)`, borderRadius: 3 }} />;
      })}
    </>
  );
};

// ── Circular gauge: arc fills (eased), number counts up in the centre ─────────────────────────────────────────────────
export const Gauge: React.FC<{ at: number; value: number; display: string; tone: Tone; size: number; label: string; shakeX?: number }> = ({ at, value, display, tone, size, label, shakeX = 0 }) => {
  const f = useCurrentFrame();
  const s = pop(f, at, { damping: 12 });
  const p = prog(f, at + 4, 26, easeOut);
  const r = size * 0.4, cx = size / 2, len = 2 * Math.PI * r * 0.75;
  const c = toneColor(tone);
  const shown = p >= 1 ? display : String(Math.round(value * p));
  return (
    <div style={{ width: size, display: "flex", flexDirection: "column", alignItems: "center", transform: `translateX(${shakeX}px) scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 2), fontFamily: FONT }}>
      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(135deg)" }}>
          <circle cx={cx} cy={cx} r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={size * 0.09} strokeDasharray={`${len} ${2 * Math.PI * r}`} strokeLinecap="round" />
          <circle cx={cx} cy={cx} r={r} fill="none" stroke={c} strokeWidth={size * 0.09} strokeDasharray={`${len * (value / 100) * p} ${2 * Math.PI * r}`} strokeLinecap="round" />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", fontSize: size * 0.3, fontWeight: 800, color: INK.white, fontVariantNumeric: "tabular-nums" }}>{shown}</div>
      </div>
      <div style={{ marginTop: 6, fontSize: size * 0.15, fontWeight: 800, color: INK.white, display: "flex", gap: 12, alignItems: "center", whiteSpace: "nowrap" }}>
        <span style={{ color: c }}>{toneIcon(tone)}</span>{label}
      </div>
    </div>
  );
};

// ── Odito logo: the four mark quarters fly in and lock together, then the wordmark rises out of a mask ───────────────
/** Wordmark PNG is 1200×424; the mark sits at x 905–1177, y 130–400 in it. We draw the mark ourselves. */
export const LogoBuild: React.FC<{ at: number; width: number; shineAt?: number }> = ({ at, width, shineAt }) => {
  const f = useCurrentFrame();
  const k = width / 1200, h = 424 * k;
  const mark = { x: 905 * k, y: 130 * k, s: 272 * k };
  const word = prog(f, at + 10, 18, easeOut);
  return (
    <div style={{ position: "relative", width, height: h }}>
      {/* letters only (left 74% of the PNG), rising out of a mask */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 890 * k, height: h, overflow: "hidden" }}>
        <Img src={staticFile("brand/odito-logo-on-dark.png")} style={{ width, height: h, transform: `translateY(${(1 - word) * 105}%)` }} />
      </div>
      <div style={{ position: "absolute", left: mark.x, top: mark.y, width: mark.s, height: mark.s }}>
        <MarkBuild at={at} size={mark.s} />
      </div>
      {shineAt !== undefined ? <Shine at={shineAt} radius={0} dur={24} /> : null}
    </div>
  );
};

/** The mark from four shapes. Each quarter comes from its own corner with anticipation + overshoot, staggered. */
export const MarkBuild: React.FC<{ at: number; size: number }> = ({ at, size }) => {
  const f = useCurrentFrame();
  const q = [
    { c: MARK.tl, dx: -1, dy: -1, path: "M0 0 H98 V58 H74 Q58 58 58 74 V98 H0 Z" },
    { c: MARK.tr, dx: 1, dy: -1, path: "M128 0 H226 V98 H168 V74 Q168 58 152 58 H128 Z" },
    { c: MARK.bl, dx: -1, dy: 1, path: "M0 128 H58 V152 Q58 168 74 168 H98 V226 H0 Z" },
    { c: MARK.br, dx: 1, dy: 1, path: "M168 128 H226 V226 H128 V168 H152 Q168 168 168 152 Z" },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 226 226" style={{ overflow: "visible" }}>
      <defs><clipPath id="markCircle"><circle cx={113} cy={113} r={113} /></clipPath></defs>
      {q.map((p, i) => {
        const s = prog(f, at + i * 3, 16, backInOut);
        const d = (1 - s) * 140;
        return (
          <g key={i} transform={`translate(${p.dx * d} ${p.dy * d}) rotate(${(1 - s) * 40 * p.dx} 113 113)`} opacity={Math.min(1, prog(f, at + i * 3, 6, easeOut) * 1.2)}>
            <g clipPath="url(#markCircle)"><path d={p.path} fill={p.c} /></g>
          </g>
        );
      })}
    </svg>
  );
};

// ── Generic search results card (no third-party logo or colours) ──────────────────────────────────────────────────────
export const SearchCard: React.FC<{ at: number; query: string; domain: string; width: number; highlightAt: number }> = ({ at, query, domain, width, highlightAt }) => {
  const f = useCurrentFrame();
  const y = (1 - prog(f, at, 18, easeOut)) * 500;
  const o = prog(f, at, 10, easeOut);
  const typed = Math.round(query.length * prog(f, at + 6, 16, easeOut));
  const hl = prog(f, highlightAt, 12, easeOut);
  return (
    <div style={{ width, transform: `translateY(${y}px) rotateX(${(1 - o) * 12}deg)`, opacity: o, borderRadius: 34, background: "#F5F7FF", padding: 34, boxShadow: "0 40px 90px rgba(0,0,0,0.45)", fontFamily: FONT }}>
      <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "18px 28px", borderRadius: 60, background: INK.white, border: "2px solid #DCE2F2", fontSize: 34, fontWeight: 600, color: INK.navy }}>
        <svg width={36} height={36} viewBox="0 0 24 24"><circle cx={10} cy={10} r={6.5} stroke="#5B6690" strokeWidth={2.4} fill="none" /><path d="M15 15 L21 21" stroke="#5B6690" strokeWidth={2.4} strokeLinecap="round" /></svg>
        <span>{query.slice(0, typed)}<span style={{ opacity: typed < query.length ? 1 : 0, color: INK.blue }}>|</span></span>
      </div>
      {/* result 1 = this site (real: position 1 for this search). Others are blank placeholders, not invented sites. */}
      <div style={{ marginTop: 26, padding: 24, borderRadius: 22, background: `rgba(52,211,153,${0.18 * hl})`, border: `3px solid rgba(52,211,153,${hl})`, display: "flex", alignItems: "center", gap: 20 }}>
        <div style={{ width: 44, height: 44, borderRadius: 22, background: "#DCE2F2", flexShrink: 0 }} />
        <div style={{ fontSize: 46, fontWeight: 800, color: "#1E3FB8" }}>{domain}</div>
      </div>
      {[0.82, 0.64].map((wd, i) => (
        <div key={i} style={{ marginTop: 22, padding: "0 24px", opacity: 0.8 }}>
          <div style={{ width: `${wd * 40}%`, height: 16, borderRadius: 8, background: "#DCE2F2" }} />
          <div style={{ width: `${wd * 100}%`, height: 24, borderRadius: 10, background: "#E6EAF6", marginTop: 10 }} />
        </div>
      ))}
    </div>
  );
};

// ── Phone mockup frame ────────────────────────────────────────────────────────────────────────────────────────────────
export const Phone: React.FC<{ w: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ w, children, style }) => (
  <div style={{ width: w, height: w * 2.05, borderRadius: w * 0.14, background: "#0A0F24", padding: w * 0.035, boxShadow: "0 50px 100px rgba(0,0,0,0.55), inset 0 0 0 3px rgba(255,255,255,0.14)", ...style }}>
    <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: w * 0.11, background: "#F5F7FF", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: w * 0.03, left: "50%", marginLeft: -w * 0.14, width: w * 0.28, height: w * 0.07, borderRadius: w * 0.04, background: "#0A0F24", zIndex: 2 }} />
      {children}
    </div>
  </div>
);

export const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", ...style }}>{children}</AbsoluteFill>
);

