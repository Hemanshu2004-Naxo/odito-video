import type { FC } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import {
  C, Capsule, IconBadge, KindIcon, LEVEL_COLOR, Stage, TYPE_TONE, alpha, clamp, grow, springAt,
  type TaskCard, type WeeklyTaskData,
} from "./shared";

/**
 * Task scene, modelled on the report video's "Fix these 3 first": up to three task
 * cards in a row. Each task's slide pops its own card in and dims the ones before it,
 * so across the page the cards build up one by one while the narration runs.
 */

const CARD_W = 540;
const CARD_H = 600;
const GAP = 40;

const Card: FC<{ card: TaskCard; frame: number; mode: "enter" | "static"; dim: number; chipAt: number }> = ({ card, frame, mode, dim, chipAt }) => {
  const tone = TYPE_TONE[card.type] ?? TYPE_TONE.diy;
  const s = mode === "enter" ? springAt(frame, 4, 12, 150) : 1;
  const icon = mode === "enter" ? springAt(frame, 10, 8, 200) : 1;
  const chip = mode === "enter" ? springAt(frame, chipAt, 12, 170) : 1;
  const chipOpacity = mode === "enter" ? interpolate(frame, [chipAt, chipAt + 6], [0, 1], clamp) : 1;
  const focus = 1 - dim;
  const titleLen = (card.title || "").length;
  const badge = card.group === "carried" ? { text: "CARRIED OVER", color: C.yellow }
    : card.group === "done" ? { text: "DONE", color: C.green }
    : card.group === "skipped" ? { text: (card.statusLabel || "Skipped").toUpperCase(), color: C.soft }
    : null;
  const muted = card.group === "skipped";
  const titleSize = titleLen > 70 ? 38 : titleLen > 45 ? 44 : 50;
  const levels = [
    card.impact && { text: `${card.impact} impact`, color: LEVEL_COLOR[card.impact] ?? C.soft },
    card.effort && { text: `${card.effort} effort`, color: C.soft },
  ].filter(Boolean) as { text: string; color: string }[];

  return (
    <div style={{
      width: CARD_W, height: CARD_H, flex: "none", borderRadius: 34, padding: "44px 42px",
      display: "flex", flexDirection: "column", gap: 26,
      background: "linear-gradient(160deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.035) 60%)",
      border: `3px solid ${alpha(tone.color, 0.25 + 0.55 * focus)}`,
      boxShadow: `0 0 ${70 * focus}px ${alpha(tone.color, 0.18 * focus)}, inset 0 1px 0 rgba(255,255,255,0.06)`,
      opacity: interpolate(s, [0, 0.4], [0, 1], clamp) * (1 - 0.5 * dim) * (muted ? 0.85 : 1),
      transform: `translateY(${(1 - s) * 60}px) scale(${(0.86 + 0.14 * s) * (1 + 0.025 * focus)})`,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <IconBadge color={tone.color} size={110} style={{ transform: `scale(${icon})`, opacity: 0.55 + 0.45 * focus }}>
          <KindIcon type={card.type} size={54} />
        </IconBadge>
        {badge && (
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: 2, color: badge.color, padding: "8px 16px", borderRadius: 999, border: `2px solid ${alpha(badge.color, 0.5)}` }}>{badge.text}</span>
        )}
      </div>

      <div style={{
        fontSize: titleSize, fontWeight: 800, lineHeight: 1.16, letterSpacing: -0.8, color: dim > 0.5 ? C.soft : C.text,
        display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden",
      }}>
        {card.title}
      </div>

      {levels.length > 0 && (
        <div style={{ fontSize: 26, fontWeight: 700, display: "flex", gap: 10 }}>
          {levels.map((l, i) => (
            <span key={i} style={{ color: l.color }}>{i > 0 && <span style={{ color: C.faint, marginRight: 10 }}>·</span>}{l.text}</span>
          ))}
        </div>
      )}

      {card.firstStep && card.group !== "done" && card.group !== "skipped" && (
        <div style={{
          marginTop: "auto", display: "flex", gap: 14, alignItems: "flex-start", padding: "18px 20px", borderRadius: 16,
          background: alpha(C.green, 0.08), border: `2px solid ${alpha(C.green, 0.28)}`,
          opacity: chipOpacity, transform: `translateY(${(1 - chip) * 24}px)`,
        }}>
          <span style={{ flex: "none", fontSize: 20, fontWeight: 800, color: C.green, letterSpacing: 1.5, paddingTop: 6 }}>{card.type === "auto" ? "AUTO" : "STEP 1"}</span>
          <span style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.35, color: C.text, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {card.firstStep}
          </span>
        </div>
      )}
    </div>
  );
};

export const WeeklyTaskScene: FC<{ data: WeeklyTaskData; durationInFrames?: number }> = ({ data, durationInFrames = 216 }) => {
  const frame = useCurrentFrame();
  const total = Math.max(1, data.total || 1);
  const index = Math.max(1, data.index || 1);

  // Older payloads have no page: show just this task.
  const page: TaskCard[] = data.page?.length
    ? data.page
    : [{ title: data.title, type: data.type, typeLabel: data.typeLabel, group: data.group, impact: data.impact, effort: data.effort, firstStep: data.steps?.[0] ?? "" }];
  const pageStart = data.page?.length ? (data.pageStart ?? 0) : index - 1;
  const k = Math.min(page.length - 1, Math.max(0, index - 1 - pageStart));
  const lastOnPage = k === page.length - 1;

  // On the page's last card, everything lights back up as the narration ends.
  const allOn = lastOnPage && page.length > 1 ? grow(frame, durationInFrames * 0.72, 12) : 0;
  const chipAt = Math.max(40, durationInFrames * 0.55);

  const label = total <= 3
    ? (total === 1 ? "Your 1 task this week" : `All ${total} tasks this week`)
    : `Tasks ${pageStart + 1}–${pageStart + page.length} of ${total}`;

  const rowWidth = page.length * CARD_W + (page.length - 1) * GAP;

  return (
    <Stage>
      <Capsule color={C.blue} delay={k === 0 ? 0 : -100}>{label}</Capsule>

      <div style={{ position: "absolute", top: 200, left: (1920 - rowWidth) / 2, display: "flex", gap: GAP }}>
        {page.map((card, j) => {
          if (j > k) return <div key={j} style={{ width: CARD_W, flex: "none" }} />;
          const dimBase = j < k - 1 ? 1 : j === k - 1 ? grow(frame, 0, 10) : 0;
          return (
            <Card key={j} card={card} frame={frame} mode={j === k ? "enter" : "static"} dim={dimBase * (1 - allOn)} chipAt={chipAt} />
          );
        })}
      </div>
    </Stage>
  );
};
