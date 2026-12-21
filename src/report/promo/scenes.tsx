/**
 * The poster scenes (16:9, 1920×1080). Full screen, no app chrome. Max ~8 words of designed text on screen; key
 * numbers ≥ 160 px, headlines ≥ 72 px. Bottom 190 px are reserved for captions. Timings come from beats.ts.
 */
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { B } from "./beats";
import { Badge, Bubble, Center, Confetti, Cursor, Gauge, LogoBuild, Phone, PopCard, SearchCard, Shine, Toast } from "./fx";
import { backOut, easeIn, easeInOut, easeOut, pop, prog, pulse, shake, stagger } from "./motion";

import type { PromoScene } from "./plan";
import { Kinetic, Rolling } from "./text";
import { FONT, INK, toneColor, toneIcon } from "./theme";

const W = 1920;
/** Lowest y any poster element may reach (captions live below). */
export const CONTENT_BOTTOM = 880;

type Of<K extends PromoScene["id"]> = Extract<PromoScene, { id: K }>;

export const SceneBody: React.FC<{ s: PromoScene; dur: number }> = ({ s, dur }) => {
  switch (s.id) {
    case "intro": return <Intro s={s} />;
    case "brand": return <Brand s={s} />;
    case "visits": return <Visits s={s} />;
    case "lostDeep": return <LostDeep s={s} dur={dur} />;
    case "pageOne": return <PageOne s={s} />;
    case "scores": return <Scores s={s} />;
    case "speed": return <Speed s={s} />;
    case "competitor": return <Competitor s={s} />;
    case "quickWins": return <QuickWins s={s} />;
    case "outro": return <Outro s={s} />;
    case "end": return <End s={s} />;
  }
};

const Top: React.FC<{ y?: number; children: React.ReactNode }> = ({ y = 84, children }) => (
  <div style={{ position: "absolute", top: y, left: 120, right: 120, display: "flex", justifyContent: "center" }}>{children}</div>
);

/** Scale factor for "185K"-style texts so rolling digits count in display units. */
const unitScale = (t: string) => (/K$/.test(t) ? 1e3 : /M$/.test(t) ? 1e6 : 1);

// 1 ── Intro: logo builds from shapes, light sweep, kinetic title ───────────────────────────────────────────────────
const Intro: React.FC<{ s: Of<"intro"> }> = ({ s }) => (
  <Center style={{ paddingBottom: 120 }}>
    <LogoBuild at={B.intro.logo} width={520} shineAt={B.intro.shine} />
    <div style={{ marginTop: 70, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
      <Kinetic text={s.name} at={B.intro.name} size={118} />
      <Kinetic text={s.headline} at={B.intro.sub} size={64} weight={600} color={INK.soft} gapMs={70} highlight={{ word: 3, color: "rgba(110,147,255,0.6)", at: B.intro.mark }} />
    </div>
  </Center>
);

// 2 ── #1 for your own name: search card slides up, "#1" stamps in, green glow, the video's ONLY confetti ──────────
const Brand: React.FC<{ s: Of<"brand"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const g = pulse(f, B.brand.stamp + 2, 40);
  const cardX = 330, cardY = 300, cardW = 1000, badgeX = cardX + cardW, badgeY = cardY + 40;
  return (
    <AbsoluteFill>
      <Top><Kinetic text={s.headline} at={B.brand.head} size={88} highlight={{ word: 0, color: "rgba(52,211,153,0.55)", at: B.brand.stamp }} /></Top>
      <div style={{ position: "absolute", left: cardX, top: cardY, borderRadius: 34, boxShadow: g ? `0 0 ${90 * g}px rgba(52,211,153,${0.7 * g})` : undefined }}>
        <SearchCard at={B.brand.card} query={s.query} domain={s.domain} width={cardW} highlightAt={B.brand.hl} />
      </div>
      <div style={{ position: "absolute", left: badgeX - 128, top: badgeY - 128 }}><Badge at={B.brand.stamp} text="#1" tone="good" size={170} /></div>
      <Confetti at={B.brand.stamp} x={badgeX} y={badgeY} />
    </AbsoluteFill>
  );
};

// 3 ── Visits down: phone-style toast, line draws and falls, 185K rolls down to 81.2K, red pulse ───────────────────
const Visits: React.FC<{ s: Of<"visits"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const cw = 1000, ch = 420, x0 = 150, y0 = 370;
  const max = Math.max(...s.series) * 1.12;
  const pts = s.series.map((v, i) => [(i / (s.series.length - 1)) * cw, ch - (v / max) * ch] as const);
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  const p = prog(f, B.visits.draw, B.visits.drawDur, easeInOut);
  // running dot at the drawn length
  let left = p * total, k = 0;
  while (k < segs.length - 1 && left > segs[k]) { left -= segs[k]; k++; }
  const t = Math.min(1, left / (segs[k] || 1));
  const dot = [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t];
  const d = pts.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ");
  const peakShown = p * (s.series.length - 1) >= s.peakIndex;
  const pk = pts[s.peakIndex];
  const red = pulse(f, B.visits.pulse, 30);
  const sc = unitScale(s.now);
  return (
    <AbsoluteFill>
      <Top y={56}><Toast at={B.visits.toast} outAt={9999} title="Estimated visits" body={`Down ${s.change.replace(/^[−-]/, "")} since ${s.since}`} tone="bad" width={1400} /></Top>
      <svg width={cw + 40} height={ch + 40} style={{ position: "absolute", left: x0 - 20, top: y0 - 20, overflow: "visible" }}>
        <defs><linearGradient id="vfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={INK.blue} stopOpacity={0.35} /><stop offset="1" stopColor={INK.blue} stopOpacity={0} /></linearGradient></defs>
        <g transform="translate(20 20)">
          {[0.25, 0.5, 0.75, 1].map((g) => <line key={g} x1={0} x2={cw} y1={ch * g} y2={ch * g} stroke="rgba(255,255,255,0.08)" strokeWidth={2} />)}
          <path d={`${d} L${cw} ${ch} L0 ${ch} Z`} fill="url(#vfill)" opacity={prog(f, B.visits.draw + B.visits.drawDur - 10, 14, easeOut)} />
          <path d={d} fill="none" stroke={INK.blue} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total * (1 - p)} />
          {p > 0 ? <circle cx={dot[0]} cy={dot[1]} r={14 + 6 * (p >= 1 ? red : 0)} fill={p >= 1 ? INK.bad : INK.white} stroke={INK.navy} strokeWidth={4} /> : null}
        </g>
      </svg>
      {peakShown ? (
        <div style={{ position: "absolute", left: x0 + pk[0] - 90, top: y0 + pk[1] - 96, width: 180, display: "flex", justifyContent: "center" }}>
          <Bubble at={B.visits.draw + Math.round((s.peakIndex / (s.series.length - 1)) * B.visits.drawDur * 0.8)} text={s.peak} tone="neutral" size={38} />
        </div>
      ) : null}
      <div style={{ position: "absolute", left: 1220, width: 600, top: 380, display: "flex", flexDirection: "column", alignItems: "center", textShadow: red ? `0 0 ${60 * red}px rgba(255,107,133,${0.9 * red})` : undefined }}>
        {f < B.visits.count
          ? <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 190, color: INK.white, letterSpacing: -5, lineHeight: 1 }}>{s.peak}</span>
          : <Rolling from={s.peakValue / sc} to={s.nowValue / sc} finalText={s.now} at={B.visits.count} dur={B.visits.countDur} size={190} color={f >= B.visits.count + B.visits.countDur ? INK.bad : INK.white} />}
        <div style={{ marginTop: 18, fontFamily: FONT, fontWeight: 800, fontSize: 52, color: INK.soft, opacity: prog(f, B.visits.count + B.visits.countDur, 10, easeOut) }}>{toneIcon("bad")} now</div>
      </div>
    </AbsoluteFill>
  );
};

// 4 + 5 ── Keywords per Google page (shared layout: the match cut between the two scenes) ───────────────────────────
const BX = 150, BY = 300, BH = 470, GW = 250, BW = 150; // chart origin, bar area height, group width, bar width
const barH = (v: number, max: number) => (v / max) * BH;

const PageBars: React.FC<{ peak: number[]; now: number[]; deep: number; fallAt: number | null; growAt: number | null; hideOthers?: number; nowAll?: boolean }> = ({ peak, now, deep, fallAt, growAt, hideOthers = 0, nowAll }) => {
  const f = useCurrentFrame();
  const max = Math.max(...peak, ...now);
  return (
    <div style={{ position: "absolute", left: BX, top: BY, width: GW * 10, height: BH + 90 }}>
      {peak.map((pv, i) => {
        const grow = growAt === null ? 1 : prog(f, growAt + stagger(i, 100), 16, backOut);
        const fall = nowAll ? 1 : fallAt === null ? 0 : prog(f, fallAt + i * B.lostDeep.fallGap, 18, easeIn);
        const h = barH(pv, max) * grow + (barH(now[i], max) - barH(pv, max)) * fall;
        const isOne = i === 0, isDeep = i + 1 >= deep;
        const col = isOne ? INK.good : isDeep && fall > 0.5 ? INK.bad : INK.blue;
        const gone = i === 0 ? 0 : prog(f, hideOthers + stagger(i, 30), 8, easeIn) * (hideOthers ? 1 : 0);
        return (
          <div key={i} style={{ position: "absolute", left: i * GW + (GW - BW) / 2, bottom: 90, width: BW, height: BH, opacity: 1 - gone, transform: `translateY(${gone * 80}px)` }}>
            {/* ghost outline at the peak height (what was there) */}
            <div style={{ position: "absolute", bottom: 0, width: BW, height: barH(pv, max) * grow, border: "3px dashed rgba(255,255,255,0.28)", borderRadius: 14, opacity: fall }} />
            <div style={{ position: "absolute", bottom: 0, width: BW, height: Math.max(6, h), background: col, borderRadius: 14, boxShadow: isOne ? `0 0 30px rgba(52,211,153,0.35)` : undefined }} />
            {isDeep && fall >= 1 ? <div style={{ position: "absolute", bottom: Math.max(6, h) + 14, width: BW, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 40, color: INK.bad }}>▼</div> : null}
            <div style={{ position: "absolute", bottom: -70, width: BW, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 46, color: isOne ? INK.good : INK.soft }}>{i + 1}</div>
          </div>
        );
      })}
    </div>
  );
};

const LostDeep: React.FC<{ s: Of<"lostDeep">; dur: number }> = ({ s, dur }) => {
  const f = useCurrentFrame();
  const span = GW * 10 + BX * 2 - W; // how far the camera must travel to see page 10
  const pan = -span * prog(f, B.lostDeep.panIn, dur - B.lostDeep.panIn - B.lostDeep.panOut - 6, easeInOut) + span * prog(f, dur - B.lostDeep.panOut, B.lostDeep.panOut - 2, easeInOut);
  const bubbleX = BX + GW * ((s.page - 1 + 10) / 2) + GW / 2 - 140;
  return (
    <AbsoluteFill>
      <Top><Kinetic text={s.headline} at={0} size={84} highlight={{ word: 4, color: "rgba(255,107,133,0.5)", at: B.lostDeep.fall + 10 }} /></Top>
      <div style={{ position: "absolute", inset: 0, transform: `translateX(${pan}px)` }}>
        <PageBars peak={s.peakPerPage} now={s.nowPerPage} deep={s.page} fallAt={B.lostDeep.fall} growAt={B.lostDeep.grow} />
        <div style={{ position: "absolute", left: bubbleX, top: BY - 10, width: 280, display: "flex", justifyContent: "center" }}>
          <Bubble at={B.lostDeep.bubble} text={s.lostShare} tone="bad" size={54} />
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: BY + BH + 100, textAlign: "center", fontFamily: FONT, fontWeight: 600, fontSize: 40, color: INK.mute, opacity: prog(f, 10, 12, easeOut) }}>Google page</div>
    </AbsoluteFill>
  );
};

const PageOne: React.FC<{ s: Of<"pageOne"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const rise = pop(f, B.pageOne.rise, { damping: 13, stiffness: 120 });
  const g = pulse(f, B.pageOne.glow, 36);
  return (
    <AbsoluteFill>
      {/* same bars as the last frame of the previous scene; the others drop away, page one grows */}
      <div style={{ position: "absolute", inset: 0, transformOrigin: `${BX + GW / 2}px ${BY + BH}px`, transform: `translate(${rise * 160}px, ${-rise * 20}px) scale(${1 + rise * 0.45})` }}>
        <PageBars peak={s.peakPerPage} now={s.nowPerPage} deep={99} fallAt={null} growAt={null} hideOthers={1} nowAll />
      </div>
      <div style={{ position: "absolute", left: 820, top: 250, width: 1000, display: "flex", flexDirection: "column", alignItems: "flex-start" }}>
        <div style={{ textShadow: g ? `0 0 ${70 * g}px rgba(52,211,153,${0.8 * g})` : undefined, transform: `scale(${1 + 0.04 * g})`, transformOrigin: "left center" }}>
          <Rolling from={0} to={s.nowValue} finalText={s.now} at={B.pageOne.count} dur={B.pageOne.countDur} size={230} color={INK.good} />
        </div>
        <div style={{ marginTop: 20 }}><Kinetic text={s.headline} at={B.pageOne.head} size={80} align="left" maxWidth={760} /></div>
        <div style={{ marginTop: 34 }}><Bubble at={B.pageOne.pill} text={`${toneIcon("warn")} ${s.change} vs peak`} tone="warn" point="up" size={44} /></div>
      </div>
    </AbsoluteFill>
  );
};

// 6 ── Scores: gauges fill one by one; weak ones get a gentle shake + red callout ───────────────────────────────────
const Scores: React.FC<{ s: Of<"scores"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const size = 320, gap = 80, n = s.items.length, left0 = (W - (n * size + (n - 1) * gap)) / 2;
  const lowest = s.items.reduce((b, x, i) => (x.value < s.items[b].value ? i : b), 0);
  return (
    <AbsoluteFill>
      <Top><Kinetic text={s.headline} at={B.scores.head} size={88} /></Top>
      {s.items.map((it, i) => (
        <div key={i} style={{ position: "absolute", left: left0 + i * (size + gap), top: 360 }}>
          <Gauge at={B.scores.first + i * B.scores.gap} value={it.value} display={it.display} tone={it.tone} size={size} label={it.label} shakeX={it.tone === "bad" ? shake(f, B.scores.shake + (i === lowest ? 0 : 6), 12) : 0} />
        </div>
      ))}
      <div style={{ position: "absolute", left: left0 + lowest * (size + gap), width: size, top: 250, display: "flex", justifyContent: "center" }}>
        <Bubble at={B.scores.bubble} text={`${toneIcon("bad")} Lowest`} tone="bad" size={42} />
      </div>
    </AbsoluteFill>
  );
};

// 7 ── Phone speed: stopwatch counts in real time, loading bar crawls, 2.5 s target marker ───────────────────────────
const Speed: React.FC<{ s: Of<"speed"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const endF = B.speed.count + Math.round(s.value * 30);
  const secs = Math.max(0, Math.min(s.value, (f - B.speed.count) / 30));
  const done = f >= endF;
  const loadP = secs / s.value; // 0..1 while the page loads
  const over = secs > s.target;
  const col = done ? toneColor(s.tone) : over ? INK.warn : INK.blue;
  const trackW = 860, maxS = 4;
  const phoneIn = pop(f, B.speed.phone, { damping: 13 });
  const content = prog(f, endF, 12, backOut);
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", left: 300, top: 196, transform: `translateY(${(1 - phoneIn) * 300}px) rotate(${(1 - phoneIn) * -8}deg)`, opacity: Math.min(1, phoneIn * 2) }}>
        <Phone w={320}>
          {/* loading bar crawls along the top until the main content appears */}
          <div style={{ position: "absolute", top: 70, left: 26, right: 26, height: 12, borderRadius: 6, background: "#DCE2F2" }}>
            <div style={{ width: `${easeOut(loadP) * 100}%`, height: "100%", borderRadius: 6, background: col }} />
          </div>
          <div style={{ position: "absolute", top: 110, left: 26, right: 26, display: "flex", flexDirection: "column", gap: 16 }}>
            {[150, 26, 26, 26, 90].map((h, i) => (
              <div key={i} style={{ height: h, borderRadius: 14, background: i === 0 ? "#C9D5FA" : "#E3E8F5", width: i === 3 ? "70%" : "100%", transform: `scale(${0.85 + 0.15 * prog(f, endF + i * 2, 10, backOut)})`, opacity: 0.25 + 0.75 * Math.min(1, content * 1.2 - i * 0.08) }} />
            ))}
          </div>
        </Phone>
      </div>
      <div style={{ position: "absolute", left: 800, top: 170, width: 1000 }}>
        <Kinetic text={s.headline} at={B.speed.head} size={84} align="left" />
        <div style={{ marginTop: 40, display: "flex", alignItems: "center", gap: 36 }}>
          <Stopwatch f={f} start={B.speed.count} end={endF} color={col} />
          <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 200, color: col, fontVariantNumeric: "tabular-nums", letterSpacing: -6, lineHeight: 1 }}>{done ? s.display : `${secs.toFixed(1)} s`}</span>
        </div>
        {/* timeline 0–4 s with the target marker */}
        <div style={{ position: "relative", marginTop: 70, width: trackW, height: 26, borderRadius: 13, background: "rgba(255,255,255,0.12)" }}>
          <div style={{ width: (secs / maxS) * trackW, height: "100%", borderRadius: 13, background: col }} />
          <div style={{ position: "absolute", left: (s.target / maxS) * trackW - 3, top: -22, width: 6, height: 70, borderRadius: 3, background: INK.white, opacity: prog(f, B.speed.count, 10, easeOut) }} />
          <div style={{ position: "absolute", left: (s.target / maxS) * trackW - 150, width: 300, top: 60, textAlign: "center", fontFamily: FONT, fontWeight: 800, fontSize: 40, color: INK.white, opacity: prog(f, B.speed.count + 4, 10, easeOut) }}>target {s.target} s</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Stopwatch: React.FC<{ f: number; start: number; end: number; color: string }> = ({ f, start, end, color }) => {
  // the hand ticks once per beat (snaps with a small overshoot), like a real stopwatch
  const beats = Math.max(0, Math.min(f, end) - start) / 15;
  const whole = Math.floor(beats), frac = beats - whole;
  const ang = (whole + backOut(Math.min(1, frac * 4))) * 45;
  return (
    <svg width={150} height={170} viewBox="0 0 150 170">
      <rect x={62} y={4} width={26} height={20} rx={6} fill={color} />
      <circle cx={75} cy={98} r={64} fill="none" stroke={color} strokeWidth={12} />
      <line x1={75} y1={98} x2={75 + 44 * Math.sin((ang * Math.PI) / 180)} y2={98 - 44 * Math.cos((ang * Math.PI) / 180)} stroke={INK.white} strokeWidth={10} strokeLinecap="round" />
      <circle cx={75} cy={98} r={9} fill={INK.white} />
    </svg>
  );
};

// 8 ── Competitor: two bars race; speech bubble on the winner ───────────────────────────────────────────────────────
const Competitor: React.FC<{ s: Of<"competitor"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const maxW = 1240, x = 340;
  const run = prog(f, B.competitor.race, B.competitor.raceDur, easeInOut);
  const them = maxW * run, you = Math.min(them, maxW * (s.youValue / s.themValue));
  const youDone = them >= maxW * (s.youValue / s.themValue);
  const sc = unitScale(s.you);
  const suffix = sc === 1e3 ? "K" : sc === 1e6 ? "M" : "";
  // while racing, the label counts with the bar; when the bar stops it shows the app's exact text
  const val = (w: number, v: number, text: string, done: boolean) => (done ? text : run <= 0 ? "" : `${(Math.min(v, (w / maxW) * s.themValue) / sc).toFixed(1)}${suffix}`);
  const row = (y: number, label: string, w: number, v: number, text: string, color: string, done: boolean, at: number) => (
    <div style={{ position: "absolute", left: x, top: y, opacity: prog(f, at, 10, easeOut), transform: `translateX(${(1 - prog(f, at, 14, easeOut)) * -60}px)` }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 52, color: INK.white, marginBottom: 14 }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
        <div style={{ width: Math.max(18, w), height: 110, borderRadius: 22, background: color, boxShadow: "0 18px 40px rgba(0,0,0,0.3)" }} />
        <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: INK.white, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{val(w, v, text, done)}</span>
      </div>
    </div>
  );
  return (
    <AbsoluteFill>
      <Top><FitText text={s.headline} size={84} maxWidth={1680} at={B.competitor.head} /></Top>
      {row(300, "You", you, s.youValue, s.you, INK.blue, youDone && run > 0, 4)}
      {row(560, s.domain, them, s.themValue, s.them, "#C9D3F2", run >= 1, 8)}
      {/* right of the "You" value, pointing down at the end of their bar */}
      <div style={{ position: "absolute", left: x + maxW - 180, top: 452, width: 360, display: "flex", justifyContent: "center" }}>
        <Bubble at={B.competitor.bubble} text={`+${s.gap}/month`} tone="neutral" size={50} />
      </div>
    </AbsoluteFill>
  );
};

/** Kinetic headline that shrinks to fit long domains. */
const FitText: React.FC<{ text: string; size: number; maxWidth: number; at: number }> = ({ text, size, maxWidth, at }) => {
  const est = text.length * size * 0.56;
  return <Kinetic text={text} at={at} size={est > maxWidth ? Math.max(64, Math.floor((size * maxWidth) / est)) : size} />;
};

// 9 ── Quick wins: cursor clicks, three items tick in with staggered pops ────────────────────────────────────────────
const QuickWins: React.FC<{ s: Of<"quickWins"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const rowW = 1100, left = (W - rowW) / 2, top0 = 250, rowH = 150, gapY = 50;
  const box = (i: number) => ({ x: left + 48 + 44, y: top0 + i * (rowH + gapY) + rowH / 2 });
  const clicks = s.items.map((_, i) => B.quickWins.click0 + i * B.quickWins.clickGap);
  const path = [{ f: B.quickWins.items, x: 1560, y: 900 }, ...s.items.flatMap((_, i) => [{ f: clicks[i] - 2, x: box(i).x + 6, y: box(i).y + 8 }, { f: clicks[i] + 6, x: box(i).x + 6, y: box(i).y + 8 }])];
  return (
    <AbsoluteFill>
      <Center style={{ paddingBottom: 160 }}><Kinetic text={s.headline} at={B.quickWins.head} outAt={B.quickWins.headOut} size={150} /></Center>
      {s.items.map((it, i) => {
        const tick = prog(f, clicks[i], 10, easeOut);
        const bump = pulse(f, clicks[i], 10);
        return (
          <div key={i} style={{ position: "absolute", left, top: top0 + i * (rowH + gapY), width: rowW }}>
            <PopCard at={B.quickWins.items + i * 3} pad={0} tone={tick >= 1 ? "good" : undefined}>
              <div style={{ height: rowH, display: "flex", alignItems: "center", padding: "0 48px", gap: 40 }}>
                <svg width={88} height={88} viewBox="0 0 88 88" style={{ flexShrink: 0, transform: `scale(${1 + 0.15 * bump})` }}>
                  <circle cx={44} cy={44} r={38} fill={tick > 0 ? INK.good : "none"} stroke={tick > 0 ? INK.good : "rgba(255,255,255,0.5)"} strokeWidth={6} />
                  <path d="M26 45 L39 58 L63 32" fill="none" stroke={INK.navy} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - tick)} />
                </svg>
                <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 64, color: INK.white, flex: 1, whiteSpace: "nowrap" }}>{it.text}</span>
                {it.oneClick ? <span style={{ fontSize: 56, filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.3))", transform: `rotate(${Math.sin(Math.max(0, f - clicks[i]) / 2) * 12 * (1 - prog(f, clicks[i], 20, easeOut))}deg)` }}>⚡</span> : null}
              </div>
            </PopCard>
          </div>
        );
      })}
      <Cursor path={path} clicks={clicks} appearAt={B.quickWins.items} />
    </AbsoluteFill>
  );
};

// 10 ── Outro: "Fix N of these in one click", button pulses, cursor clicks it ───────────────────────────────────────
const Outro: React.FC<{ s: Of<"outro"> }> = ({ s }) => {
  const f = useCurrentFrame();
  const bx = W / 2, by = 610;
  const ring = f > B.outro.button + 10 && f < B.outro.click ? ((f - B.outro.button - 10) % 30) / 30 : -1;
  const press = pulse(f, B.outro.click, 8);
  const bIn = pop(f, B.outro.button);
  const lit = prog(f, B.outro.click, 10, easeOut);
  return (
    <AbsoluteFill>
      <Top y={250}><Kinetic text={s.headline} at={B.outro.head} size={96} highlight={{ word: s.headline.split(" ").length - 2, color: "rgba(110,147,255,0.6)", at: 24 }} /></Top>
      <div style={{ position: "absolute", left: bx - 260, top: by - 75, width: 520, height: 150, transform: `scale(${bIn * (1 - press * 0.06)})` }}>
        {ring >= 0 ? <div style={{ position: "absolute", inset: 0, borderRadius: 80, border: `5px solid ${INK.blue}`, transform: `scale(${1 + ring * 0.35})`, opacity: 1 - ring }} /> : null}
        <div style={{ position: "absolute", inset: 0, borderRadius: 80, background: lit > 0 ? `linear-gradient(90deg, ${INK.blue}, ${INK.good})` : INK.blue, display: "grid", placeItems: "center", fontFamily: FONT, fontWeight: 800, fontSize: 68, color: INK.navy, boxShadow: `0 24px 60px rgba(0,0,0,0.4), 0 0 ${70 * lit}px rgba(52,211,153,${0.6 * lit})`, overflow: "hidden" }}>
          {s.button}
          <Shine at={B.outro.button + 12} radius={80} />
        </div>
      </div>
      <Cursor path={[{ f: B.outro.cursor, x: 1500, y: 960 }, { f: B.outro.click - 6, x: bx + 40, y: by + 10 }]} clicks={[B.outro.click]} appearAt={B.outro.cursor} />
    </AbsoluteFill>
  );
};

// 11 ── End card: logo with light sweep ──────────────────────────────────────────────────────────────────────────────
const End: React.FC<{ s: Of<"end"> }> = ({ s }) => {
  const f = useCurrentFrame();
  return (
    <Center style={{ paddingBottom: 60 }}>
      <LogoBuild at={B.end.logo} width={680} shineAt={B.end.shine} />
      <div style={{ marginTop: 56, fontFamily: FONT, fontWeight: 600, fontSize: 52, color: INK.soft, opacity: prog(f, B.end.domain, 12, easeOut), transform: `translateY(${(1 - prog(f, B.end.domain, 14, easeOut)) * 30}px)` }}>{s.domain}</div>
    </Center>
  );
};
