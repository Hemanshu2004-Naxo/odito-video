import React from "react";
import type { Topic } from "../story/topics";
import { failingChecks } from "../script/lines";
import { TECH_NAMES } from "../script/issueNames";
import { C } from "../video/theme";
import { cueWith, type SceneProps } from "../video/layout";
import { TOPIC_TITLE, TopicCard } from "./common";
import { metricLabel } from "../story/labels";

/** WinCards / ProblemCards / GoodToGreatCards: one card per topic the voice names, each revealed as it's said. */
export const TopicCards: React.FC<SceneProps & { variant: "win" | "problem" | "goodToGreat" }> = ({ spec, data, topics, L, variant }) => {
  const list = (spec.items ?? []).map((id) => topics.find((t) => t.id === id)).filter((t): t is Topic => !!t);
  const n = Math.max(1, list.length), gap = 32;
  const w = L.vertical ? L.cw : Math.min(n === 1 ? 900 : 760, (L.cw - gap * (n - 1)) / n);
  return (
    <div style={{ position: "absolute", left: L.x, top: L.y, width: L.cw, height: L.ch, display: "flex", flexDirection: L.vertical ? "column" : "row", gap, alignItems: L.vertical ? "stretch" : "center", justifyContent: "center" }}>
      {list.map((t, i) => {
        const word = TOPIC_TITLE[t.id].split(" ")[0];
        const at = i === 0 ? 14 : cueWith(spec, new RegExp(`^(${escape(word)}|${cueHint(t.id)})`, "i"), 14 + i * 50);
        // Supporting lines: the numbers the voice actually says for this topic (chapter labels), then the checks.
        const spoken = t.keys.filter((k) => k !== t.primary && data.metrics[k]?.status === "ok").map((k) => metricLabel(data.metrics[k]!)).filter((l) => spec.labels.includes(l));
        const checks = t.id === "technical" ? failingChecks(data).slice(0, 2).map((c) => `${TECH_NAMES[c.id]?.label ?? c.name} · ${c.affectedPages} pages`) : [];
        const extra = [...spoken, ...checks];
        const tone = variant === "goodToGreat" ? C.good : undefined;
        return <TopicCard key={t.id} topic={t} metrics={data.metrics} width={w} delay={at} extra={extra} tone={tone} />;
      })}
    </div>
  );
};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The first words the script uses for each topic's sentence (see script/lines.ts). */
const cueHint = (id: Topic["id"]) => ({
  speed: "speed", pageOne: "over|most of your keywords|\\d", brandSearch: "you're number one", onPage: "page quality", technical: "behind the scenes|the technical",
  accessibility: "accessibility", links: "links", linkQuality: "the sites linking", linkGrowth: "your linking sites", aiAnswers: "ai answers|aeo",
  localEntity: "local details|geo|ai can", aiCrawlers: "all the main ai", reviewsRating: "customers rate|your google rating", reviewsCount: "you have", aiOverview: "google's ai",
} as Record<string, string>)[id] ?? id;
