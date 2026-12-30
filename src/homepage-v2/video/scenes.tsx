/**
 * Homepage video v2 scenes. One component per story beat; every movement is frame-driven and deterministic.
 * Visual language (HOMEPAGE_VIDEO_V2_SCRIPT.md §6): cards pop in with a spring, good = green check + sparkle, problems = red/amber + shake,
 * "not measured" = grey dashed card with a turning hourglass (never a 0 or an empty dial).
 */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Bar, Beat, Card, Tone as StoryTone } from "../engine/story";
import type { Level } from "../engine/levels";
import { Confetti, LogoBuild, PopCard, Shine } from "../../report/promo/fx";
import { backOut, easeIn, easeInOut, easeOut, pop, prog, pulse, shake } from "../../report/promo/motion";
import { FONT, INK, type Tone, toneColor } from "../../report/promo/theme";
import { at, type SceneSpec } from "./timeline";


const GREY = "#7C88AE";
/** true in the 9:16 (vertical) format: scenes stack instead of sitting side by side. */
const useV = () => { const { width, height } = useVideoConfig(); return height > width; };
const tone = (t: StoryTone): Tone => (t === "okay" ? "warn" : t);
const levelTone = (l: Level | null): Tone => (l === "good" ? "good" : l === "okay" ? "warn" : l === "poor" ? "bad" : "neutral");
const fmt = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K` : Math.round(n).toLocaleString("en-US"));

// ── icons ────────────────────────────────────────────────────────────────────────────────────────────────────────
const Check: React.FC<{ size: number; color?: string; draw?: number }> = ({ size, color = "#04130C", draw = 1 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke={color} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={22} strokeDashoffset={22 * (1 - draw)} /></svg>
);
const Cross: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" stroke="#2A0710" strokeWidth={3.2} strokeLinecap="round" /></svg>
);
const Bang: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 5v9" stroke="#2A1A02" strokeWidth={3.4} strokeLinecap="round" /><circle cx={12} cy={18.5} r={1.9} fill="#2A1A02" /></svg>
);
export const Hourglass: React.FC<{ size: number; spin: number }> = ({ size, spin }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${spin}deg)` }}>
    <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" fill="none" stroke={GREY} strokeWidth={1.8} strokeLinecap="round" />
    <path d="M9.5 18.5h5l-2.5-2.5z" fill={GREY} />
  </svg>
);
const Star: React.FC<{ size: number; fill: number }> = ({ size, fill }) => {
  const id = `st${Math.round(fill * 100)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <defs><linearGradient id={id}><stop offset={fill} stopColor="#FBBF24" /><stop offset={fill} stopColor="rgba(255,255,255,0.16)" /></linearGradient></defs>
      <path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z" fill={`url(#${id})`} />
    </svg>
  );
};

/** Round badge with an icon; pops with overshoot. */
const IconBadge: React.FC<{ kind: "good" | "bad" | "warn"; size: number; at: number }> = ({ kind, size, at: a }) => {
  const f = useCurrentFrame();
  const s = pop(f, a, { damping: 9 });
  const c = toneColor(kind);
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: c, display: "grid", placeItems: "center", transform: `scale(${s}) rotate(${(1 - s) * -60}deg)`, boxShadow: `0 0 ${30 * s}px ${c}66`, flex: "none" }}>
      {kind === "good" ? <Check size={size * 0.62} draw={prog(f, a + 4, 10)} /> : kind === "bad" ? <Cross size={size * 0.6} /> : <Bang size={size * 0.62} />}
    </div>
  );
};

/** Small heading pill at the top of a scene. */
export const Kicker: React.FC<{ text: string; color?: string; at?: number }> = ({ text, color = INK.blue, at: a = 2 }) => {
  const f = useCurrentFrame();
  const p = prog(f, a, 14, backOut);
  const v = useV();
  return (
    <div style={{ position: "absolute", top: v ? 150 : 64, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ padding: "14px 40px", borderRadius: 999, border: `3px solid ${color}`, color, fontFamily: FONT, fontWeight: 800, fontSize: 40, letterSpacing: 5, textTransform: "uppercase", transform: `translateY(${(1 - p) * -40}px)`, opacity: Math.min(1, p * 1.5), background: "rgba(8,9,12,0.7)" }}>{text}</div>
    </div>
  );
};

const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const v = useV();
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: INK.white }}>
      <div style={{ position: "absolute", left: v ? 60 : 110, right: v ? 60 : 110, top: v ? 270 : 170, bottom: v ? 360 : 170, display: "flex", flexDirection: v ? "column" : "row", alignItems: "center", justifyContent: "center", gap: v ? 36 : 48 }}>{children}</div>
    </AbsoluteFill>
  );
};

// ── HOOK: a browser bar types the domain, a scan sweeps, then the headline lands ──────────────────────────────────────
const Hook: React.FC<{ b: Extract<Beat, { kind: "hook" }>; s: SceneSpec }> = ({ b, s }) => {
  const f = useCurrentFrame();
  const typed = Math.max(0, Math.min(b.domain.length, Math.floor((f - at.hookType) / at.hookTypePerChar) + 1));
  const headAt = s.lines[1]?.at ?? 45;
  const scanEnd = headAt - 4;
  const scan = prog(f, at.hookType + b.domain.length * at.hookTypePerChar, Math.max(8, scanEnd - at.hookType - b.domain.length * at.hookTypePerChar), easeInOut);
  const lift = prog(f, headAt - 8, 16, easeInOut);
  const barIn = pop(f, 0, { damping: 13 });
  const words = b.headline.split(" ");
  const c = toneColor(tone(b.tone));
  const v = useV();
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: INK.white }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: interpolate(lift, [0, 1], v ? [720, 330] : [400, 150]), display: "flex", justifyContent: "center", transform: `scale(${(0.75 + 0.25 * barIn) * (1 - 0.18 * lift)})`, opacity: Math.min(1, barIn * 2) }}>
        <div style={{ width: v ? 960 : 1180, borderRadius: 30, background: "rgba(255,255,255,0.09)", border: "2px solid rgba(255,255,255,0.16)", padding: "26px 34px", boxShadow: "0 30px 80px rgba(0,0,0,0.35)", position: "relative", overflow: "hidden" }}>
          <div style={{ display: "flex", gap: 12, marginBottom: 22 }}>{["#FF6B85", "#FBBF24", "#34D399"].map((col) => <div key={col} style={{ width: 18, height: 18, borderRadius: "50%", background: col }} />)}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 20, background: "rgba(0,0,0,0.55)", borderRadius: 20, padding: "20px 28px", fontSize: 58, fontWeight: 800 }}>
            <svg width={40} height={40} viewBox="0 0 24 24"><rect x={5} y={10} width={14} height={11} rx={2.5} fill={INK.good} /><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke={INK.good} strokeWidth={2.4} /></svg>
            <span>{b.domain.slice(0, typed)}</span>
            <span style={{ width: 5, height: 60, background: INK.white, opacity: Math.floor(f / 8) % 2 ? 0.2 : 1, marginLeft: -12 }} />
          </div>
          <div style={{ marginTop: 22, height: 12, borderRadius: 6, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
            <div style={{ width: `${scan * 100}%`, height: "100%", borderRadius: 6, background: `linear-gradient(90deg, ${INK.blue}, ${INK.good})` }} />
          </div>
          <div style={{ marginTop: 14, fontSize: 30, fontWeight: 600, color: INK.mute }}>{scan < 1 ? `${b.ui?.scanning ?? "Scanning homepage…"} ${Math.round(scan * 100)}%` : (b.ui?.scanned ?? "Scan complete")}</div>
          <Shine at={scanEnd} radius={30} />
        </div>
      </div>
      {/* headline: word-by-word pop */}
      <div style={{ position: "absolute", left: v ? 60 : 140, right: v ? 60 : 140, top: v ? 820 : 520, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 24px", fontSize: v ? 96 : 84, fontWeight: 800, lineHeight: 1.18, textAlign: "center" }}>
        {words.map((w, i) => {
          const p = pop(f, headAt + i * 2, { damping: 12 });
          const key = i >= words.length - Math.ceil(words.length / 2.5);
          return <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - p) * 60}px) scale(${0.6 + 0.4 * p})`, opacity: Math.min(1, p * 2), color: key && b.tone !== "neutral" ? c : INK.white }}>{w}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── SCORE: ring counts up, area bars grow (grey dashed "Not measured" for missing areas) ─────────────────────────────
const Ring: React.FC<{ value: number; size: number; color: string; word: string; unit?: string }> = ({ value, size, color, word, unit = "out of 100" }) => {
  const f = useCurrentFrame();
  const s = pop(f, 0, { damping: 14 });
  const p = prog(f, at.scoreRing, at.scoreRingDur, easeOut);
  const done = prog(f, at.scoreRing + at.scoreRingDur, 14, backOut);
  const r = size * 0.42, len = 2 * Math.PI * r;
  return (
    <div style={{ position: "relative", width: size, height: size, transform: `scale(${(0.7 + 0.3 * s) * (1 + 0.05 * pulse(f, at.scoreRing + at.scoreRingDur, 20))})`, flex: "none" }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={size * 0.075} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={size * 0.075} strokeLinecap="round" strokeDasharray={`${len * (value / 100) * p} ${len}`} style={{ filter: `drop-shadow(0 0 ${18 * p}px ${color})` }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: size * 0.34, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{Math.round(value * p)}</div>
        <div style={{ fontSize: size * 0.07, fontWeight: 600, color: INK.mute, marginTop: 6 }}>{unit}</div>
        <div style={{ marginTop: 16, padding: "8px 24px", borderRadius: 999, background: color, color: "#05060A", fontSize: size * 0.065, fontWeight: 800, transform: `scale(${done})`, opacity: done > 0 ? 1 : 0 }}>{word}</div>
      </div>
    </div>
  );
};

const AreaBar: React.FC<{ bar: Bar; i: number }> = ({ bar, i }) => {
  const f = useCurrentFrame();
  const a = at.bar(i);
  const s = prog(f, a, 14, backOut);
  const grow = prog(f, a + 4, 26, easeOut);
  const missing = bar.score === null;
  const c = toneColor(levelTone(bar.level));
  return (
    <div style={{ transform: `translateX(${(1 - s) * 80}px)`, opacity: Math.min(1, s * 2) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", fontSize: 38, fontWeight: 800, marginBottom: 10 }}>
        <span style={{ color: missing ? GREY : INK.white }}>{bar.label}</span>
        {missing ? (
          <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 30, fontWeight: 600, color: GREY }}><Hourglass size={32} spin={Math.floor(f / 20) * 180} />Not measured yet</span>
        ) : <span style={{ color: c, fontVariantNumeric: "tabular-nums" }}>{bar.text ?? Math.round((bar.score as number) * grow)}</span>}
      </div>
      <div style={{ height: 22, borderRadius: 11, background: missing ? "transparent" : "rgba(255,255,255,0.1)", border: missing ? `2px dashed ${GREY}88` : "none", overflow: "hidden" }}>
        {missing ? null : <div style={{ width: `${(bar.score as number) * grow}%`, height: "100%", borderRadius: 11, background: c, boxShadow: `0 0 20px ${c}88` }} />}
      </div>
    </div>
  );
};

const Score: React.FC<{ b: Extract<Beat, { kind: "score" }> }> = ({ b }) => {
  const f = useCurrentFrame();
  const c = toneColor(tone(b.tone));
  const v = useV();
  return (
    <>
      <Kicker text={b.ui?.kicker ?? "Your homepage score"} />
      <Stage>
        <div style={{ transform: `translateX(${shake(f, at.scoreRing + at.scoreRingDur, b.tone === "bad" ? 8 : 0)}px)` }}><Ring value={b.score} size={v ? 540 : 520} color={c} word={b.word} unit={b.ui?.unit} /></div>
        <div style={{ width: v ? 940 : 860, display: "flex", flexDirection: "column", gap: 30 }}>{b.bars.map((bar, i) => <AreaBar key={bar.label} bar={bar} i={i} />)}</div>
      </Stage>
    </>
  );
};

// ── WINS / PROBLEMS: pop cards ───────────────────────────────────────────────────────────────────────────────────────
const WinCard: React.FC<{ card: Card; a: number; w: number }> = ({ card, a, w }) => {
  const f = useCurrentFrame();
  const n = prog(f, a + 6, 26, easeOut);
  const v = useV();
  return (
    <PopCard at={a} w={w} tone="good" glowAt={a + 10} pad={60}>
      <div style={{ display: "flex", flexDirection: "column", gap: 30, minHeight: v ? 280 : 400 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <IconBadge kind="good" size={150} at={a + 3} />
          {card.stat !== undefined ? <div style={{ fontSize: 150, fontWeight: 800, color: INK.good, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{Math.round(card.stat * n)}<span style={{ fontSize: 50, color: INK.mute }}>/100</span></div> : null}
        </div>
        <div style={{ marginTop: "auto", fontSize: 76, fontWeight: 800, lineHeight: 1.08 }}>{card.label}</div>
      </div>
      <Shine at={a + 12} />
    </PopCard>
  );
};

/** Spotlight: the card whose line is playing stays bright; the others step back. */
function spotlight(f: number, s: SceneSpec, i: number, count: number): React.CSSProperties {
  if (count < 2) return {};
  let active = 0;
  s.lines.forEach((l, k) => { if (f >= l.at - 4) active = k; });
  const allIn = f >= (s.lines[count - 1]?.at ?? 0) - 4;
  const dim = i === active || !allIn && i > active ? 0 : prog(f, (s.lines[active]?.at ?? 0) - 4, 10, easeInOut);
  const lastLineEnd = s.lines[s.lines.length - 1]?.end ?? 0;
  const back = prog(f, lastLineEnd, 10, easeInOut); // everyone back to full at the end
  const d = dim * (1 - back);
  const up = (i === active ? 1 : 0) * (1 - back) * prog(f, (s.lines[i]?.at ?? 0) + 10, 10, easeOut);
  return { opacity: 1 - 0.55 * d, transform: `scale(${1 - 0.06 * d + 0.04 * up})`, transition: "none" };
}

const Wins: React.FC<{ b: Extract<Beat, { kind: "wins" }>; s: SceneSpec }> = ({ b, s }) => {
  const v = useV();
  return (
    <>
      <Kicker text="What's working" color={INK.good} />
      <Stage>{b.cards.map((c, i) => <SpotWrap key={c.area} s={s} i={i} n={b.cards.length}><WinCard card={c} a={at.card(s, i)} w={v ? 940 : b.cards.length === 1 ? 1100 : 820} /></SpotWrap>)}</Stage>
    </>
  );
};

const ProblemCard: React.FC<{ card: Card; a: number; w: number; n: number }> = ({ card, a, w, n }) => {
  const f = useCurrentFrame();
  const kind = card.tone === "bad" ? "bad" : card.tone === "good" ? "good" : "warn";
  const x = card.tone === "bad" ? shake(f, a + 8, 12, 20) : 0;
  const fix = prog(f, a + 18, 14, backOut);
  const v = useV();
  return (
    <div style={{ transform: `translateX(${x}px)` }}>
      <PopCard at={a} w={w} tone={kind} pad={v ? 52 : 48}>
        <div style={v ? { display: "grid", gridTemplateColumns: "130px 1fr", columnGap: 32, rowGap: 30, alignItems: "center" } : { display: "flex", flexDirection: "column", gap: 30, minHeight: n === 3 ? 480 : 420 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 20, gridColumn: v ? "1 / span 2" : undefined }}>
            <IconBadge kind={kind} size={130} at={a + 3} />
            {card.badge ? <div style={{ padding: "10px 22px", borderRadius: 999, border: `3px solid ${toneColor(kind)}88`, color: toneColor(kind), fontSize: 26, fontWeight: 800, letterSpacing: 3, opacity: prog(f, a + 10, 10) }}>{card.badge}</div> : null}
          </div>
          <div style={{ gridColumn: v ? "1 / span 2" : undefined, fontSize: v ? 66 : n === 3 ? (card.label.length > 50 ? 46 : 56) : card.label.length > 60 ? 58 : 70, fontWeight: 800, lineHeight: 1.08 }}>{card.label}</div>
          {card.fix ? (
            <div style={{ marginTop: v ? 0 : "auto", gridColumn: v ? "1 / span 2" : undefined, alignSelf: "flex-start", justifySelf: "start", display: "flex", alignItems: "center", gap: 12, padding: "12px 22px", borderRadius: 16, background: "rgba(52,211,153,0.14)", border: `2px solid ${INK.good}66`, color: INK.good, fontSize: v ? 40 : 36, fontWeight: 800, lineHeight: 1.2, transform: `translateY(${(1 - fix) * 30}px)`, opacity: Math.min(1, fix * 1.5) }}>
              <span style={{ fontSize: 28, flex: "none" }}>{card.fixLabel ?? "FIX"}</span><span style={{ color: INK.white, fontWeight: 600 }}>{card.fix}</span>
            </div>
          ) : null}
        </div>
      </PopCard>
    </div>
  );
};

const SpotWrap: React.FC<{ s: SceneSpec; i: number; n: number; children: React.ReactNode }> = ({ s, i, n, children }) => {
  const f = useCurrentFrame();
  return <div style={spotlight(f, s, i, n)}>{children}</div>;
};

const Problems: React.FC<{ b: Extract<Beat, { kind: "problems" }>; s: SceneSpec }> = ({ b, s }) => {
  const n = b.cards.length;
  const v = useV();
  return (
    <>
      <Kicker text={b.ui?.kicker ?? (n === 1 ? "Fix this first" : `Fix these ${n} first`)} color={b.ui?.kicker ? INK.blue : INK.bad} />
      <Stage>{b.cards.map((c, i) => <SpotWrap key={c.area} s={s} i={i} n={n}><ProblemCard card={c} a={at.card(s, i)} n={n} w={v ? 960 : n === 3 ? 540 : n === 2 ? 800 : 1100} /></SpotWrap>)}</Stage>
    </>
  );
};

// ── KEYWORDS (none / not measured): a Google page-one mock with the site missing, or a grey "not measured" skeleton ──
const SerpRow: React.FC<{ i: number; at: number; grey?: boolean; v: boolean }> = ({ i, at: a, grey, v }) => {
  const f = useCurrentFrame();
  const s = pop(f, a, { damping: 13 });
  const shimmer = grey ? 0.5 + 0.5 * Math.sin((f - i * 6) / 9) : 1;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, padding: v ? "18px 24px" : "16px 24px", borderRadius: 20, background: "rgba(255,255,255,0.06)", border: "2px solid rgba(255,255,255,0.1)", transform: `translateY(${(1 - s) * 40}px)`, opacity: Math.min(1, s * 2) * (grey ? 0.45 + 0.25 * shimmer : 1) }}>
      <div style={{ width: 64, height: 64, borderRadius: 16, background: grey ? "rgba(124,136,174,0.3)" : "rgba(110,147,255,0.35)", display: "grid", placeItems: "center", fontSize: 30, fontWeight: 800, color: INK.soft, flex: "none" }}>{grey ? "" : `#${i + 1}`}</div>
      <div style={{ flex: 1 }}>
        <div style={{ height: 18, width: `${70 - (i % 3) * 12}%`, borderRadius: 9, background: grey ? "rgba(124,136,174,0.45)" : "rgba(201,211,242,0.45)" }} />
        <div style={{ height: 12, width: `${88 - (i % 2) * 20}%`, borderRadius: 6, background: "rgba(201,211,242,0.18)", marginTop: 12 }} />
      </div>
      {grey ? null : <div style={{ fontSize: 26, fontWeight: 600, color: INK.mute, flex: "none" }}>other site</div>}
    </div>
  );
};

const KeywordsEmpty: React.FC<{ b: Extract<Beat, { kind: "keywords" }>; s: SceneSpec }> = ({ b, s }) => {
  const f = useCurrentFrame();
  const v = useV();
  const none = b.state === "none";
  const slotAt = at.kwRow(4) + 6;
  const slot = pop(f, slotAt, { damping: 10 });
  const fix = pop(f, (s.lines[1]?.at ?? slotAt + 20) - 2, { damping: 12 });
  const big = pop(f, at.kwCounter, { damping: 12 });
  const left = none ? (
    <div style={{ width: v ? 940 : 560, display: "flex", flexDirection: "column", alignItems: v ? "center" : "flex-start", gap: 14, textAlign: v ? "center" : "left" }}>
      <div style={{ fontSize: v ? 220 : 240, fontWeight: 800, lineHeight: 0.9, color: INK.bad, transform: `scale(${0.6 + 0.4 * big}) translateX(${shake(f, at.kwCounter + 10, 10, 18)}px)` }}>0</div>
      <div style={{ fontSize: v ? 50 : 52, fontWeight: 800, lineHeight: 1.15 }}>searches show you<br />on Google's page one</div>
      <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 12, padding: "14px 24px", borderRadius: 18, background: "rgba(52,211,153,0.14)", border: `2px solid ${INK.good}66`, fontSize: 34, fontWeight: 800, color: INK.good, transform: `scale(${fix})`, opacity: Math.min(1, fix * 2), transformOrigin: v ? "center" : "left center" }}>
        <span style={{ fontSize: 26 }}>FIX</span><span style={{ color: INK.white, fontWeight: 600 }}>Build pages for your customers' searches</span>
      </div>
    </div>
  ) : (
    <div style={{ width: v ? 940 : 560, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, textAlign: "center" }}>
      <div style={{ transform: `scale(${big})` }}><Hourglass size={v ? 190 : 210} spin={180 * Math.floor(Math.max(0, f - at.kwCounter) / 30) + 180 * prog(Math.max(0, f - at.kwCounter) % 30, 20, 10, easeInOut)} /></div>
      <div style={{ fontSize: v ? 64 : 62, fontWeight: 800, color: INK.soft }}>Google rankings</div>
      <div style={{ padding: "12px 28px", borderRadius: 999, border: `3px dashed ${GREY}`, fontSize: 38, fontWeight: 800, color: GREY }}>Not measured yet</div>
      <div style={{ fontSize: 32, fontWeight: 600, color: INK.mute, opacity: prog(f, at.kwCounter + 30, 12) }}>Run the audit again to see them</div>
    </div>
  );
  return (
    <>
      <Kicker text={none ? `Google page one${b.location ? ` · ${b.location}` : ""}` : "Google page one"} color={none ? INK.bad : GREY} />
      <Stage>
        {left}
        <div style={{ width: v ? 940 : 1000, display: "flex", flexDirection: "column", gap: v ? 14 : 16 }}>
          {[0, 1, 2, 3, 4].map((i) => <SerpRow key={i} i={i} at={at.kwRow(i)} grey={!none} v={v} />)}
          {none ? (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 18, padding: "20px 24px", borderRadius: 20, border: `3px dashed ${INK.bad}`, background: "rgba(255,107,133,0.1)", color: INK.bad, fontSize: 38, fontWeight: 800, transform: `scale(${0.7 + 0.3 * slot}) translateX(${shake(f, slotAt + 6, 12, 20)}px)`, opacity: Math.min(1, slot * 2) }}>
              <div style={{ width: 54, height: 54, borderRadius: "50%", background: INK.bad, display: "grid", placeItems: "center", flex: "none" }}><Cross size={36} /></div>Your site isn't on page one yet
            </div>
          ) : null}
        </div>
      </Stage>
    </>
  );
};

// ── KEYWORDS: counter + keyword rows with position badges and visit bars ─────────────────────────────────────────────
const Keywords: React.FC<{ b: Extract<Beat, { kind: "keywords" }>; s: SceneSpec }> = ({ b, s }) => (b.state === "data" ? <KeywordsData b={b} /> : <KeywordsEmpty b={b} s={s} />);

const KeywordsData: React.FC<{ b: Extract<Beat, { kind: "keywords" }> }> = ({ b }) => {
  const f = useCurrentFrame();
  const p = prog(f, at.kwCounter, 34, easeOut);
  const maxV = Math.max(1, ...b.rows.map((r) => r.visits ?? 0));
  const chips: { label: string; value: string; color: string }[] = [
    { label: "in the top 3", value: String(b.top3), color: b.top3 ? INK.good : GREY },
    ...(b.visits ? [{ label: "visits / month", value: `~${fmt(b.visits)}`, color: INK.blue }] : []),
  ];
  const v = useV();
  return (
    <>
      <Kicker text={`Google page one${b.location ? ` · ${b.location}` : ""}`} color={INK.blue} />
      <Stage>
        <div style={{ width: v ? 940 : 560, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: v ? 14 : 20 }}>
          <div style={{ fontSize: v ? 190 : 210, fontWeight: 800, lineHeight: 0.95, color: toneColor(tone(b.tone)), fontVariantNumeric: "tabular-nums", transform: `scale(${0.7 + 0.3 * pop(f, at.kwCounter)})`, transformOrigin: "left center" }}>{Math.round(b.count * p)}</div>
          <div style={{ fontSize: 46, fontWeight: 800 }}>{b.count === 1 ? "search shows you" : "searches show you"}<br />on page one</div>
          <div style={{ display: "flex", gap: 18, marginTop: 10 }}>
            {chips.map((c, i) => {
              const s = pop(f, at.kwCounter + 26 + i * 5);
              return <div key={c.label} style={{ padding: "14px 22px", borderRadius: 18, background: "rgba(255,255,255,0.08)", border: `2px solid ${c.color}66`, transform: `scale(${s})` }}><div style={{ fontSize: 44, fontWeight: 800, color: c.color }}>{c.value}</div><div style={{ fontSize: 26, fontWeight: 600, color: INK.mute }}>{c.label}</div></div>;
            })}
          </div>
        </div>
        <div style={{ width: v ? 940 : 1000, display: "flex", flexDirection: "column", gap: v ? 16 : 18 }}>
          {b.rows.map((r, i) => {
            const a = at.kwRow(i);
            const s = pop(f, a, { damping: 12 });
            const g = prog(f, a + 6, 22, easeOut);
            const top3 = r.position !== null && r.position <= 3;
            return (
              <div key={r.keyword} style={{ display: "flex", alignItems: "center", gap: 22, padding: "16px 24px", borderRadius: 22, background: "rgba(255,255,255,0.08)", border: "2px solid rgba(255,255,255,0.12)", transform: `translateX(${(1 - s) * 140}px) scale(${0.85 + 0.15 * s})`, opacity: Math.min(1, s * 2) }}>
                <div style={{ width: 76, height: 76, borderRadius: 20, background: top3 ? INK.good : INK.blue, color: "#05060A", display: "grid", placeItems: "center", fontSize: 38, fontWeight: 800, flex: "none" }}>#{r.position ?? "?"}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 36, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.keyword}</div>
                  <div style={{ marginTop: 10, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.08)" }}><div style={{ width: `${((r.visits ?? 0) / maxV) * 100 * g}%`, height: "100%", borderRadius: 5, background: top3 ? INK.good : INK.blue }} /></div>
                </div>
                <div style={{ width: 150, textAlign: "right", fontSize: 32, fontWeight: 800, color: INK.soft, flex: "none" }}>{r.visits !== null ? `${fmt(r.visits * g)}` : "—"}<div style={{ fontSize: 22, fontWeight: 600, color: INK.mute }}>visits/mo</div></div>
              </div>
            );
          })}
        </div>
      </Stage>
    </>
  );
};

// ── LOCAL: a map, a pin drops, the business card and its stars fill in ───────────────────────────────────────────────
const Local: React.FC<{ b: Extract<Beat, { kind: "local" }>; domain: string }> = ({ b, domain }) => {
  const f = useCurrentFrame();
  const v = useV();
  const drop = prog(f, at.localPin, 14, easeIn);
  const bounce = f >= at.localPin + 14 ? Math.sin(Math.min(1, (f - at.localPin - 14) / 14) * Math.PI) * (1 - Math.min(1, (f - at.localPin - 14) / 14)) * -40 : 0;
  const pinY = interpolate(drop, [0, 1], [-560, 0]) + bounce;
  const ripple = prog(f, at.localPin + 14, 26, easeOut);
  const card = pop(f, at.localPin + 10, { damping: 12 });
  const c = toneColor(tone(b.tone));
  const rating = b.rating ?? 0;
  return (
    <>
      <Kicker text="Your Google Business profile" color={INK.warn} />
      <Stage>
        <div style={{ position: "relative", width: 640, height: 600, borderRadius: 40, overflow: "hidden", background: "linear-gradient(160deg, #161A22, #0A0C11)", border: "2px solid rgba(255,255,255,0.14)", flex: "none" }}>
          <svg width={640} height={600} style={{ position: "absolute", inset: 0 }}>
            {[90, 220, 380, 520].map((y, i) => <path key={`h${i}`} d={`M0 ${y} Q 320 ${y + (i % 2 ? 40 : -30)} 640 ${y + 10}`} stroke="rgba(255,255,255,0.12)" strokeWidth={i === 1 ? 22 : 10} fill="none" />)}
            {[120, 300, 470].map((x, i) => <path key={`v${i}`} d={`M${x} 0 Q ${x + (i % 2 ? -30 : 30)} 300 ${x + 10} 600`} stroke="rgba(255,255,255,0.1)" strokeWidth={i === 1 ? 20 : 9} fill="none" />)}
            <rect x={340} y={400} width={140} height={90} rx={16} fill="rgba(52,211,153,0.15)" />
          </svg>
          <div style={{ position: "absolute", left: 320 - 130 * ripple, top: 340 - 40 * ripple, width: 260 * ripple, height: 80 * ripple, borderRadius: "50%", border: `3px solid ${INK.warn}`, opacity: 1 - ripple }} />
          <div style={{ position: "absolute", left: 320 - 60, top: 200, transform: `translateY(${pinY}px)` }}>
            <svg width={120} height={150} viewBox="0 0 24 30"><path d="M12 0C5.4 0 0 5.2 0 11.7 0 20.5 12 30 12 30s12-9.5 12-18.3C24 5.2 18.6 0 12 0z" fill={INK.bad} /><circle cx={12} cy={11.5} r={4.6} fill="#fff" /></svg>
          </div>
        </div>
        <div style={{ width: v ? 940 : 860, transform: `translateY(${(1 - card) * 80}px) scale(${0.8 + 0.2 * card})`, opacity: Math.min(1, card * 2) }}>
          <div style={{ padding: 52, borderRadius: 36, background: "rgba(255,255,255,0.09)", border: `2px solid ${c}`, position: "relative", overflow: "hidden" }}>
            <div style={{ fontSize: 58, fontWeight: 800, lineHeight: 1.1 }}>{b.name ?? domain}</div>
            {b.category ? <div style={{ fontSize: 34, fontWeight: 600, color: INK.mute, marginTop: 8 }}>{b.category}</div> : null}
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 34 }}>
              {[0, 1, 2, 3, 4].map((i) => {
                const s = pop(f, at.localStar(i), { damping: 9 });
                return <div key={i} style={{ transform: `scale(${s}) rotate(${(1 - s) * 90}deg)` }}><Star size={84} fill={Math.max(0, Math.min(1, rating - i))} /></div>;
              })}
              <div style={{ marginLeft: 18, fontSize: 64, fontWeight: 800, opacity: prog(f, at.localStar(4) + 4, 10) }}>{b.rating !== null ? (Number.isInteger(rating) ? rating.toFixed(1) : rating.toFixed(1)) : "—"}</div>
            </div>
            <div style={{ marginTop: 26, display: "inline-flex", gap: 14, alignItems: "center", padding: "12px 24px", borderRadius: 16, background: b.reviews < 5 ? "rgba(251,191,36,0.15)" : "rgba(52,211,153,0.14)", color: b.reviews < 5 ? INK.warn : INK.good, fontSize: 34, fontWeight: 800, opacity: prog(f, at.localStar(4) + 10, 12) }}>
              {b.reviews < 5 ? `Only ${b.reviews} ${b.reviews === 1 ? "review" : "reviews"}` : `${b.reviews.toLocaleString("en-US")} reviews`}
            </div>
            <Shine at={at.localStar(4) + 8} />
          </div>
        </div>
      </Stage>
    </>
  );
};

// ── QUICK FIXES: a checklist that ticks itself off ───────────────────────────────────────────────────────────────────
const QuickFix: React.FC<{ b: Extract<Beat, { kind: "quickfix" }>; s: SceneSpec }> = ({ b, s }) => {
  const f = useCurrentFrame();
  const v = useV();
  return (
    <>
      <Kicker text={b.ui?.kicker ?? `${b.items.length} quick wins`} color={INK.good} />
      <Stage>
        <div style={{ width: v ? 960 : 1450, display: "flex", flexDirection: "column", gap: 28 }}>
          {b.items.map((it, i) => {
            const a = at.listItem(s, i);
            const p = pop(f, a, { damping: 13 });
            const ticks = b.ui?.done ? b.ui.done[i] === true : true;
            const tag = b.ui?.tags?.[i] ?? null;
            const tick = ticks ? prog(f, a + 6, 10, backOut) : 0;
            const strike = ticks ? prog(f, a + 12, 12, easeOut) : 0;
            return (
              <div key={it} style={{ display: "flex", alignItems: "center", gap: 36, padding: v ? "40px 40px" : "28px 40px", borderRadius: 30, background: "rgba(255,255,255,0.08)", border: `2px solid ${tick > 0.5 ? `${INK.good}88` : "rgba(255,255,255,0.12)"}`, transform: `translateX(${(1 - p) * -160}px)`, opacity: Math.min(1, p * 2) }}>
                <div style={{ width: 84, height: 84, borderRadius: 22, border: `5px solid ${ticks ? INK.good : tag ? GREY : INK.blue}`, background: tick > 0 ? INK.good : "transparent", display: "grid", placeItems: "center", transform: `scale(${1 + 0.25 * Math.sin(tick * Math.PI)})`, flex: "none" }}>
                  {tick > 0 ? <Check size={62} draw={tick} /> : null}
                </div>
                <div style={{ position: "relative", fontSize: v ? 56 : 60, fontWeight: 800, lineHeight: 1.15 }}>
                  {it}
                  <div style={{ position: "absolute", left: 0, top: "54%", height: 4, width: `${strike * 100}%`, background: `${INK.good}AA`, borderRadius: 2 }} />
                </div>
                {tag ? <div style={{ marginLeft: "auto", fontSize: 30, fontWeight: 800, letterSpacing: 3, color: GREY, flex: "none" }}>{tag}</div> : null}
              </div>
            );
          })}
        </div>
      </Stage>
    </>
  );
};

// ── NOT MEASURED: grey dashed cards with a turning hourglass ─────────────────────────────────────────────────────────
const NotMeasured: React.FC<{ b: Extract<Beat, { kind: "notMeasured" }>; s: SceneSpec }> = ({ b, s }) => {
  const f = useCurrentFrame();
  const v = useV();
  const n = b.items.length;
  return (
    <>
      <Kicker text="Not measured yet" color={GREY} />
      <Stage>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 36, width: v ? 960 : undefined }}>
        {b.items.map((it, i) => {
          const a = at.listItem(s, i) - 10;
          const p = pop(f, a, { damping: 14 });
          const spin = 180 * Math.floor(Math.max(0, f - a) / 24) + 180 * prog((f - a) % 24, 16, 8, easeInOut);
          return (
            <div key={it} style={{ width: v ? 460 : n >= 4 ? 390 : 560, padding: v ? "90px 36px" : "60px 36px", borderRadius: 32, border: `3px dashed ${GREY}`, background: "rgba(124,136,174,0.08)", display: "flex", flexDirection: "column", alignItems: "center", gap: 26, transform: `scale(${0.7 + 0.3 * p}) translateY(${(1 - p) * 60}px)`, opacity: Math.min(1, p * 2) }}>
              <Hourglass size={150} spin={spin} />
              <div style={{ fontSize: n >= 4 ? 46 : 56, fontWeight: 800, textAlign: "center", color: INK.soft, lineHeight: 1.1 }}>{it}</div>
              <div style={{ fontSize: 32, fontWeight: 600, color: GREY }}>Run the audit again</div>
            </div>
          );
        })}
        </div>
      </Stage>
    </>
  );
};

// ── CTA: "this was just your homepage" counters, then the logo and the URL ───────────────────────────────────────────
const Cta: React.FC<{ b: Extract<Beat, { kind: "cta" }>; s: SceneSpec }> = ({ b, s }) => {
  const f = useCurrentFrame();
  const v = useV();
  const logoAt = at.ctaLogo(s);
  const out = prog(f, logoAt - 10, 12, easeIn);
  const tiles = b.ui?.tiles
    ? b.ui.tiles.map((t) => ({ n: t.n, label: t.label, c: t.tone === "blue" ? INK.blue : toneColor(t.tone), plain: true }))
    : [
      ...(b.moreIssues ? [{ n: b.moreIssues, label: "more issues found", c: INK.bad, plain: false }] : []),
      ...(b.morePages ? [{ n: b.morePages, label: "more pages to check", c: INK.blue, plain: false }] : []),
    ];
  const btn = pop(f, logoAt + 22, { damping: 10 });
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: INK.white }}>
      {out < 1 ? (
        <div style={{ position: "absolute", inset: 0, opacity: 1 - out, transform: `scale(${1 - 0.15 * out})` }}>
          <Kicker text={b.ui?.kicker ?? "This was just your homepage"} />
          <Stage>
            {tiles.length ? tiles.map((t, i) => {
              const p = prog(f, at.ctaCount + i * 6, 34, easeOut);
              const s2 = pop(f, at.ctaCount + i * 6);
              return (
                <div key={t.label} style={{ width: v ? 900 : 720, padding: 60, borderRadius: 36, background: "rgba(255,255,255,0.08)", border: `2px solid ${t.c}88`, textAlign: "center", transform: `scale(${0.7 + 0.3 * s2})`, opacity: Math.min(1, s2 * 2) }}>
                  <div style={{ fontSize: 230, fontWeight: 800, color: t.c, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{t.plain ? "" : "+"}{Math.round(t.n * p)}</div>
                  <div style={{ fontSize: 56, fontWeight: 800, marginTop: 14 }}>{t.label}</div>
                </div>
              );
            }) : <div style={{ fontSize: 90, fontWeight: 800, textAlign: "center" }}>Every page.<br />Every issue.</div>}
          </Stage>
        </div>
      ) : null}
      {f >= logoAt - 2 ? (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 50, paddingBottom: 120 }}>
          <LogoBuild at={logoAt} width={v ? 820 : 760} shineAt={logoAt + 26} />
          <div style={{ padding: "26px 60px", borderRadius: 999, background: INK.good, color: "#04130C", fontSize: v ? 44 : 56, fontWeight: 800, textAlign: "center", transform: `scale(${btn * (1 + 0.04 * Math.sin(Math.max(0, f - logoAt - 30) / 5))})`, boxShadow: `0 0 ${40 + 20 * Math.sin(f / 6)}px ${INK.good}66` }}>{b.ui?.button ?? "Get your full audit · odito.com"}</div>
          <Confetti at={logoAt + 22} x={v ? 540 : 960} y={620} n={50} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const SceneBody: React.FC<{ s: SceneSpec; domain: string }> = ({ s, domain }) => {
  const b = s.beat;
  switch (b.kind) {
    case "hook": return <Hook b={b} s={s} />;
    case "score": return <Score b={b} />;
    case "wins": return <Wins b={b} s={s} />;
    case "problems": return <Problems b={b} s={s} />;
    case "keywords": return <Keywords b={b} s={s} />;
    case "local": return <Local b={b} domain={domain} />;
    case "quickfix": return <QuickFix b={b} s={s} />;
    case "notMeasured": return <NotMeasured b={b} s={s} />;
    case "cta": return <Cta b={b} s={s} />;
  }
};

