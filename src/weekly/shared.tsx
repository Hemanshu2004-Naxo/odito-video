import type { CSSProperties, FC, ReactNode } from "react";
import { AbsoluteFill, Easing, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont } from "@remotion/google-fonts/Manrope";

const { fontFamily } = loadFont("normal", { weights: ["500", "600", "700", "800"], subsets: ["latin"] });

// ── Data contracts (what weeklyTasksProcessor.buildSlides emits) ─────────────

export type WeeklySlideType = "weeklyIntro" | "weeklyTask" | "weeklyOutro";
export type TaskKind = "auto" | "diy" | "dev";
export type Level = "High" | "Medium" | "Low" | null;

export interface WeeklyHeader {
  projectName?: string;
  domain?: string;
  weekLabel?: string;
}

export type TaskGroup = "thisWeek" | "carried" | "done" | "skipped";
export interface WeeklyCounts { thisWeek: number; carried: number; done: number; skipped?: number }
export interface WeeklyProgress { total: number; done: number; percent: number }

export interface WeeklyIntroData extends WeeklyHeader {
  counts: WeeklyCounts;
  progress: WeeklyProgress;
  highlights: { title: string; typeLabel: string; type: TaskKind; impact: Level; effort: Level }[];
  /** Tasks by kind (newer workers send this). */
  typeCounts?: { diy: number; auto: number; dev: number };
  /** Every task on the board (open, done, skipped). */
  totalTasks?: number;
}

/** One card in a task scene's row of up to three. */
export interface TaskCard {
  title: string;
  type: TaskKind;
  typeLabel: string;
  group: TaskGroup;
  statusLabel?: string;
  impact: Level;
  effort: Level;
  firstStep: string;
}

export interface WeeklyTaskData extends WeeklyHeader {
  index: number;
  total: number;
  title: string;
  type: TaskKind;
  typeLabel: string;
  statusLabel: string;
  group: TaskGroup;
  target: string;
  impact: Level;
  effort: Level;
  why: string;
  steps: string[];
  /** The (up to three) tasks shown together in this scene, and where they start. */
  page?: TaskCard[];
  pageStart?: number;
}

export interface WeeklyOutroData extends WeeklyHeader {
  counts: WeeklyCounts;
  progress: WeeklyProgress;
  remaining: number;
  remainingTitles: string[];
  doneTitles: string[];
  /** Open tasks covered in the video (newer workers send this). */
  openTitles?: string[];
  skippedTitles?: { title: string; label: string }[];
}

export interface WeeklySlide {
  type: WeeklySlideType;
  data: Record<string, unknown>;
  audio: string;
  duration: number;
  narration?: string;
}

export interface WeeklyTasksVideoProps {
  slidesWithAudio?: WeeklySlide[];
  fps?: number;
}

// ── Look: dark, glassy, same palette as the homepage report video ───────────

export const C = {
  bg: "#0A0C10",
  text: "#F4F6FA",
  soft: "#A3ABBD",
  faint: "#646C7D",
  glass: "rgba(255,255,255,0.045)",
  glassHi: "rgba(255,255,255,0.07)",
  line: "rgba(255,255,255,0.10)",
  track: "rgba(255,255,255,0.09)",
  green: "#2FDE98",
  blue: "#7589F4",
  purple: "#A77FF2",
  cyan: "#22C1D6",
  red: "#FF6B81",
  yellow: "#FFC531",
  captionBg: "#0B1233",
} as const;

export const FONT = `${fontFamily}, Inter, system-ui, sans-serif`;
export const LOGO = staticFile("brand/odito-logo-on-dark.png");

export const TYPE_TONE: Record<TaskKind, { color: string; label: string }> = {
  auto: { color: C.purple, label: "Odito can do this" },
  diy: { color: C.blue, label: "Do it yourself" },
  dev: { color: C.cyan, label: "For your developer" },
};

export const LEVEL_COLOR: Record<string, string> = { High: C.green, Medium: C.yellow, Low: C.soft };

/** Hex colour → rgba with alpha. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// ── Motion helpers ───────────────────────────────────────────────────────────

export const FPS = 24;
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.out(Easing.cubic);

export function springAt(frame: number, delay = 0, damping = 14, stiffness = 150): number {
  return spring({ frame: frame - delay, fps: FPS, config: { damping, stiffness, mass: 0.8 } });
}

/** Rise + scale-up pop with a soft overshoot. */
export function popIn(frame: number, delay = 0, rise = 40): CSSProperties {
  const s = springAt(frame, delay, 12, 160);
  const opacity = interpolate(frame, [delay, delay + 6], [0, 1], clamp);
  return { opacity, transform: `translateY(${(1 - s) * rise}px) scale(${0.88 + 0.12 * s})` };
}

/** Small things (icons, badges): scale from zero with bounce. */
export function bounceIn(frame: number, delay = 0): CSSProperties {
  const s = springAt(frame, delay, 8, 200);
  return { opacity: interpolate(frame, [delay, delay + 4], [0, 1], clamp), transform: `scale(${s})` };
}

export function slideIn(frame: number, delay = 0, from = 80): CSSProperties {
  const s = springAt(frame, delay, 16, 140);
  return { opacity: interpolate(frame, [delay, delay + 6], [0, 1], clamp), transform: `translateX(${(1 - s) * from}px)` };
}

export function fadeIn(frame: number, delay = 0, dur = 10): CSSProperties {
  return { opacity: interpolate(frame, [delay, delay + dur], [0, 1], { ...clamp, easing: easeOut }) };
}

export function grow(frame: number, delay: number, dur: number): number {
  return interpolate(frame, [delay, delay + dur], [0, 1], { ...clamp, easing: easeOut });
}

export function countUp(frame: number, value: number, delay = 0, dur = 24): number {
  return Math.round((value || 0) * grow(frame, delay, dur));
}

// ── Building blocks ──────────────────────────────────────────────────────────

/** Continuous backdrop: near-black with drifting colour glows and faint outlined shapes. */
export const Backdrop: FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const glow = (color: string, size: number, x: number, y: number): CSSProperties => ({
    position: "absolute", left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: "50%",
    background: `radial-gradient(circle, ${alpha(color, 0.13)} 0%, ${alpha(color, 0)} 70%)`,
  });
  const shapes = [
    { x: 120, y: 160, s: 200, r: 48, sp: 0.15 },
    { x: 1620, y: 90, s: 240, r: 60, sp: -0.12 },
    { x: 1460, y: 700, s: 280, r: 140, sp: 0.1 },
    { x: 260, y: 820, s: 180, r: 40, sp: -0.18 },
    { x: 880, y: 40, s: 120, r: 60, sp: 0.2 },
  ];
  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <div style={glow(C.green, 1100, 1650 + Math.sin(t * 0.3) * 80, 160 + Math.cos(t * 0.25) * 60)} />
      <div style={glow(C.blue, 1000, 220 + Math.cos(t * 0.28) * 80, 900 + Math.sin(t * 0.22) * 60)} />
      <div style={glow(C.purple, 700, 960 + Math.sin(t * 0.2) * 120, 540)} />
      {shapes.map((sh, i) => (
        <div key={i} style={{
          position: "absolute", left: sh.x, top: sh.y + Math.sin(t * 0.6 + i) * 14, width: sh.s, height: sh.s,
          borderRadius: sh.r, border: `2px solid ${alpha("#FFFFFF", 0.035)}`, background: alpha("#FFFFFF", 0.012),
          transform: `rotate(${t * 6 * sh.sp * 10}deg)`,
        }} />
      ))}
    </AbsoluteFill>
  );
};

/** Outlined capsule section label, centred at the top of a scene. */
export const Capsule: FC<{ color: string; children: ReactNode; delay?: number }> = ({ color, children, delay = 0 }) => {
  const frame = useCurrentFrame();
  const s = springAt(frame, delay, 13, 170);
  return (
    <div style={{ position: "absolute", top: 58, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{
        padding: "14px 34px", borderRadius: 999, border: `3px solid ${color}`, color, background: alpha(color, 0.06),
        fontFamily: FONT, fontSize: 30, fontWeight: 800, letterSpacing: 4, textTransform: "uppercase",
        opacity: interpolate(frame, [delay, delay + 6], [0, 1], clamp), transform: `translateY(${(1 - s) * -30}px) scale(${0.8 + 0.2 * s})`,
        boxShadow: `0 0 40px ${alpha(color, 0.15)}`,
      }}>{children}</div>
    </div>
  );
};

/** Frosted glass card with a tinted border and glow. `dim` fades it back once focus moves on. */
export const Glass: FC<{ color?: string; dim?: number; style?: CSSProperties; children: ReactNode }> = ({ color, dim = 0, style, children }) => (
  <div style={{
    position: "relative", borderRadius: 32,
    background: `linear-gradient(160deg, ${C.glassHi} 0%, ${C.glass} 60%)`,
    border: `2px solid ${color ? alpha(color, 0.55 - dim * 0.3) : C.line}`,
    boxShadow: color ? `0 0 ${60 - dim * 40}px ${alpha(color, 0.14 - dim * 0.1)}, inset 0 1px 0 rgba(255,255,255,0.06)` : "inset 0 1px 0 rgba(255,255,255,0.06)",
    opacity: 1 - dim * 0.45,
    ...style,
  }}>{children}</div>
);

/** Round glowing icon badge. */
export const IconBadge: FC<{ color: string; size?: number; children: ReactNode; style?: CSSProperties }> = ({ color, size = 112, children, style }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%", background: color, color: C.bg, flex: "none",
    display: "flex", alignItems: "center", justifyContent: "center",
    boxShadow: `0 0 ${size * 0.5}px ${alpha(color, 0.45)}`, ...style,
  }}>{children}</div>
);

/** Simple stroked icons for each task kind. */
export const KindIcon: FC<{ type: TaskKind | "check" | "flag"; size?: number }> = ({ type, size = 52 }) => {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (type) {
    case "auto": return <svg {...common}><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" /></svg>;
    case "dev": return <svg {...common}><path d="m8 7-5 5 5 5M16 7l5 5-5 5" /></svg>;
    case "check": return <svg {...common}><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>;
    case "flag": return <svg {...common}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>;
    default: return <svg {...common}><path d="M14.5 5.5a4 4 0 0 0-5.2 5.2L4 16l4 4 5.3-5.3a4 4 0 0 0 5.2-5.2l-2.6 2.6-2.7-.4-.4-2.7 2.7-2.5Z" /></svg>;
  }
};

/**
 * Burned-in captions: the narration is split into short phrases and revealed
 * word by word, paced by each word's length across the narration's duration.
 */
export const Captions: FC<{ text?: string; durationInFrames: number }> = ({ text, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = (text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return null;

  // Words are spoken over ~94% of the clip; time per word ∝ its length.
  const speakFrames = durationInFrames * 0.94 - fps * 0.15;
  const weights = words.map((w) => w.length + 3);
  const totalW = weights.reduce((a, b) => a + b, 0);
  const starts: number[] = [];
  let acc = fps * 0.15;
  for (const w of weights) { starts.push(acc); acc += (w / totalW) * speakFrames; }

  // Phrases: up to 6 words, breaking after sentence or clause punctuation.
  const phrases: number[][] = [];
  let cur: number[] = [];
  words.forEach((w, i) => {
    cur.push(i);
    if (cur.length >= 6 || /[.!?:;,—]$/.test(w)) { phrases.push(cur); cur = []; }
  });
  if (cur.length) phrases.push(cur);

  let spoken = -1;
  for (let i = 0; i < words.length; i++) if (frame >= starts[i]) spoken = i;
  if (spoken < 0) return null;
  const phrase = phrases.find((p) => p.includes(spoken)) ?? phrases[phrases.length - 1];
  const shown = phrase.filter((i) => i <= spoken);
  const tail = interpolate(frame, [durationInFrames - 8, durationInFrames - 2], [1, 0], clamp);

  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 54, display: "flex", justifyContent: "center", opacity: tail }}>
      <div style={{
        background: alpha(C.captionBg, 0.92), borderRadius: 14, padding: "14px 30px", maxWidth: 1400,
        fontFamily: FONT, fontSize: 44, fontWeight: 700, color: "#FFFFFF", letterSpacing: -0.3, whiteSpace: "nowrap",
      }}>
        {shown.map((i) => {
          const pop = springAt(frame, starts[i], 14, 220);
          return (
            <span key={i} style={{ display: "inline-block", marginRight: 12, transform: `translateY(${(1 - pop) * 10}px)`, opacity: Math.min(1, pop * 1.5) }}>
              {words[i]}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Confetti burst from a point, deterministic per seed. */
export const Confetti: FC<{ start: number; x?: number; y?: number; count?: number }> = ({ start, x = 960, y = 470, count = 70 }) => {
  const frame = useCurrentFrame();
  const t = frame - start;
  if (t < 0) return null;
  const colors = [C.green, C.purple, C.blue, C.yellow, C.cyan, "#FFFFFF"];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }, (_, i) => {
        const ang = random(`a${i}`) * Math.PI * 2;
        const speed = 14 + random(`s${i}`) * 22;
        const px = x + Math.cos(ang) * speed * t * 0.9;
        const py = y + Math.sin(ang) * speed * t * 0.6 + 0.35 * t * t;
        const life = interpolate(t, [0, 6, 40, 60], [0, 1, 1, 0], clamp);
        const w = 8 + random(`w${i}`) * 10;
        return (
          <div key={i} style={{
            position: "absolute", left: px, top: py, width: w, height: w * 0.45, borderRadius: 2,
            background: colors[i % colors.length], opacity: life, transform: `rotate(${random(`r${i}`) * 360 + t * 14}deg)`,
          }} />
        );
      })}
    </AbsoluteFill>
  );
};

/** Title font size that keeps long titles on 2–3 lines. */
export function titleSize(text: string, base = 64): number {
  const n = (text || "").length;
  if (n > 90) return base * 0.72;
  if (n > 60) return base * 0.84;
  return base;
}

/** Full-frame scene content box (text colour + font). */
export const Stage: FC<{ children: ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>{children}</AbsoluteFill>
);
