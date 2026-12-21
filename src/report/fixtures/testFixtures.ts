/**
 * ⚠ TEST DATA ONLY. These projects don't exist. Every fixture has meta.isTestFixture = true, a ".test" domain and a
 * name starting "TEST", and the renderer must refuse to make a client video from them.
 * They exist to prove the story engine adapts: strong (all connected, ahead of a user-added competitor),
 * weak (slow, falling, behind, nothing connected), brand-new (almost no data yet).
 */
import type { Connection, Metric, MetricKey, MetricSource, ProjectReportData, TechnicalCheck } from "../data/types";

const AREAS: MetricKey[] = ["area.onPage", "area.technical", "area.accessibility", "area.performance", "area.keywordRanking", "area.searchConsole", "area.analytics", "area.businessProfile", "area.aiVisibility", "area.aeo", "area.aiso", "area.geo"];
const ALL_KEYS: MetricKey[] = [
  ...AREAS,
  "audit.pagesCrawled", "audit.pagesDiscovered", "audit.onPageIssues", "audit.onPageHigh", "audit.onPageIssuesPerPage", "audit.totalIssues", "audit.technicalPassed", "audit.accessibilityTypes", "audit.accessibilityFindings",
  "perf.mobileScore", "perf.desktopScore", "perf.lcpMobile", "perf.lcpDesktop", "perf.fcpMobile", "perf.tbtMobile", "perf.clsMobile", "perf.ttfbMobile", "perf.lighthouseAccessibility", "perf.fieldLcp", "perf.fieldInp", "perf.fieldCls",
  "traffic.organic", "traffic.value", "traffic.peak", "traffic.changeFromPeak", "traffic.changeFromPrevious",
  "keywords.total", "keywords.top10", "keywords.top10Share", "keywords.changeFromPeak", "keywords.changeFromPrevious", "keywords.tracked", "keywords.top10ChangeFromPeak",
  "competitor.keywordRatio", "competitor.trafficRatio", "competitor.sharedKeywords", "competitor.trafficGap",
  "backlinks.domainRank", "backlinks.total", "backlinks.referringDomains", "backlinks.referringDomainsNet30", "backlinks.brokenShare", "backlinks.broken", "backlinks.spamScore", "backlinks.toxicShare", "backlinks.dofollowShare", "backlinks.linkedErrorPages", "backlinks.blockedToChecker", "anchors.outOfRange",
  "ai.botsAllowed", "ai.llmsTxt", "ai.questionHeadingShare", "ai.faqSchemaPages", "ai.aioAppearance",
  "gsc.clicks", "gsc.impressions", "gsc.avgPosition", "gsc.clicksChange", "ga.users", "ga.sessions", "ga.usersChange",
  "gbp.rating", "gbp.reviewCount", "gbp.replyRate", "gbp.actions", "fix.autoFixAvailable",
];

/** [value, displayText, unit?, isEstimate?] */
type V = [number, string, string?, boolean?];
const SRC: Record<string, MetricSource> = { area: "odito score", audit: "Site audit", perf: "Lighthouse", traffic: "DataForSEO Labs", keywords: "DataForSEO Labs", competitor: "DataForSEO Labs", backlinks: "DataForSEO Backlinks", anchors: "DataForSEO Backlinks", ai: "Site audit", gsc: "Google Search Console", ga: "Google Analytics", gbp: "Google Business Profile", fix: "Connection" };

function build(o: {
  id: string; name: string; domain: string; date: string;
  connections: ProjectReportData["connections"]; values: Partial<Record<MetricKey, V>>;
  history?: ProjectReportData["history"]; competitor?: ProjectReportData["competitor"]; issueTypes?: ProjectReportData["issueTypes"];
  topKeywords?: ProjectReportData["topKeywords"];
  failing?: [string, "Warning" | "Critical", number][]; // technical checks that fail; the other of the 10 pass
}): ProjectReportData {
  const conn: Record<string, Connection | string> = { gsc: o.connections.searchConsole, ga: o.connections.analytics, gbp: o.connections.businessProfile, fix: o.connections.cms === "none" ? "not_connected" : "connected" };
  const metrics: Partial<Record<MetricKey, Metric>> = {};
  for (const key of ALL_KEYS) {
    const v = o.values[key];
    const group = key.split(".")[0];
    const owner = ({ "area.searchConsole": "gsc", "area.analytics": "ga", "area.businessProfile": "gbp" } as Record<string, string>)[key] ?? group;
    const missing = conn[owner] === "not_connected" ? "not_connected" : "no_data";
    metrics[key] = v
      ? { key, label: key, value: v[0], displayText: v[1], unit: v[2], date: o.date, source: key.startsWith("perf.field") ? "Chrome UX Report" : SRC[group], isEstimate: Boolean(v[3]), status: "ok", route: "/app/dashboard" }
      : { key, label: key, value: null, displayText: missing === "not_connected" ? "Not connected" : "No data yet", date: null, source: SRC[group], isEstimate: false, status: missing, route: "/app/dashboard", reason: missing === "not_connected" ? "not connected" : "test fixture: not set" };
  }
  return {
    meta: { projectId: o.id, name: o.name, domain: o.domain, market: "TEST · en", readOn: "2026-12-09", isTestFixture: true },
    connections: o.connections, metrics, areaOrder: AREAS, history: o.history ?? [], keywordBuckets: null, topKeywords: o.topKeywords ?? [], trackedKeywords: [],
    competitor: o.competitor ?? null, issueTypes: o.issueTypes ?? [], anchorMix: null,
    technicalChecks: o.values["audit.technicalPassed"] ? TECH_IDS.map((id): TechnicalCheck => { const f = o.failing?.find((x) => x[0] === id); return { id, name: id, status: f ? f[1] : "OK", affectedPages: f ? f[2] : 0, message: "test fixture" }; }) : [],
    checks: [{ id: "test-fixture", result: "label", detail: "TEST DATA: invented numbers, never for a client video", marked: [] }],
  };
}

const TECH_IDS = ["ssl_certificate", "security_headers", "canonical_tags", "robots_txt", "noindex_tags", "h1_tags", "structured_data", "mobile_friendliness", "xml_sitemap", "og_social_tags"];
const S = "/100";
export const strong = build({
  id: "test-fixture-strong-0001", name: "TEST Brightline Dental", domain: "brightline-dental.test", date: "2026-12-01",
  connections: { searchConsole: "connected", analytics: "connected", businessProfile: "connected", cms: "wordpress" },
  values: {
    "area.onPage": [91, "91", S], "area.technical": [88, "88", S], "area.performance": [82, "82", S], "area.keywordRanking": [12, "12 tracked"],
    "area.searchConsole": [1, "Connected"], "area.analytics": [1, "Connected"], "area.businessProfile": [1, "Connected"],
    "area.aiVisibility": [77, "77", S], "area.aeo": [74, "74", S], "area.aiso": [86, "86", S], "area.geo": [71, "71", S],
    "audit.pagesCrawled": [48, "48"], "audit.onPageIssues": [41, "41"], "audit.onPageIssuesPerPage": [0.9, "0.9"], "audit.technicalPassed": [90, "9 of 10"], "audit.accessibilityTypes": [1, "1"],
    "perf.mobileScore": [82, "82", S], "perf.desktopScore": [97, "97", S], "perf.lcpMobile": [2.8, "2.8 s", "s"], "perf.clsMobile": [0.04, "0.04"], "perf.tbtMobile": [180, "180 ms", "ms"],
    "perf.fieldLcp": [1.4, "1.4 s", "s"], "perf.fieldInp": [90, "90 ms", "ms"], "perf.fieldCls": [0.03, "0.03"],
    "traffic.organic": [5420, "5,420", "visits/month", true], "traffic.peak": [5420, "5,420", undefined, true], "traffic.changeFromPeak": [0, "0%", "%", true], "traffic.changeFromPrevious": [12.4, "+12.4%", "%", true],
    "keywords.total": [640, "640"], "keywords.top10": [301, "301"], "keywords.top10Share": [47, "47%", "%"], "keywords.changeFromPrevious": [8.1, "+8.1%", "%"], "keywords.changeFromPeak": [0, "0%", "%"], "keywords.top10ChangeFromPeak": [0, "0%", "%"],
    "competitor.keywordRatio": [0.62, "0.6×"], "competitor.trafficRatio": [0.71, "0.7×", undefined, true], "competitor.sharedKeywords": [220, "220"],
    "backlinks.total": [3100, "3,100"], "backlinks.referringDomains": [240, "240"], "backlinks.referringDomainsNet30": [6.2, "+6.2%", "%"], "backlinks.brokenShare": [1.2, "1.2%", "%"], "backlinks.broken": [37, "37"], "backlinks.blockedToChecker": [0, "0"],
    "backlinks.spamScore": [4, "4", S], "backlinks.toxicShare": [3.1, "3.1%", "%"],
    "ai.botsAllowed": [5, "5 of 5"], "ai.questionHeadingShare": [24, "29 of 120"], "ai.faqSchemaPages": [8, "8"],
    "gsc.clicks": [2140, "2,140"], "gsc.impressions": [61200, "61.2K"], "gsc.avgPosition": [9.4, "9.4"], "gsc.clicksChange": [6.3, "+6.3%", "%"],
    "ga.users": [3910, "3,910"], "ga.usersChange": [4.8, "+4.8%", "%"],
    "gbp.rating": [4.8, "4.8★"], "gbp.reviewCount": [212, "212"], "gbp.replyRate": [96, "96%", "%"], "fix.autoFixAvailable": [1, "WordPress connected"],
  },
  history: [{ month: "2026-10", traffic: 4820, keywords: 592, top10: 270, fromPage: null }, { month: "2026-11", traffic: 5420, keywords: 640, top10: 301, fromPage: null }],
  failing: [["og_social_tags", "Warning", 3]],
  competitor: { domain: "smilecare-clinic.test", basis: "tracked", keywords: 397, traffic: 3850, sharedKeywords: 220, date: "2026-12-01" },
  topKeywords: [{ keyword: "brightline dental", position: 1, volume: 880, traffic: 700, isBrand: true }, { keyword: "brightline dental reviews", position: 1, volume: 90, traffic: 70, isBrand: true }],
  issueTypes: [
    { code: "images_missing_alt_text", label: "Images Missing Alt Text", pages: 6, severity: "high", category: "Images", oneClick: true },
    { code: "title_too_long", label: "Page Title Too Long", pages: 4, severity: "medium", category: "Content", oneClick: true },
    { code: "meta_description_too_short", label: "Meta Description Too Short", pages: 2, severity: "low", category: "Content", oneClick: true },
  ],
});

export const weak = build({
  id: "test-fixture-weak-0002", name: "TEST Rivertown Plumbing", domain: "rivertown-plumbing.test", date: "2026-11-28",
  connections: { searchConsole: "not_connected", analytics: "not_connected", businessProfile: "not_connected", cms: "none" },
  values: {
    "area.onPage": [44, "44", S], "area.technical": [40, "40", S], "area.performance": [21, "21", S], "area.keywordRanking": [0, "0 tracked"],
    "area.aiVisibility": [24, "24", S], "area.aeo": [22, "22", S], "area.aiso": [38, "38", S], "area.geo": [12, "12", S],
    "audit.pagesCrawled": [14, "14"], "audit.onPageIssues": [131, "131"], "audit.onPageIssuesPerPage": [9.4, "9.4"], "audit.technicalPassed": [40, "4 of 10"], "audit.accessibilityTypes": [7, "7"],
    "perf.mobileScore": [21, "21", S], "perf.desktopScore": [48, "48", S], "perf.lcpMobile": [9.6, "9.6 s", "s"], "perf.clsMobile": [0.31, "0.31"], "perf.tbtMobile": [2400, "2,400 ms", "ms"],
    "traffic.organic": [380, "380", "visits/month", true], "traffic.peak": [1240, "1,240", undefined, true], "traffic.changeFromPeak": [-69.4, "−69.4%", "%", true], "traffic.changeFromPrevious": [-31.2, "−31.2%", "%", true],
    "keywords.total": [118, "118"], "keywords.top10": [9, "9"], "keywords.top10Share": [7.6, "7.6%", "%"], "keywords.changeFromPeak": [-48.2, "−48.2%", "%"], "keywords.changeFromPrevious": [-12.6, "−12.6%", "%"], "keywords.top10ChangeFromPeak": [-70, "−70%", "%"],
    "competitor.keywordRatio": [4.1, "4.1×"], "competitor.trafficRatio": [5.3, "5.3×", undefined, true], "competitor.sharedKeywords": [64, "64"], "competitor.trafficGap": [1634, "1,634", undefined, true],
    "backlinks.total": [210, "210"], "backlinks.referringDomains": [31, "31"], "backlinks.referringDomainsNet30": [-9.7, "−9.7%", "%"], "backlinks.brokenShare": [14.3, "14.3%", "%"], "backlinks.broken": [30, "30"], "backlinks.blockedToChecker": [0, "0"],
    "backlinks.spamScore": [22, "22", S], "backlinks.toxicShare": [29, "29%", "%"],
    "ai.botsAllowed": [2, "2 of 5"], "ai.questionHeadingShare": [2.5, "1 of 40"], "ai.faqSchemaPages": [0, "0"],
  },
  history: [
    { month: "2026-04", traffic: 1180, keywords: 214, top10: 28, fromPage: null }, { month: "2026-05", traffic: 1210, keywords: 221, top10: 29, fromPage: null },
    { month: "2026-06", traffic: 1240, keywords: 228, top10: 30, fromPage: null }, { month: "2026-07", traffic: 1010, keywords: 196, top10: 24, fromPage: null },
    { month: "2026-08", traffic: 820, keywords: 170, top10: 19, fromPage: null }, { month: "2026-09", traffic: 690, keywords: 151, top10: 15, fromPage: null },
    { month: "2026-10", traffic: 552, keywords: 135, top10: 12, fromPage: null }, { month: "2026-11", traffic: 380, keywords: 118, top10: 9, fromPage: null },
  ],
  failing: [["security_headers", "Critical", 14], ["og_social_tags", "Critical", 14], ["h1_tags", "Warning", 6], ["canonical_tags", "Warning", 9], ["xml_sitemap", "Critical", 0], ["mobile_friendliness", "Warning", 14]],
  competitor: { domain: "flowfix-plumbers.test", basis: "suggested", keywords: 484, traffic: 2014, sharedKeywords: 64, date: "2026-11-28" },
  issueTypes: [
    { code: "title_missing", label: "Page Title Missing", pages: 5, severity: "critical", category: "Content", oneClick: true },
    { code: "mixed_http_https", label: "HTTP resources on HTTPS page", pages: 14, severity: "high", category: "Internal Pages", oneClick: false },
    { code: "images_missing_alt_text", label: "Images Missing Alt Text", pages: 12, severity: "high", category: "Images", oneClick: true },
    { code: "multiple_h1_tags", label: "Multiple H1 tags found", pages: 6, severity: "high", category: "Content", oneClick: false },
  ],
});

export const brandNew = build({
  id: "test-fixture-new-0003", name: "TEST Juniper Yoga Studio", domain: "juniper-yoga.test", date: "2026-12-07",
  connections: { searchConsole: "not_connected", analytics: "not_connected", businessProfile: "connected_no_data", cms: "none" },
  values: {
    "area.onPage": [63, "63", S], "area.performance": [74, "74", S], "area.keywordRanking": [0, "0 tracked"],
    "audit.pagesCrawled": [4, "4"], "audit.onPageIssues": [15, "15"], "audit.onPageIssuesPerPage": [3.8, "3.8"],
    "perf.mobileScore": [74, "74", S], "perf.desktopScore": [93, "93", S], "perf.lcpMobile": [3.1, "3.1 s", "s"], "perf.clsMobile": [0.02, "0.02"], "perf.tbtMobile": [150, "150 ms", "ms"],
    "keywords.total": [3, "3"], "keywords.top10": [1, "1"], "keywords.top10Share": [33.3, "33.3%", "%"],
  },
  topKeywords: [{ keyword: "juniper yoga studio", position: 1, volume: 20, traffic: 15, isBrand: true }],
  issueTypes: [
    { code: "meta_description_missing", label: "Meta Description Missing", pages: 3, severity: "high", category: "Content", oneClick: true },
    { code: "organization_schema", label: "Organization Schema Recommendations", pages: 1, severity: "low", category: "Schema", oneClick: true },
  ],
});

export const TEST_FIXTURES = { strong, weak, brandNew };
