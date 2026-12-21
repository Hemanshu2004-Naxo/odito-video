/**
 * On-screen labels: short card text (number + unit + target), separate from the subtitles (the full voice text).
 * Every label is under LABEL_MAX characters; a longer one drops its target, and the generator warns if it's still long.
 */
import type { Metric, MetricKey, ProjectReportData } from "../data/types";
import { THRESHOLDS } from "../rules/thresholds";

export const LABEL_MAX = 40;

const SHORT: Partial<Record<MetricKey, string>> = {
  "area.onPage": "On-Page", "area.technical": "Technical", "area.accessibility": "Accessibility", "area.performance": "Performance",
  "area.keywordRanking": "Keyword ranking", "area.searchConsole": "Search Console", "area.analytics": "Analytics", "area.businessProfile": "Business Profile",
  "area.aiVisibility": "AI Visibility", "area.aeo": "AEO", "area.aiso": "AISO", "area.geo": "GEO",
  "audit.pagesCrawled": "Pages checked", "audit.onPageIssues": "On-Page issues", "audit.onPageIssuesPerPage": "Issues per page",
  "audit.technicalPassed": "Technical checks", "audit.accessibilityTypes": "Accessibility issue types",
  "perf.mobileScore": "Mobile score", "perf.desktopScore": "Desktop score",
  "perf.fieldLcp": "Phone load (real)", "perf.lcpMobile": "Phone load (test)", "perf.fieldInp": "Tap response (real)",
  "perf.tbtMobile": "Page frozen (test)", "perf.fieldCls": "Layout shift (real)", "perf.clsMobile": "Layout shift (test)",
  "traffic.organic": "Est. visits/month", "traffic.peak": "Peak visits (est.)", "traffic.changeFromPeak": "Visits vs peak",
  "traffic.changeFromPrevious": "Visits vs last month",
  "keywords.total": "Ranking keywords", "keywords.top10": "Page-one keywords", "keywords.top10Share": "On page one",
  "keywords.changeFromPeak": "Keywords vs peak", "keywords.changeFromPrevious": "Keywords vs last month", "keywords.top10ChangeFromPeak": "Page one vs peak",
  "competitor.keywordRatio": "Their keywords", "competitor.trafficRatio": "Their visits", "competitor.trafficGap": "Visit gap/month",
  "competitor.sharedKeywords": "Shared searches",
  "backlinks.broken": "Links to dead pages", "backlinks.brokenShare": "Links to dead pages", "backlinks.blockedToChecker": "Links blocked to checker",
  "backlinks.referringDomainsNet30": "Linking sites, 30 days", "backlinks.spamScore": "Spam score", "backlinks.toxicShare": "Spammy linking sites",
  "ai.botsAllowed": "AI crawlers allowed", "ai.questionHeadingShare": "Question headings", "ai.aioAppearance": "In AI Overviews",
  "gsc.clicks": "Search clicks", "gsc.impressions": "Search appearances", "gsc.clicksChange": "Clicks change",
  "gbp.rating": "Google rating", "gbp.reviewCount": "Google reviews", "gbp.replyRate": "Reviews answered",
};

/** Metrics whose "good" line is worth showing as a target on the card. */
const SHOW_TARGET = (k: MetricKey) => k.startsWith("perf.") || k.startsWith("area.") ||
  ["audit.onPageIssuesPerPage", "backlinks.brokenShare", "keywords.top10Share", "gbp.rating", "ai.questionHeadingShare"].includes(k);

function target(m: Metric): string {
  const r = THRESHOLDS[m.key].rule;
  if (!SHOW_TARGET(m.key) || (r.kind !== "lower" && r.kind !== "higher")) return "";
  const u = m.unit === "s" ? " s" : m.unit === "ms" ? " ms" : m.unit === "%" ? "%" : "";
  return r.kind === "lower" ? ` · target ≤${r.good}${u}` : m.unit === "/100" ? ` · target ${r.good}+` : ` · target ${r.good}${u}+`;
}

export function metricLabel(m: Metric): string {
  const name = SHORT[m.key] ?? m.label;
  const value = m.status === "ok" ? (/\d/.test(m.displayText) ? m.displayText + (m.unit === "/100" ? "/100" : "") : `· ${m.displayText.toLowerCase()}`) : m.status === "not_connected" ? "· connect" : m.status === "unreliable" || m.status === "stale" ? "· updating" : "· no data";
  const full = `${name} ${value}${m.status === "ok" ? target(m) : ""}`;
  return full.length <= LABEL_MAX ? full : `${name} ${value}`;
}

export function labelsFor(d: ProjectReportData, keys: MetricKey[]): string[] {
  return [...new Set(keys)].map((k) => d.metrics[k]).filter((m): m is Metric => !!m).map(metricLabel);
}
