/**
 * Topics: the things a script can praise or flag. One topic groups the metrics that tell one story (speed = real-visitor
 * LCP/INP/CLS, explained with the lab test), so three speed metrics can't fill all three "hurting" slots.
 * Grades come only from rules/thresholds.ts. Missing / unreliable / stale metrics never produce a topic grade.
 */
import type { MetricKey, ProjectReportData } from "../data/types";
import { MIN_REVIEWS_FOR_LEAD, MIN_SIZE, PREFER_FIELD_DATA, SEVERITY, THRESHOLDS, WIN_WEIGHT, grade, type Grade } from "../rules/thresholds";

export type TopicId =
  | "speed" | "pageOne" | "brandSearch" | "onPage" | "technical" | "accessibility" | "links" | "linkQuality" | "linkGrowth"
  | "aiAnswers" | "localEntity" | "aiCrawlers" | "reviewsRating" | "reviewsCount" | "aiOverview";

export interface Topic {
  id: TopicId;
  grade: Grade;
  impact: number;
  /** impact × severity (problems) or impact × win weight (wins); 0 when missing. */
  score: number;
  /** Metric that decided the grade. */
  primary: MetricKey | null;
  keys: MetricKey[];
  why: string; // one line for the story log
  /** False: may be mentioned, but never as the hook or the top win (owner: a rating from < 15 reviews). */
  canLead: boolean;
}

const RANK: Record<Grade, number> = { great: 0, good: 1, needs_work: 2, poor: 3, missing: -1 };
const worst = (gs: Grade[]): Grade => gs.filter((g) => g !== "missing").sort((a, b) => RANK[b] - RANK[a])[0] ?? "missing";
export const isWin = (g: Grade) => g === "great" || g === "good";
export const isProblem = (g: Grade) => g === "needs_work" || g === "poor";

/** Fixed tie-break order when two topics score the same (most actionable / most visible first). */
export const TOPIC_ORDER: TopicId[] = ["speed", "reviewsRating", "links", "localEntity", "technical", "onPage", "pageOne", "brandSearch", "aiAnswers", "accessibility", "linkQuality", "linkGrowth", "aiCrawlers", "aiOverview", "reviewsCount"];

/** Topic impact when it isn't a single metric's impact. [practice] */
const BRAND_IMPACT = 3;

export function computeTopics(d: ProjectReportData): Topic[] {
  const M = d.metrics;
  const ok = (k: MetricKey) => M[k]?.status === "ok";
  const g = (k: MetricKey) => grade(M[k]);
  const out: Topic[] = [];
  const add = (id: TopicId, gr: Grade, primary: MetricKey | null, keys: MetricKey[], why: string, impact?: number) => {
    const imp = impact ?? (primary ? THRESHOLDS[primary].impact : 1);
    const score = gr === "missing" ? 0 : isProblem(gr) ? imp * SEVERITY[gr as "poor" | "needs_work"] : imp * WIN_WEIGHT[gr as "great" | "good"];
    out.push({ id, grade: gr, impact: imp, score, primary, keys: keys.filter(ok), why, canLead: true });
  };

  // Speed: real visitors decide when they exist; the lab test only explains.
  const field: MetricKey[] = (["perf.fieldLcp", "perf.fieldInp", "perf.fieldCls"] as MetricKey[]).filter(ok);
  const lab: MetricKey[] = (["perf.lcpMobile", "perf.clsMobile", "perf.tbtMobile"] as MetricKey[]).filter(ok);
  const graders = PREFER_FIELD_DATA && field.length ? field : lab;
  const sg = worst(graders.map(g));
  const sp = graders.find((k) => g(k) === sg) ?? null;
  add("speed", sg, sp, [...graders, ...(field.length ? lab : []), "perf.mobileScore", "perf.desktopScore"],
    field.length ? `graded by real visitors (${graders.join(", ")}); lab used to explain` : "no real-visitor data: graded by Google's lab test", 5);

  // Keywords on page one (needs enough keywords to be a fair share).
  const kwOk = ok("keywords.total") && (M["keywords.total"]!.value as number) >= MIN_SIZE.trendKeywords;
  add("pageOne", kwOk ? g("keywords.top10Share") : "missing", "keywords.top10Share", ["keywords.top10", "keywords.total", "keywords.top10Share"],
    kwOk ? "share of ranking keywords on page one" : `fewer than ${MIN_SIZE.trendKeywords} ranking keywords`);

  // Found first for your own name (reliable brand keywords at #1).
  const brand1 = d.topKeywords.filter((k) => k.isBrand && k.position === 1 && !k.unreliable);
  add("brandSearch", brand1.length >= 2 ? "great" : brand1.length === 1 ? "good" : "missing", null, ["keywords.total"],
    `${brand1.length} reliable brand keywords at #1 in the top keywords`, BRAND_IMPACT);

  add("onPage", g("audit.onPageIssuesPerPage"), "audit.onPageIssuesPerPage", ["audit.onPageIssues", "audit.onPageHigh", "audit.pagesCrawled"], "On-Page issues per checked page");
  add("technical", g("audit.technicalPassed"), "audit.technicalPassed", ["audit.technicalPassed"], "technical checks passed");
  add("accessibility", g("audit.accessibilityTypes"), "audit.accessibilityTypes", ["audit.accessibilityTypes"], "accessibility issue types");

  // Links: really broken + blocked to the checker (a server setting, never poor on its own).
  const anyBlocked = ok("backlinks.blockedToChecker") && (M["backlinks.blockedToChecker"]!.value as number) > 0;
  const lg = anyBlocked ? worst([g("backlinks.brokenShare"), "needs_work"]) : g("backlinks.brokenShare");
  const lp: MetricKey = g("backlinks.brokenShare") === lg ? "backlinks.brokenShare" : "backlinks.blockedToChecker";
  add("links", ok("backlinks.brokenShare") ? lg : "missing", lp, ["backlinks.broken", "backlinks.brokenShare", "backlinks.blockedToChecker", "backlinks.total"], "really broken backlinks + blocked to checker");

  const lq = worst([g("backlinks.spamScore"), g("backlinks.toxicShare")]);
  add("linkQuality", lq, g("backlinks.toxicShare") === lq ? "backlinks.toxicShare" : "backlinks.spamScore", ["backlinks.spamScore", "backlinks.toxicShare", "backlinks.referringDomains"], "spam score + share of spammy linking sites");

  const rdBig = ok("backlinks.referringDomains") && (M["backlinks.referringDomains"]!.value as number) >= 20;
  add("linkGrowth", rdBig ? g("backlinks.referringDomainsNet30") : "missing", "backlinks.referringDomainsNet30", ["backlinks.referringDomains", "backlinks.referringDomainsNet30"], rdBig ? "30-day net change in linking sites" : "fewer than 20 linking sites");

  add("aiAnswers", g("area.aeo"), "area.aeo", ["area.aeo", "ai.questionHeadingShare", "ai.faqSchemaPages"], "AEO score");
  add("localEntity", g("area.geo"), "area.geo", ["area.geo"], "GEO score");
  add("aiCrawlers", g("ai.botsAllowed"), "ai.botsAllowed", ["ai.botsAllowed", "ai.llmsTxt"], "AI crawlers allowed (never poor)");
  add("reviewsRating", g("gbp.rating"), "gbp.rating", ["gbp.rating", "gbp.reviewCount"], "Google rating");
  const reviews = ok("gbp.reviewCount") ? (M["gbp.reviewCount"]!.value as number) : 0;
  if (reviews < MIN_REVIEWS_FOR_LEAD) { const t = out[out.length - 1]; t.canLead = false; t.why += ` (only ${reviews} reviews: can't lead)`; }
  add("reviewsCount", g("gbp.reviewCount"), "gbp.reviewCount", ["gbp.reviewCount", "gbp.replyRate"], "number of Google reviews");
  add("aiOverview", g("ai.aioAppearance"), "ai.aioAppearance", ["ai.aioAppearance"], "appearance in Google AI Overviews");
  return out;
}

const byScore = (a: Topic, b: Topic) => b.score - a.score || b.impact - a.impact || TOPIC_ORDER.indexOf(a.id) - TOPIC_ORDER.indexOf(b.id);
/** Wins by score; a win that can't lead goes after every win that can. */
export const rankWins = (ts: Topic[]) => ts.filter((t) => isWin(t.grade)).sort((a, b) => Number(b.canLead) - Number(a.canLead) || byScore(a, b));
export const rankProblems = (ts: Topic[]) => ts.filter((t) => isProblem(t.grade)).sort(byScore);
