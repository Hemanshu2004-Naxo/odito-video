import React from "react";
import type { Metric, MetricKey } from "../data/types";
import { grade } from "../rules/thresholds";
import type { Topic, TopicId } from "../story/topics";
import { metricLabel } from "../story/labels";
import { C, MANROPE, TABULAR, toneOf } from "../video/theme";
import { Card, Counter, DivergingBar, ThresholdBar, fitSize } from "../video/ui";

export const TOPIC_TITLE: Record<TopicId, string> = {
  speed: "Speed on phones", pageOne: "Page-one keywords", brandSearch: "Your own name on Google", onPage: "Page quality",
  technical: "Technical checks", accessibility: "Accessibility", links: "Links to your site", linkQuality: "Link quality",
  linkGrowth: "Link growth", aiAnswers: "AI answers (AEO)", localEntity: "Local details (GEO)", aiCrawlers: "AI crawlers",
  reviewsRating: "Google rating", reviewsCount: "Google reviews", aiOverview: "AI Overviews",
};

export const ok = (m: Metric | undefined): m is Metric => !!m && m.status === "ok";

/** A metric shown as: big counter + unit, then a threshold bar (graded rules) or a diverging bar (signed %). */
export const MetricBlock: React.FC<{ m: Metric; width: number; delay: number; big?: number }> = ({ m, width, delay, big = 92 }) => {
  const tone = toneOf(grade(m));
  const signed = /Change|change/.test(m.key) && m.unit === "%";
  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ fontFamily: MANROPE, fontWeight: 600, fontSize: 25, color: C.inkSoft, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.label}</div>
      {signed ? <div style={{ marginTop: 10 }}><DivergingBar metric={m} width={width} delay={delay} label="" /></div> : (
        <>
          <div style={{ fontFamily: MANROPE, fontWeight: 800, fontSize: big, lineHeight: 1.05, color: tone === C.grey ? C.ink : tone, ...TABULAR }}>
            <Counter display={m.displayText} delay={delay} />{m.unit === "/100" ? <span style={{ fontSize: big * 0.4, color: C.inkMute }}>/100</span> : null}
          </div>
          <ThresholdBar metric={m} width={width} delay={delay + 6} />
        </>
      )}
    </div>
  );
};

/** Topic card for WinCards / ProblemCards: title, the deciding metric, up to two supporting labels. */
export const TopicCard: React.FC<{ topic: Topic; metrics: Partial<Record<MetricKey, Metric>>; width: number; delay: number; extra?: string[]; tone?: string }> = ({ topic, metrics, width, delay, extra = [], tone }) => {
  const prim = topic.primary ? metrics[topic.primary] : undefined;
  const t = tone ?? toneOf(topic.grade);
  const support = topic.keys.filter((k) => k !== topic.primary).map((k) => metrics[k]).filter(ok).map(metricLabel);
  const lines = [...new Set([...extra, ...support])].slice(0, 3);
  return (
    <Card tone={t} delay={delay} style={{ width, display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ fontWeight: 800, fontSize: fitSize(TOPIC_TITLE[topic.id], width - 72, 40, 24, 0.58), whiteSpace: "nowrap" }}>{TOPIC_TITLE[topic.id]}</div>
      {ok(prim) ? <MetricBlock m={prim} width={width - 84} delay={delay + 8} /> : null}
      {lines.map((l, i) => (
        <div key={i} style={{ fontSize: 24, fontWeight: 600, color: C.inkSoft, marginTop: i === 0 ? 6 : 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", ...TABULAR }}>{l}</div>
      ))}
    </Card>
  );
};

export const GreyCard: React.FC<{ title: string; state: "connect" | "updating" | "no data"; width: number; height?: number; delay: number }> = ({ title, state, width, height, delay }) => (
  <Card tone={C.grey} grey delay={delay} style={{ width, height, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
    <div style={{ fontWeight: 800, fontSize: fitSize(title, width - 72, 30, 18, 0.6), color: C.inkSoft, whiteSpace: "nowrap" }}>{title}</div>
    <div style={{ display: "flex", alignItems: "center", gap: 10, color: C.inkSoft, fontWeight: 700, fontSize: 25 }}>
      <StateIcon state={state} />{state === "connect" ? "Connect" : state === "updating" ? "Updating" : "No data yet"}
    </div>
  </Card>
);

export const StateIcon: React.FC<{ state: "connect" | "updating" | "no data" }> = ({ state }) => (
  <svg width={30} height={30} viewBox="0 0 24 24" fill="none" stroke={C.inkSoft} strokeWidth={2.2} strokeLinecap="round">
    {state === "connect" ? <><path d="M9 7V3M15 7V3" /><path d="M6 7h12v4a6 6 0 0 1-12 0z" /><path d="M12 17v4" /></>
      : state === "updating" ? <><path d="M20 12a8 8 0 1 1-2.3-5.6" /><path d="M20 4v5h-5" /></>
      : <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>}
  </svg>
);
