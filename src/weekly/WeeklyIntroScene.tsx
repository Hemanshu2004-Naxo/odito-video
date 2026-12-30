import type { FC } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { C, Capsule, Glass, KindIcon, Stage, alpha, clamp, fadeIn, grow, slideIn, springAt, type WeeklyIntroData } from "./shared";

/** Window that "builds" the plan: types the domain, fills a progress bar, then lifts away. */
const PlannerWindow: FC<{ domain: string; frame: number }> = ({ domain, frame }) => {
  const typed = Math.floor(interpolate(frame, [4, 30], [0, domain.length], clamp));
  const pct = Math.round(interpolate(frame, [8, 48], [0, 100], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 2) }));
  const done = frame >= 50;
  const lift = springAt(frame, 52, 16, 120);
  const appear = springAt(frame, 0, 14, 150);
  const caret = Math.floor(frame / 8) % 2 === 0;

  return (
    <div style={{
      position: "absolute", left: 960 - 560, top: 360, width: 1120,
      transform: `translateY(${-250 * lift}px) scale(${(0.9 + 0.1 * appear) * (1 - 0.14 * lift)})`,
      opacity: Math.min(1, appear * 1.4),
    }}>
      <Glass style={{ padding: "26px 32px 30px" }}>
        <div style={{ display: "flex", gap: 12, marginBottom: 22 }}>
          {["#FF6B81", "#FFC531", "#2FDE98"].map((c) => <span key={c} style={{ width: 16, height: 16, borderRadius: 8, background: c }} />)}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, background: "rgba(0,0,0,0.35)", borderRadius: 18, padding: "22px 26px" }}>
          <span style={{ color: C.green, display: "flex" }}><KindIcon type="flag" size={34} /></span>
          <span style={{ fontSize: 46, fontWeight: 800, letterSpacing: -0.5 }}>{domain.slice(0, typed)}</span>
          <span style={{ width: 3, height: 44, background: C.soft, opacity: caret && !done ? 1 : 0, marginLeft: -10 }} />
        </div>
        <div style={{ height: 8, borderRadius: 4, background: C.track, marginTop: 24, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, borderRadius: 4, background: `linear-gradient(90deg, ${C.blue}, ${C.green})` }} />
        </div>
        <div style={{ fontSize: 26, fontWeight: 600, color: C.soft, marginTop: 16 }}>
          {done ? "Your weekly plan is ready" : `Building your weekly plan… ${pct}%`}
        </div>
      </Glass>
    </div>
  );
};

/** Donut split by task kind, sweeping in like the report video's score ring. */
const Donut: FC<{ parts: { value: number; color: string }[]; progress: number; open: number; done: number }> = ({ parts, progress, open, done }) => {
  const r = 190;
  const circ = 2 * Math.PI * r;
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  const gap = parts.filter((p) => p.value > 0).length > 1 ? 14 : 0;
  let offset = 0;
  return (
    <div style={{ position: "relative", width: 480, height: 480 }}>
      <svg width={480} height={480} viewBox="0 0 480 480" style={{ overflow: "visible" }}>
        <circle cx={240} cy={240} r={r} fill="none" stroke={C.track} strokeWidth={40} />
        {parts.map((p, i) => {
          const len = Math.max(0, (p.value / total) * circ * progress - gap);
          const el = p.value > 0 ? (
            <circle key={i} cx={240} cy={240} r={r} fill="none" stroke={p.color} strokeWidth={40} strokeLinecap="round"
              strokeDasharray={`${len} ${circ}`} strokeDashoffset={-offset} transform="rotate(-90 240 240)"
              style={{ filter: `drop-shadow(0 0 18px ${alpha(p.color, 0.55)})` }} />
          ) : null;
          offset += (p.value / total) * circ * progress;
          return el;
        })}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 150, fontWeight: 800, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{Math.round(open * progress)}</span>
        <span style={{ fontSize: 32, fontWeight: 600, color: C.soft, marginTop: 6 }}>tasks this week</span>
        {done > 0 && (
          <span style={{ marginTop: 18, padding: "8px 22px", borderRadius: 999, background: C.green, color: "#062A1C", fontSize: 26, fontWeight: 800, opacity: progress }}>
            {done} done
          </span>
        )}
      </div>
    </div>
  );
};

const BarRow: FC<{ label: string; value: number; max: number; color: string; delay: number; frame: number }> = ({ label, value, max, color, delay, frame }) => {
  const g = grow(frame, delay + 4, 22);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, ...slideIn(frame, delay, 60) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={{ fontSize: 36, fontWeight: 700 }}>{label}</span>
        <span style={{ fontSize: 36, fontWeight: 800, color, fontVariantNumeric: "tabular-nums" }}>{Math.round(value * g)}</span>
      </div>
      <div style={{ height: 16, borderRadius: 8, background: C.track, overflow: "hidden" }}>
        <div style={{ height: "100%", borderRadius: 8, width: `${(value / Math.max(1, max)) * 100 * g}%`, background: color, boxShadow: `0 0 18px ${alpha(color, 0.55)}` }} />
      </div>
    </div>
  );
};

export const WeeklyIntroScene: FC<{ data: WeeklyIntroData; durationInFrames?: number }> = ({ data, durationInFrames = 216 }) => {
  const frame = useCurrentFrame();
  const counts = data.counts ?? { thisWeek: 0, carried: 0, done: 0 };
  const open = counts.thisWeek + counts.carried;
  const skipped = counts.skipped ?? 0;
  const all = data.totalTasks ?? open + counts.done + skipped;
  const domain = data.domain || data.projectName || "your site";

  const line1 = all > 0 ? `This week: ${all} task${all === 1 ? "" : "s"}` : "Nothing open this week";
  const line2 = all > 0 ? `for ${domain}.` : "Everything is done.";

  // Older payloads have no typeCounts: count the highlighted tasks instead.
  const tc = data.typeCounts ?? (data.highlights ?? []).reduce(
    (acc, h) => ({ ...acc, [h.type]: (acc[h.type as "diy"] ?? 0) + 1 }),
    { diy: 0, auto: 0, dev: 0 } as { diy: number; auto: number; dev: number },
  );

  // Beat 1: plan window + headline. Beat 2: the week's breakdown.
  const switchAt = Math.round(Math.min(Math.max(100, durationInFrames * 0.45), durationInFrames - 60));
  const out1 = interpolate(frame, [switchAt - 10, switchAt], [1, 0], clamp);
  const f2 = frame - switchAt;

  const words = (s: string, base: number, color: string) => s.split(" ").map((w, i) => {
    const d = base + i * 2.5;
    const sp = springAt(frame, d, 12, 180);
    return (
      <span key={i} style={{ display: "inline-block", marginRight: 22, color, opacity: interpolate(frame, [d, d + 5], [0, 1], clamp), transform: `translateY(${(1 - sp) * 40}px)` }}>{w}</span>
    );
  });

  const rows = [
    { label: "Do it yourself", value: tc.diy, color: C.blue },
    { label: "Odito does it for you", value: tc.auto, color: C.purple },
    { label: "For your developer", value: tc.dev, color: C.cyan },
    { label: "Carried over", value: counts.carried, color: C.yellow },
    { label: "Already done", value: counts.done, color: C.green },
    { label: "Skipped or snoozed", value: skipped, color: C.soft },
  ].filter((r, i) => i < 3 || r.value > 0);
  const max = Math.max(1, all);

  return (
    <Stage>
      {frame < switchAt && (
        <AbsoluteFill style={{ opacity: out1, filter: `blur(${(1 - out1) * 8}px)` }}>
          <PlannerWindow domain={domain} frame={frame} />
          <div style={{ position: "absolute", top: 470, left: 0, right: 0, textAlign: "center", fontSize: 88, fontWeight: 800, lineHeight: 1.15, letterSpacing: -1.5 }}>
            <div>{words(line1, 60, C.text)}</div>
            <div>{words(line2, 66, C.yellow)}</div>
          </div>
        </AbsoluteFill>
      )}

      {frame >= switchAt - 2 && (
        <AbsoluteFill style={{ ...fadeIn(f2, 0, 8) }}>
          <Capsule color={C.blue} delay={switchAt}>{data.weekLabel ? `Your week · ${data.weekLabel}` : "Your week"}</Capsule>
          <div style={{ position: "absolute", top: 200, left: 200, transform: `scale(${0.7 + 0.3 * springAt(f2, 2, 12, 130)})`, opacity: Math.min(1, springAt(f2, 2, 12, 130) * 1.5) }}>
            <Donut
              parts={[{ value: tc.diy, color: C.blue }, { value: tc.auto, color: C.purple }, { value: tc.dev, color: C.cyan }]}
              progress={grow(f2, 6, 30)} open={all} done={counts.done}
            />
          </div>
          <div style={{ position: "absolute", top: 230, left: 860, width: 860, display: "flex", flexDirection: "column", gap: 34 }}>
            {rows.map((r, i) => <BarRow key={r.label} {...r} max={max} delay={10 + i * 8} frame={f2} />)}
          </div>
        </AbsoluteFill>
      )}
    </Stage>
  );
};