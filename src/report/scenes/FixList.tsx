import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { issueName } from "../script/issueNames";
import { C, MANROPE, TABULAR } from "../video/theme";
import { Card, Pill, clamp } from "../video/ui";
import { cueFrame, type SceneProps } from "../video/layout";

const SEV: Record<string, string> = { critical: C.bad, high: C.bad, medium: C.warn, low: C.info };

/** Quick-win checklist: each issue appears, then its box ticks. One-click badges only when the data says so. */
export const FixList: React.FC<SceneProps> = ({ spec, data, L }) => {
  const f = useCurrentFrame();
  const auto = data.metrics["fix.autoFixAvailable"]?.status === "ok" && Boolean(data.metrics["fix.autoFixAvailable"]?.value);
  const issues = (spec.items ?? []).map((code) => data.issueTypes.find((i) => i.code === code)).filter((i): i is NonNullable<typeof i> => !!i);
  const listAt = cueFrame(spec, 0) + 30, step = 45;
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y, width: L.cw, height: L.ch, display: "flex", flexDirection: "column", justifyContent: "center", gap: 28, fontFamily: MANROPE }}>
      {issues.map((it, i) => {
        const at = listAt + i * step, tick = interpolate(f, [at + 14, at + 26], [0, 1], clamp);
        const name = issueName(it.code)?.label ?? it.label;
        const badge = it.oneClick ? (auto ? "One-click fix" : "One-click once connected") : "Developer fix";
        return (
          <Card key={it.code} tone={SEV[it.severity] ?? C.info} delay={at} style={{ width: L.cw, display: "flex", alignItems: "center", gap: 32, padding: "30px 38px" }}>
            <svg width={64} height={64} viewBox="0 0 54 54">
              <rect x={3} y={3} width={48} height={48} rx={12} fill={tick > 0.5 ? C.good : C.white} stroke={tick > 0.5 ? C.good : C.inkMute} strokeWidth={4} />
              <path d="M15 28 L24 37 L40 19" fill="none" stroke={C.white} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={40} strokeDashoffset={40 * (1 - tick)} />
            </svg>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 40, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{name}</div>
              <div style={{ fontSize: 26, fontWeight: 600, color: C.inkSoft, marginTop: 6, ...TABULAR }}>{it.pages} page{it.pages === 1 ? "" : "s"} · {it.severity} priority</div>
            </div>
            {L.vertical ? null : <Pill text={badge} tone={it.oneClick ? C.good : C.inkSoft} />}
          </Card>
        );
      })}
    </div>
  );
};
