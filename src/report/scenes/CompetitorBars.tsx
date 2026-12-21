import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, MANROPE, TABULAR } from "../video/theme";
import { Card, Counter, clamp, fitSize } from "../video/ui";
import { cueWith, type SceneProps } from "../video/layout";
import { ok } from "./common";

const compact = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(1)}K` : String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ","));

/** Paired bars: you vs the competitor, for keywords and for visits. "Much larger site" (> 10×) shows no bar ratio. */
export const CompetitorBars: React.FC<SceneProps> = ({ spec, data, L }) => {
  const comp = data.competitor;
  if (!comp) return null;
  const kwAt = cueWith(spec, /keyword|ranks/i, 20), trAt = cueWith(spec, /visits/i, kwAt + 40);
  const rows = [
    { name: "Keywords you rank for", you: data.metrics["keywords.total"], them: comp.keywords, ratio: data.metrics["competitor.keywordRatio"], at: kwAt },
    { name: "Estimated visits a month", you: data.metrics["traffic.organic"], them: comp.traffic, ratio: data.metrics["competitor.trafficRatio"], at: trAt },
  ].filter((r) => ok(r.you) && r.them !== null && ok(r.ratio));
  const domSize = fitSize(comp.domain, L.cw - 520, 46, 24, 0.6);
  const shared = data.metrics["competitor.sharedKeywords"];
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y, width: L.cw, fontFamily: MANROPE }}>
      <div style={{ color: C.white, fontWeight: 800, fontSize: domSize, whiteSpace: "nowrap" }}>
        You vs {comp.domain} <span style={{ fontSize: 26, fontWeight: 600, color: "rgba(255,255,255,0.6)" }}>{comp.basis === "tracked" ? "· the competitor you track" : "· shares the most keywords with you"}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 28, marginTop: 30 }}>
        {rows.map((r) => <PairRow key={r.name} {...r} you={r.you!.displayText} youV={Number(r.you!.value)} themV={r.them as number} ratio={r.ratio!.displayText} domain={comp.domain} w={L.cw} />)}
      </div>
      {ok(shared) ? <div style={{ color: "rgba(255,255,255,0.75)", fontSize: 30, fontWeight: 700, marginTop: 28, ...TABULAR }}>Searches you both appear for: {shared.displayText}</div> : null}
    </div>
  );
};

const PairRow: React.FC<{ name: string; you: string; youV: number; themV: number; ratio: string; domain: string; at: number; w: number }> = ({ name, you, youV, themV, ratio, domain, at, w }) => {
  const f = useCurrentFrame();
  const max = Math.max(youV, themV);
  const barMax = w - 540;
  const g = interpolate(f - at, [0, 36], [0, 1], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const bar = (v: number, c: string, label: string, val: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 18, height: 52 }}>
      <div style={{ width: 250, fontSize: 25, fontWeight: 700, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
      <div style={{ width: Math.max(6, (v / max) * barMax * g), height: 40, borderRadius: 8, background: c }} />
      <div style={{ fontSize: 32, fontWeight: 800, color: C.ink, ...TABULAR, whiteSpace: "nowrap" }}><Counter display={val} delay={at} /></div>
    </div>
  );
  return (
    <Card tone={C.info} delay={at - 6} style={{ width: w }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 10 }}>
        <div style={{ fontSize: 32, fontWeight: 800 }}>{name}</div>
        <div style={{ fontSize: 32, fontWeight: 800, color: themV > youV ? C.bad : C.good, ...TABULAR }}>They have {ratio}</div>
      </div>
      {bar(youV, C.info, "You", you)}
      {bar(themV, C.grey, domain, compact(themV))}
    </Card>
  );
};
