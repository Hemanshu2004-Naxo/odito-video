import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { Metric } from "../data/types";
import { grade } from "../rules/thresholds";
import { AREA_TERMS } from "../script/lines";
import { C, MANROPE, TABULAR, toneOf } from "../video/theme";
import { ArcGauge, Card, clamp, fitSize } from "../video/ui";
import { cueWith, type SceneProps } from "../video/layout";
import { GreyCard } from "./common";

const SHORT: Record<string, string> = {
  "area.onPage": "On-Page", "area.technical": "Technical", "area.accessibility": "Accessibility", "area.performance": "Performance",
  "area.keywordRanking": "Keyword ranking", "area.searchConsole": "Search Console", "area.analytics": "Analytics",
  "area.businessProfile": "Business Profile", "area.aiVisibility": "AI Visibility", "area.aeo": "AEO", "area.aiso": "AISO", "area.geo": "GEO",
};

/** The 12 dashboard areas as a 4×3 grid (3×4 vertical). Strongest and weakest light up when the voice names them. */
export const AreaGrid: React.FC<SceneProps> = ({ spec, data, L }) => {
  const f = useCurrentFrame();
  const areas = data.areaOrder.map((k) => data.metrics[k]).filter((m): m is Metric => !!m);
  const scored = areas.filter((m) => m.status === "ok" && m.unit === "/100" && AREA_TERMS[m.key]).sort((a, b) => Number(b.value) - Number(a.value));
  const best = scored[0]?.key, worst = scored.length > 1 ? scored[scored.length - 1].key : undefined;
  const bestAt = cueWith(spec, /strongest|only two/i, 40), worstAt = cueWith(spec, /weakest/i, bestAt);
  const cols = L.vertical ? 3 : 4, rows = Math.ceil(areas.length / cols), gap = 22;
  const w = (L.cw - gap * (cols - 1)) / cols, h = (L.ch - gap * (rows - 1)) / rows;
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y, width: L.cw, height: L.ch, display: "grid", gridTemplateColumns: `repeat(${cols}, ${w}px)`, gridAutoRows: `${h}px`, gap }}>
      {areas.map((m, i) => {
        const delay = 4 + i * 3;
        const name = SHORT[m.key] ?? m.label;
        if (m.status === "not_connected") return <GreyCard key={m.key} title={name} state="connect" width={w} height={h} delay={delay} />;
        if (m.status === "unreliable" || m.status === "stale") return <GreyCard key={m.key} title={name} state="updating" width={w} height={h} delay={delay} />;
        if (m.status !== "ok") return <GreyCard key={m.key} title={name} state="no data" width={w} height={h} delay={delay} />;
        const hi = m.key === best ? bestAt : m.key === worst ? worstAt : null;
        const glow = hi === null ? 0 : interpolate(f, [hi, hi + 12], [0, 1], clamp);
        const tone = m.unit === "/100" ? toneOf(grade(m)) : C.info;
        return (
          <Card key={m.key} tone={tone} delay={delay} style={{
            width: w, height: h, padding: "16px 20px", display: "flex", flexDirection: "column", alignItems: "flex-start",
            boxShadow: glow ? `0 0 0 ${4 * glow}px ${tone}, 0 18px 40px rgba(3,10,40,0.35)` : undefined,
            transform: `scale(${1 + 0.04 * glow})`,
          }}>
            <div style={{ fontFamily: MANROPE, fontWeight: 800, fontSize: fitSize(name, w - 60, 29, 18, 0.6), whiteSpace: "nowrap" }}>{name}</div>
            {m.unit === "/100" ? (
              <div style={{ alignSelf: "center", marginTop: 4 }}><ArcGauge value={Number(m.value)} size={Math.min(h - 62, w - 60, 190)} tone={tone} delay={delay + 6} /></div>
            ) : (
              <div style={{ marginTop: "auto", fontWeight: 800, fontSize: fitSize(m.displayText, w - 60, 48, 24, 0.6), color: C.ink, ...TABULAR }}>{m.displayText}</div>
            )}
          </Card>
        );
      })}
    </div>
  );
};
