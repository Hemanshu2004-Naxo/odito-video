import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { grade } from "../rules/thresholds";
import type { HookSide } from "../story/engine";
import { C, MANROPE, TABULAR, toneOf } from "../video/theme";
import { Card, Counter, clamp, fitSize, useIn } from "../video/ui";
import { cueWith, type SceneProps } from "../video/layout";
import { ok } from "./common";

/** Hook: project name + domain, then the win side (green) and the problem side (red/amber) as two cards. */
export const HookSplit: React.FC<SceneProps> = ({ spec, data, L }) => {
  const f = useCurrentFrame();
  const win = spec.hook?.win ?? null, prob = spec.hook?.problem ?? null;
  const winAt = cueWith(spec, /good news|number one|fast|work/i, 30);
  const probAt = cueWith(spec, /^(but|at the same time)/i, winAt + 60);
  const titleIn = useIn(0);
  const nameSize = fitSize(data.meta.name, L.cw, L.vertical ? 72 : 84, 36, 0.6);
  const domSize = fitSize(data.meta.domain, L.cw, 34, 20, 0.6);
  const cardW = L.vertical ? L.cw : (L.cw - 40) / 2;
  const both = !!(win && prob);
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y - 20, width: L.cw, height: L.ch, fontFamily: MANROPE }}>
      <div style={{ opacity: titleIn, transform: `translateY(${(1 - titleIn) * 20}px)` }}>
        <div style={{ color: C.white, fontWeight: 800, fontSize: nameSize, lineHeight: 1.05, whiteSpace: "nowrap" }}>{data.meta.name}</div>
        <div style={{ color: "rgba(255,255,255,0.65)", fontWeight: 600, fontSize: domSize, marginTop: 8, whiteSpace: "nowrap" }}>{data.meta.domain}</div>
      </div>
      <div style={{ display: "flex", flexDirection: L.vertical ? "column" : "row", gap: 40, marginTop: L.vertical ? 50 : 70 }}>
        {win ? <Side side={win} kind="win" width={both || L.vertical ? cardW : L.cw} delay={winAt} data={data} /> : null}
        {prob ? <Side side={prob} kind="problem" width={both || L.vertical ? cardW : L.cw} delay={probAt} data={data} /> : null}
        {!win && !prob ? (
          <Card tone={C.info} delay={30} style={{ width: L.cw }}>
            <div style={{ fontSize: 34, fontWeight: 700 }}>Your first report: most data is still being collected.</div>
          </Card>
        ) : null}
      </div>
      <div style={{ opacity: interpolate(f, [0, 10], [0, 1], clamp) }} />
    </div>
  );
};

const Side: React.FC<{ side: HookSide; kind: "win" | "problem"; width: number; delay: number; data: SceneProps["data"] }> = ({ side, kind, width, delay, data }) => {
  const m = side.key ? data.metrics[side.key] : undefined;
  const tone = kind === "win" ? C.good : ok(m) ? (toneOf(grade(m)) === C.grey ? C.bad : toneOf(grade(m))) : C.bad;
  const brandRows = side.topic === "brandSearch" ? data.topKeywords.filter((k) => k.isBrand && k.position === 1 && !k.unreliable).slice(0, 2) : [];
  const big = brandRows.length ? "#1" : ok(m) ? m.displayText : null;
  const textSize = width > 700 ? 36 : 32;
  return (
    <Card tone={tone} delay={delay} style={{ width, minHeight: 420, display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: 1.5, color: tone, textTransform: "uppercase" }}>{kind === "win" ? "Good news" : "Needs attention"}</div>
      {big ? (
        <div style={{ fontSize: 124, fontWeight: 800, lineHeight: 1, color: tone, ...TABULAR, display: "flex", alignItems: "center", gap: 14 }}>
          {ok(m) && Number(m.value) < 0 ? <Arrow tone={tone} /> : null}<Counter display={big} delay={delay + 6} />
        </div>
      ) : null}
      <div style={{ fontSize: textSize, fontWeight: 600, lineHeight: 1.3, color: C.ink }}>{side.text}</div>
      {brandRows.map((r) => (
        <div key={r.keyword} style={{ fontSize: 25, fontWeight: 600, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>“{r.keyword}” · position {r.position}</div>
      ))}
    </Card>
  );
};

const Arrow: React.FC<{ tone: string }> = ({ tone }) => (
  <svg width={84} height={84} viewBox="0 0 24 24" fill="none" stroke={tone} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v16M5 13l7 7 7-7" /></svg>
);
