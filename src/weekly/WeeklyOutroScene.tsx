import type { FC } from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import { C, Capsule, Confetti, KindIcon, LOGO, Stage, alpha, clamp, grow, popIn, springAt, type WeeklyOutroData } from "./shared";

const Row: FC<{ title: string; done: boolean; delay: number; frame: number; tag?: string }> = ({ title, done, delay, frame, tag }) => {
  const tick = springAt(frame, delay + 8, 9, 220);
  const strike = grow(frame, delay + 12, 12);
  const color = done ? C.green : tag ? C.soft : C.blue;
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 26, padding: "22px 30px", borderRadius: 22,
      background: "linear-gradient(160deg, rgba(255,255,255,0.07), rgba(255,255,255,0.035))",
      border: `2px solid ${alpha(color, done ? 0.45 : 0.25)}`, ...popIn(frame, delay, 40),
    }}>
      <span style={{
        flex: "none", width: 54, height: 54, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center",
        background: done ? C.green : "transparent", border: done ? "none" : `3px solid ${alpha(color, 0.7)}`, color: C.bg,
        boxShadow: done ? `0 0 26px ${alpha(C.green, 0.45)}` : "none",
      }}>
        {done && <span style={{ display: "flex", transform: `scale(${tick})` }}><KindIcon type="check" size={36} /></span>}
      </span>
      <span style={{ position: "relative", fontSize: 38, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 1180, color: done ? C.soft : C.text }}>
        {title}
        {done && <span style={{ position: "absolute", left: 0, top: "54%", height: 4, borderRadius: 2, width: `${strike * 100}%`, background: C.text }} />}
      </span>
      {!done && <span style={{ marginLeft: "auto", fontSize: 24, fontWeight: 800, color: tag ? C.soft : C.blue, letterSpacing: 2, flex: "none" }}>{tag ?? "THIS WEEK"}</span>}
    </div>
  );
};

export const WeeklyOutroScene: FC<{ data: WeeklyOutroData; durationInFrames?: number }> = ({ data, durationInFrames = 168 }) => {
  const frame = useCurrentFrame();
  const counts = data.counts ?? { thisWeek: 0, carried: 0, done: 0 };
  const open = counts.thisWeek + counts.carried;

  const doneRows = (data.doneTitles ?? []).slice(0, 2).map((t) => ({ title: t, done: true }));
  const openRows = (data.openTitles ?? data.remainingTitles ?? []).slice(0, 5 - doneRows.length).map((t) => ({ title: t, done: false }));
  const skippedRows = (data.skippedTitles ?? []).slice(0, Math.max(0, 5 - doneRows.length - openRows.length))
    .map((t) => ({ title: t.title, done: false, tag: (t.label || "Skipped").toUpperCase() }));
  const rows: { title: string; done: boolean; tag?: string }[] = [...doneRows, ...openRows, ...skippedRows];
  const more = Math.max(0, open - openRows.length);

  // Two beats: the checklist, then the logo end card.
  const endAt = Math.round(Math.max(durationInFrames * 0.55, durationInFrames - 4.5 * 24));
  const listOut = interpolate(frame, [endAt - 10, endAt], [1, 0], clamp);
  const logoIn = springAt(frame, endAt + 4, 11, 140);
  const ctaIn = springAt(frame, endAt + 14, 12, 160);

  return (
    <Stage>
      {frame < endAt && (
        <AbsoluteFill style={{ opacity: listOut, transform: `scale(${1 - (1 - listOut) * 0.04})` }}>
          <Capsule color={C.green}>Your week at a glance</Capsule>
          <div style={{ position: "absolute", top: 190, left: 260, right: 260, display: "flex", flexDirection: "column", gap: 20 }}>
            {rows.map((r, i) => <Row key={i} title={r.title} done={r.done} tag={r.tag} delay={8 + i * 9} frame={frame} />)}
            {rows.length === 0 && (
              <div style={{ textAlign: "center", fontSize: 56, fontWeight: 800, ...popIn(frame, 8) }}>Every task is done.</div>
            )}
            {more > 0 && (
              <div style={{ alignSelf: "center", marginTop: 8, fontSize: 30, fontWeight: 700, color: C.soft, ...popIn(frame, 12 + rows.length * 9) }}>
                <span style={{ color: C.blue, fontWeight: 800 }}>+{more}</span> more on your board
              </div>
            )}
          </div>
        </AbsoluteFill>
      )}

      {frame >= endAt - 2 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 56, paddingBottom: 90 }}>
          <Img src={LOGO} style={{
            width: 640, opacity: Math.min(1, logoIn * 1.5), transform: `scale(${0.6 + 0.4 * logoIn})`,
            filter: `drop-shadow(0 0 40px ${alpha(C.green, 0.25)})`,
          }} />
          <div style={{
            padding: "26px 52px", borderRadius: 999, background: C.green, color: "#062A1C", fontSize: 44, fontWeight: 800,
            boxShadow: `0 0 60px ${alpha(C.green, 0.45)}`, opacity: Math.min(1, ctaIn * 1.5), transform: `translateY(${(1 - ctaIn) * 40}px) scale(${0.85 + 0.15 * ctaIn})`,
          }}>
            {open > 0 ? `Start this week's tasks · ${data.domain || "odito"}` : "New tasks arrive next week"}
          </div>
          <Confetti start={endAt + 12} y={430} />
        </AbsoluteFill>
      )}
    </Stage>
  );
};
