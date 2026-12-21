/**
 * ONE place to tune how every metric is graded and how much it matters. Edit numbers here only.
 *
 * Grade: great / good / needs_work / poor / missing (missing = status is not "ok": not connected, no data or unreliable).
 * Colour in the video: great + good = green, needs_work = amber, poor = red, missing = grey. Same as the dashboard tones.
 *
 * basis:
 *   "app"      = copied from the odito app, so the video matches the page (file noted)
 *   "standard" = Google / Lighthouse / Core Web Vitals published thresholds
 *   "practice" = proposed rule of thumb, TO BE CONFIRMED by the owner
 *
 * impact (1–5) = how much the metric matters to the business. The story engine ranks problems by impact × severity
 * (poor = 3, needs_work = 2) and wins by impact × (great = 2, good = 1).
 */
import type { Metric, MetricKey } from "../data/types";

export type Grade = "great" | "good" | "needs_work" | "poor" | "missing";
export type Basis = "app" | "standard" | "practice";

/** higher = value ≥ cut is that grade; lower = value ≤ cut is that grade. `great` is optional (no great tier). */
export type Rule =
  | { kind: "higher"; great?: number; good: number; needsWork: number }
  | { kind: "lower"; great?: number; good: number; needsWork: number }
  | { kind: "present" } // value truthy = good, falsy = needs_work
  | { kind: "info" }; // context only, never graded as a win or a problem

export interface Threshold {
  rule: Rule;
  impact: 1 | 2 | 3 | 4 | 5;
  basis: Basis;
  note: string;
}

// The dashboard's tones (frontend/lib/score-tone.js): ≥70 good, 50–69 fair, <50 poor. "great" ≥90 is our extra tier.
const AREA: Rule = { kind: "higher", great: 90, good: 70, needsWork: 50 };
// Lighthouse category bands (frontend/lib/pagespeed/metrics.js scoreBand): 90+ good, 50–89 needs improvement, <50 poor.
const LIGHTHOUSE: Rule = { kind: "higher", great: 95, good: 90, needsWork: 50 };
// Trend in percent change. Negative = drop.
const TREND: Rule = { kind: "higher", great: 10, good: -5, needsWork: -20 };

export const THRESHOLDS: Record<MetricKey, Threshold> = {
  // ── 12 dashboard areas ────────────────────────────────────────────────────────────────────────────────────────
  "area.onPage": { rule: AREA, impact: 3, basis: "app", note: "dashboard tones 70/50" },
  "area.technical": { rule: AREA, impact: 3, basis: "app", note: "dashboard tones 70/50" },
  "area.accessibility": { rule: AREA, impact: 2, basis: "app", note: "the app shows no score today → always missing" },
  "area.performance": { rule: AREA, impact: 5, basis: "app", note: "grid card = mobile Lighthouse score, coloured with the dashboard's 70/50 (Performance page uses 90/50)" },
  "area.keywordRanking": { rule: { kind: "info" }, impact: 3, basis: "app", note: "the card shows a count ('3 tracked'), not a score" },
  "area.searchConsole": { rule: { kind: "info" }, impact: 4, basis: "app", note: "connection card" },
  "area.analytics": { rule: { kind: "info" }, impact: 4, basis: "app", note: "connection card" },
  "area.businessProfile": { rule: { kind: "info" }, impact: 4, basis: "app", note: "connection card" },
  "area.aiVisibility": { rule: AREA, impact: 2, basis: "app", note: "average of AEO, AISO, GEO" },
  "area.aeo": { rule: AREA, impact: 2, basis: "app", note: "dashboard 70/50 (the AEO hub's own cards use 70/40, aiHubController.js:409)" },
  "area.aiso": { rule: AREA, impact: 2, basis: "app", note: "dashboard 70/50" },
  "area.geo": { rule: AREA, impact: 3, basis: "app", note: "dashboard 70/50; local businesses → impact 3" },

  // ── Site audit ───────────────────────────────────────────────────────────────────────────────────────────────
  "audit.pagesCrawled": { rule: { kind: "info" }, impact: 1, basis: "practice", note: "below SMALL_AUDIT_PAGES the script says 'based on N pages'" },
  "audit.pagesDiscovered": { rule: { kind: "info" }, impact: 1, basis: "practice", note: "context" },
  "audit.onPageIssues": { rule: { kind: "info" }, impact: 3, basis: "practice", note: "graded per page (audit.onPageIssuesPerPage): a count depends on how many pages were crawled" },
  "audit.onPageHigh": { rule: { kind: "info" }, impact: 3, basis: "practice", note: "context for the issues line" },
  "audit.onPageIssuesPerPage": { rule: { kind: "lower", great: 1, good: 3, needsWork: 6 }, impact: 3, basis: "practice", note: "On-Page issues ÷ pages crawled" },
  "audit.totalIssues": { rule: { kind: "info" }, impact: 1, basis: "app", note: "all categories incl. accessibility; never compared with the On-Page count" },
  "audit.technicalPassed": { rule: { kind: "higher", great: 100, good: 80, needsWork: 50 }, impact: 3, basis: "practice", note: "% of technical checks passed" },
  "audit.accessibilityTypes": { rule: { kind: "lower", great: 0, good: 2, needsWork: 5 }, impact: 2, basis: "practice", note: "accessibility issue types found" },
  "audit.accessibilityFindings": { rule: { kind: "info" }, impact: 1, basis: "app", note: "context" },

  // ── Performance ──────────────────────────────────────────────────────────────────────────────────────────────
  "perf.mobileScore": { rule: LIGHTHOUSE, impact: 5, basis: "standard", note: "Lighthouse 90/50; 'great' ≥95 (owner)" },
  "perf.desktopScore": { rule: LIGHTHOUSE, impact: 3, basis: "standard", note: "Lighthouse 90/50" },
  "perf.lcpMobile": { rule: { kind: "lower", great: 1.5, good: 2.5, needsWork: 4 }, impact: 5, basis: "standard", note: "seconds; CWV 2.5/4.0. LAB: graded only when there is no real-visitor LCP; otherwise used to explain ('in Google's test')" },
  "perf.lcpDesktop": { rule: { kind: "lower", great: 1.5, good: 2.5, needsWork: 4 }, impact: 3, basis: "standard", note: "seconds" },
  "perf.fcpMobile": { rule: { kind: "lower", great: 1, good: 1.8, needsWork: 3 }, impact: 2, basis: "standard", note: "seconds; 1.8/3.0" },
  "perf.tbtMobile": { rule: { kind: "lower", great: 100, good: 200, needsWork: 600 }, impact: 3, basis: "standard", note: "ms; 200/600" },
  "perf.clsMobile": { rule: { kind: "lower", great: 0.05, good: 0.1, needsWork: 0.25 }, impact: 3, basis: "standard", note: "0.1/0.25" },
  "perf.ttfbMobile": { rule: { kind: "lower", great: 0.4, good: 0.8, needsWork: 1.8 }, impact: 2, basis: "standard", note: "seconds; 0.8/1.8" },
  "perf.lighthouseAccessibility": { rule: LIGHTHOUSE, impact: 2, basis: "standard", note: "Lighthouse 90/50" },
  "perf.fieldLcp": { rule: { kind: "lower", great: 1.5, good: 2.5, needsWork: 4 }, impact: 5, basis: "standard", note: "real visitors (Chrome, 28-day p75). GRADES speed whenever it exists (owner)" },
  "perf.fieldInp": { rule: { kind: "lower", great: 100, good: 200, needsWork: 500 }, impact: 3, basis: "standard", note: "ms; 200/500" },
  "perf.fieldCls": { rule: { kind: "lower", great: 0.05, good: 0.1, needsWork: 0.25 }, impact: 3, basis: "standard", note: "0.1/0.25" },

  // ── Organic search (estimates) ───────────────────────────────────────────────────────────────────────────────
  "traffic.organic": { rule: { kind: "info" }, impact: 5, basis: "practice", note: "an absolute visit count has no fair cut-off across businesses; the trend is graded" },
  "traffic.value": { rule: { kind: "info" }, impact: 2, basis: "practice", note: "USD estimate; never converted without a rate source" },
  "traffic.peak": { rule: { kind: "info" }, impact: 1, basis: "practice", note: "context for the trend" },
  "traffic.changeFromPeak": { rule: { kind: "higher", good: -10, needsWork: -25 }, impact: 5, basis: "practice", note: "% vs the highest of the last 13 months (no 'great': at the peak = good)" },
  "traffic.changeFromPrevious": { rule: TREND, impact: 4, basis: "practice", note: "% vs the previous month" },
  "keywords.total": { rule: { kind: "info" }, impact: 3, basis: "practice", note: "context" },
  "keywords.top10": { rule: { kind: "info" }, impact: 4, basis: "practice", note: "graded as a share (keywords.top10Share)" },
  "keywords.top10Share": { rule: { kind: "higher", great: 40, good: 25, needsWork: 10 }, impact: 4, basis: "practice", note: "% of ranking keywords on page one" },
  "keywords.changeFromPeak": { rule: { kind: "higher", good: -10, needsWork: -25 }, impact: 3, basis: "practice", note: "% vs the 13-month peak" },
  "keywords.changeFromPrevious": { rule: TREND, impact: 3, basis: "practice", note: "% vs the previous month (monthly totals, not new−lost)" },
  "keywords.top10ChangeFromPeak": { rule: { kind: "info" }, impact: 3, basis: "practice", note: "page-one keywords now vs in the month of the keyword peak: tells a deep-tail drop from a real one" },
  "keywords.tracked": { rule: { kind: "info" }, impact: 2, basis: "practice", note: "tracked keyword rows are graded one by one: #1–3 great, 4–10 good, 11–20 needs work, >20 poor" },

  // ── Competitor ───────────────────────────────────────────────────────────────────────────────────────────────
  "competitor.trafficRatio": { rule: { kind: "lower", great: 0.8, good: 1.25, needsWork: 2 }, impact: 4, basis: "practice", note: "their est. traffic ÷ yours. ≤0.8 = you lead clearly; ≤1.25 = about even" },
  "competitor.keywordRatio": { rule: { kind: "lower", great: 0.8, good: 1.25, needsWork: 2 }, impact: 3, basis: "practice", note: "their keywords ÷ yours" },
  "competitor.sharedKeywords": { rule: { kind: "info" }, impact: 1, basis: "practice", note: "context" },
  "competitor.trafficGap": { rule: { kind: "info" }, impact: 4, basis: "practice", note: "their est. traffic − yours (spoken only when behind and ratio ≤ COMPETITOR_MAX_RATIO)" },

  // ── Backlinks ────────────────────────────────────────────────────────────────────────────────────────────────
  "backlinks.domainRank": { rule: { kind: "info" }, impact: 1, basis: "practice", note: "never graded on its own (owner); neutral unless a competitor rank is stored" },
  "backlinks.total": { rule: { kind: "info" }, impact: 1, basis: "practice", note: "context" },
  "backlinks.referringDomains": { rule: { kind: "info" }, impact: 3, basis: "practice", note: "context; graded via net change" },
  "backlinks.referringDomainsNet30": { rule: { kind: "higher", great: 5, good: 0, needsWork: -5 }, impact: 3, basis: "practice", note: "(new − lost in 30 days) ÷ linking sites, %" },
  "backlinks.brokenShare": { rule: { kind: "lower", great: 2, good: 5, needsWork: 10 }, impact: 3, basis: "practice", note: "% of backlinks to pages that really fail (excludes blocked-to-checker)" },
  "backlinks.blockedToChecker": { rule: { kind: "lower", good: 0, needsWork: Number.MAX_SAFE_INTEGER }, impact: 3, basis: "practice", note: "backlinks to pages that answer 403 to the link checker but load in odito's own audit: a server setting, never 'broken', never poor (owner)" },
  "backlinks.broken": { rule: { kind: "info" }, impact: 3, basis: "practice", note: "graded as a share" },
  "backlinks.spamScore": { rule: { kind: "lower", great: 5, good: 10, needsWork: 30 }, impact: 3, basis: "practice", note: "0–100, lower is better; 30 = the app's toxic line (rd-toxic-count spamAbove 30)" },
  "backlinks.toxicShare": { rule: { kind: "lower", great: 5, good: 10, needsWork: 25 }, impact: 2, basis: "practice", note: "% of linking sites with spam score > 30" },
  "backlinks.dofollowShare": { rule: { kind: "higher", great: 70, good: 50, needsWork: 30 }, impact: 1, basis: "practice", note: "% of linking sites that pass value" },
  "backlinks.linkedErrorPages": { rule: { kind: "info" }, impact: 2, basis: "practice", note: "context for broken links" },
  "anchors.outOfRange": { rule: { kind: "lower", great: 0, good: 1, needsWork: 2 }, impact: 2, basis: "app", note: "anchor types outside the app's typical ranges (anchorMix.js TYPICAL_RANGES); exact-match above 10% → poor regardless" },

  // ── AI search ────────────────────────────────────────────────────────────────────────────────────────────────
  "ai.botsAllowed": { rule: { kind: "higher", good: 5, needsWork: 0 }, impact: 2, basis: "practice", note: "of 5 AI crawlers allowed. Never poor (owner): 'if this isn't on purpose, here's how to allow them'" },
  "ai.llmsTxt": { rule: { kind: "present" }, impact: 1, basis: "practice", note: "missing = needs_work, never poor" },
  "ai.questionHeadingShare": { rule: { kind: "higher", great: 30, good: 20, needsWork: 10 }, impact: 2, basis: "practice", note: "% of H2 headings phrased as questions" },
  "ai.faqSchemaPages": { rule: { kind: "higher", good: 1, needsWork: 0 }, impact: 1, basis: "practice", note: "0 = poor only if the page has a visible FAQ; otherwise needs_work (story decides)" },
  "ai.aioAppearance": { rule: AREA, impact: 3, basis: "app", note: "% of the 5 questions where you appear; dashboard tones" },

  // ── Google accounts ──────────────────────────────────────────────────────────────────────────────────────────
  "gsc.clicks": { rule: { kind: "info" }, impact: 5, basis: "practice", note: "real clicks, last 28/30 days" },
  "gsc.impressions": { rule: { kind: "info" }, impact: 2, basis: "practice", note: "context" },
  "gsc.avgPosition": { rule: { kind: "info" }, impact: 2, basis: "practice", note: "display only, not graded (owner)" },
  "gsc.clicksChange": { rule: TREND, impact: 5, basis: "practice", note: "% vs the previous period" },
  "ga.users": { rule: { kind: "info" }, impact: 4, basis: "practice", note: "real visitors" },
  "ga.sessions": { rule: { kind: "info" }, impact: 2, basis: "practice", note: "context" },
  "ga.usersChange": { rule: TREND, impact: 4, basis: "practice", note: "% vs the previous period" },
  "gbp.rating": { rule: { kind: "higher", great: 4.7, good: 4.3, needsWork: 3.8 }, impact: 5, basis: "practice", note: "stars; for clinics the rating drives calls" },
  "gbp.reviewCount": { rule: { kind: "higher", great: 200, good: 50, needsWork: 15 }, impact: 2, basis: "practice", note: "reviews on the connected listing" },
  "gbp.replyRate": { rule: { kind: "higher", great: 90, good: 60, needsWork: 25 }, impact: 3, basis: "practice", note: "% of reviews answered" },
  "gbp.actions": { rule: { kind: "info" }, impact: 4, basis: "practice", note: "calls + directions + website clicks, 30 days" },

  // ── Fixing ───────────────────────────────────────────────────────────────────────────────────────────────────
  "fix.autoFixAvailable": { rule: { kind: "info" }, impact: 1, basis: "app", note: "true only with WordPress (SEO Bridge) or Wix connected; still needs approval → say 'one click', never 'automatic'" },
};

/** |change| at or above this (%) MUST be mentioned in the Trend chapter, up or down. */
export const MUST_MENTION_CHANGE_PCT = 20;
/** Fewer crawled pages than this → the script says "based on the N pages we checked". */
export const SMALL_AUDIT_PAGES = 10;
/** Tracked keyword vs Labs position difference above this → both marked unreliable for that keyword. */
export const RANK_DISAGREEMENT = 10;
/** [practice] Below these sizes a ratio or a % change is noise, so the metric becomes "no_data" (reason says why). */
export const MIN_SIZE = {
  trendTraffic: 100, // est. visits/month: the larger of current and peak must reach this before traffic trends are used
  trendKeywords: 20, // ranking keywords, same rule for keyword trends
  competitorTraffic: 100, // est. visits/month: BOTH sites must reach this before visits are compared
  competitorKeywords: 20, // ranking keywords, BOTH sites, before keyword counts are compared
  gscClicksTrend: 20, // clicks in the previous 30 days before a % change is used
};
/** Data older than STALE_DAYS (vs the read date) stays usable, but the script says its date ("as of 14 September").
 *  Older than DROP_DAYS: not used at all, status "stale", shown as "needs a fresh scan". (owner) */
export const STALE_DAYS = 45;
export const DROP_DAYS = 90;
/** More than this share of usable metrics older than STALE_DAYS → the date is said ONCE near the start, and the
 *  generator warns "most data is stale, re-scan recommended before sending" (owner). */
export const STALE_MAJORITY = 0.5;
/** Peak sanity (owner): a peak more than RATIO× the current value must be backed by MONTHS consecutive months within
 *  NEAR of it (0.75 = at least 75% of the peak), otherwise the "vs peak" change is marked unreliable. */
export const PEAK_SANITY = { ratio: 3, months: 2, near: 0.75 } as const;
/** A must-mention change this big (%, either direction) can be the hook (owner). */
export const HOOK_TREND_PCT = 40;
/** When total keywords fall but page-one keywords move less than this (%), say the drop is outside page one. */
export const PAGE_ONE_STEADY_PCT = 20;
/** A Google rating with fewer reviews can't be the hook or the top win; it's still said, with the count (owner). */
export const MIN_REVIEWS_FOR_LEAD = 15;
/** Every length target allows this many seconds either side (owner). */
export const LENGTH_TOLERANCE = 5;
/** The quick-wins scene holds at least this long, voice or not (owner). */
export const FIXLIST_MIN_SECONDS = 10;
/** Competitor more than this many times bigger: no gap number, "a much larger site" (owner). */
export const COMPETITOR_MAX_RATIO = 10;
/** Speed is graded by real-visitor (Chrome UX) data when it exists; lab data then only explains (owner). */
export const PREFER_FIELD_DATA = true;
/** Video length targets (seconds). */
export const LENGTH = { target: [90, 150] as const, short: [45, 90] as const };
/** Severity multipliers for ranking problems / wins. */
export const SEVERITY = { poor: 3, needs_work: 2 } as const;
export const WIN_WEIGHT = { great: 2, good: 1 } as const;

/** Tracked-keyword rank grade (lower position is better). [practice] */
export const RANK_RULE: Rule = { kind: "lower", great: 3, good: 10, needsWork: 20 };

export function gradeValue(rule: Rule, value: number | string | boolean | null | undefined): Grade {
  if (value === null || value === undefined) return "missing";
  if (rule.kind === "info") return "missing";
  if (rule.kind === "present") return value ? "good" : "needs_work";
  const v = Number(value);
  if (!Number.isFinite(v)) return "missing";
  if (rule.kind === "higher") {
    if (rule.great !== undefined && v >= rule.great) return "great";
    if (v >= rule.good) return "good";
    if (v >= rule.needsWork) return "needs_work";
    return "poor";
  }
  if (rule.great !== undefined && v <= rule.great) return "great";
  if (v <= rule.good) return "good";
  if (v <= rule.needsWork) return "needs_work";
  return "poor";
}

/** Grade a metric. Anything not "ok" (not connected, no data, unreliable) is "missing" and is never praised or blamed. */
export function grade(metric: Metric | undefined): Grade {
  if (!metric || metric.status !== "ok") return "missing";
  return gradeValue(THRESHOLDS[metric.key].rule, metric.value);
}

/** True for metrics that are graded (not info-only). */
export const isGraded = (key: MetricKey) => THRESHOLDS[key].rule.kind !== "info";
