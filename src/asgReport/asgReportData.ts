/**
 * asgReportData.ts: every number the ASG Eye Hospital client video uses.
 *
 * Read on 2026-12-09 from the running app's own read-only API (signed-in session, project 6aead30617ce00c7ebf6c954),
 * after the data-consistency fixes. Nothing was copied from screenshots or the research doc, and no paid call was made:
 * every DataForSEO value is the stored copy the pages show.
 *
 * Rules:
 *  - A value that is missing is stored as status "not_connected" or "no_data", never 0 or a made-up number.
 *  - Third-party estimates carry estimate: true. The script must say "about" / "an estimated" for them.
 *  - `caveat` marks a value that is real in the app but must NOT be stated as fact in the video until it is resolved.
 *  - Scenes read `display` for on-screen text and `value` for animation (counters, bars, gauges).
 */

export type Source =
  | "DataForSEO Labs"
  | "DataForSEO Backlinks"
  | "DataForSEO SERP"
  | "Lighthouse (PageSpeed)"
  | "Chrome UX Report (field data)"
  | "Site audit"
  | "odito score"
  | "Google account";

export type Status = "ok" | "not_connected" | "no_data";

export type DataPoint = {
  value: number | string | null;
  display: string;
  unit?: string;
  route: string;
  source: Source;
  /** ISO date the number is from (when it was collected, not when it was read). */
  date: string;
  status: Status;
  estimate?: boolean;
  caveat?: string;
  note?: string;
};

const dp = (p: Omit<DataPoint, "status"> & { status?: Status }): DataPoint => ({ status: "ok", ...p });
const missing = (status: "not_connected" | "no_data", route: string, source: Source, note: string): DataPoint => ({
  value: null,
  display: status === "not_connected" ? "Not connected" : "No data yet",
  route,
  source,
  date: "2026-12-09",
  status,
  note,
});

// Collection dates (fetchedAt / computed_at of the stored records).
const D = {
  audit: "2026-11-04", // audit #1, 6 pages crawled; AEO/AISO/GEO computed the same day
  labs: "2026-11-12", // domain overview scan (rank overview, history, competitors, backlinks summary)
  rdList: "2026-11-06", // referring-domains list + rank buckets (not refreshed by the Nov 12 scan)
  lighthouse: "2026-11-12", // PageSpeed run 09:51 UTC
  tracked: "2026-12-04", // last tracked-keyword rescan (one keyword last checked 2026-11-06)
  read: "2026-12-09",
} as const;

export const meta = {
  client: "ASG Eye Hospital",
  domain: "asgeyehospital.com",
  market: "Google India · English",
  projectId: "6aead30617ce00c7ebf6c954",
  readOn: D.read,
  storedMainUrl: "http://asgeyehospital.com", // stored without https/www; the live site is https://www.asgeyehospital.com
};

// ── Dashboard: the 12 areas (route /app/dashboard) ───────────────────────────────────────────────────────────────
export const areas = {
  onPage: dp({ value: 71, display: "71", unit: "/100", route: "/app/onpage", source: "odito score", date: D.audit }),
  technical: dp({ value: 50, display: "50", unit: "/100", route: "/app/technicalchecks", source: "odito score", date: D.audit }),
  accessibility: missing("no_data", "/app/accessibility", "Site audit", "The Accessibility card has no score, only a description. The page lists 6 issue types."),
  performance: dp({ value: 17, display: "17", unit: "/100", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse, note: "Mobile Lighthouse score" }),
  keywordRanking: dp({ value: 3, display: "3 tracked", route: "/app/keywords", source: "DataForSEO SERP", date: D.tracked, note: "3 of 3 tracked keywords rank in the top 100" }),
  searchConsole: missing("not_connected", "/app/google-visibility/search-console", "Google account", "Search Console not connected"),
  analytics: missing("not_connected", "/app/google-visibility/analytics", "Google account", "Google Analytics not connected"),
  businessProfile: missing("not_connected", "/app/google-visibility/business-profile", "Google account", "Business Profile not connected"),
  aiVisibility: dp({ value: 33.42, display: "33", unit: "/100", route: "/app/dashboard", source: "odito score", date: D.audit, note: "Average of AEO 27.58, AISO 60.17, GEO 12.5" }),
  aeo: dp({ value: 28, display: "28", unit: "/100", route: "/app/aeo-hub", source: "odito score", date: D.audit }),
  aiso: dp({
    value: 60, display: "60", unit: "/100", route: "/app/aiso", source: "odito score", date: D.audit,
    caveat: "Includes crawlability 0, caused by the empty-Disallow bug (robots.txt actually allows all bots). Expected ~81 once fixed + re-scored. Do not feature until resolved.",
  }),
  geo: dp({ value: 13, display: "13", unit: "/100", route: "/app/geo-hub", source: "odito score", date: D.audit }),
} satisfies Record<string, DataPoint>;

export const areaSummary = {
  strongest: { key: "onPage", label: "On-Page", score: 71 },
  weakest: { key: "geo", label: "GEO", score: 13 },
  scored: 9, // 12 areas: 3 Google accounts not connected; Accessibility has no score
};

export const dashboardHeader = {
  seoHealth: dp({ value: 71.27, display: "71", unit: "/100", route: "/app/dashboard", source: "odito score", date: D.audit }),
  aiSearchReadiness: dp({ value: 33.42, display: "33", unit: "/100", route: "/app/dashboard", source: "odito score", date: D.audit }),
  performanceWeighted: dp({
    value: 25, display: "25", unit: "/100", route: "/app/dashboard", source: "Lighthouse (PageSpeed)", date: D.lighthouse,
    note: "70% mobile (17) + 30% desktop (44). Labelled just 'Performance' next to the area card that shows 17. Use 17 (mobile) in the video.",
  }),
  technicalHealth: dp({ value: 50, display: "50", unit: "/100", route: "/app/dashboard", source: "odito score", date: D.audit }),
};

// ── Site audit (On-Page / Technical / Accessibility) ──────────────────────────────────────────────────────────────
export const audit = {
  pagesCrawled: dp({ value: 6, display: "6", unit: "pages", route: "/app/onpage", source: "Site audit", date: D.audit, note: "6 pages selected by the user; 2,104 discovered" }),
  pagesDiscovered: dp({ value: 2104, display: "2,104", unit: "pages", route: "/app/onpage", source: "Site audit", date: D.audit }),
  totalIssuesAllCategories: dp({ value: 117, display: "117", unit: "issues", route: "/app/dashboard", source: "Site audit", date: D.audit, note: "Rows across all categories incl. accessibility; 99 critical, 15 warning, 3 info" }),
  onPageIssues: dp({ value: 39, display: "39", unit: "issues", route: "/app/onpage", source: "Site audit", date: D.audit, note: "issue type × page, excl. accessibility" }),
  onPageHigh: dp({ value: 27, display: "27", unit: "high priority", route: "/app/onpage", source: "Site audit", date: D.audit }),
  technicalChecks: { total: 10, passed: 5, warnings: 3, critical: 2, route: "/app/technicalchecks", date: D.audit },
  accessibilityTypes: dp({ value: 6, display: "6", unit: "issue types", route: "/app/accessibility", source: "Site audit", date: D.audit }),
  accessibilityFindings: dp({ value: 30, display: "30", unit: "findings", route: "/app/accessibility", source: "Site audit", date: D.audit }),
  lighthouseAccessibilityMobile: dp({ value: 89, display: "89", unit: "/100", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse }),
};

/** On-Page issue types, pages affected (sums to 39). oneClick = has a WordPress apply path in odito (needs the SEO Bridge + approval). */
export const onPageIssueTypes = [
  { code: "sameas_array", label: "Social profiles missing from schema", pages: 6, severity: "high", oneClick: true },
  { code: "mixed_http_https", label: "1 insecure (http) file on secure pages", pages: 6, severity: "high", oneClick: false },
  { code: "author_photo", label: "No author photo", pages: 6, severity: "medium", oneClick: false },
  { code: "images_missing_alt_text", label: "Images without descriptions (alt text)", pages: 6, severity: "high", oneClick: true, note: "54 images" },
  { code: "article_schema", label: "Article schema missing", pages: 5, severity: "high", oneClick: false },
  { code: "organization_schema", label: "Organization details incomplete", pages: 3, severity: "low", oneClick: true },
  { code: "title_too_long", label: "Page titles too long", pages: 3, severity: "medium", oneClick: true },
  { code: "author_name_bio", label: "No author name or bio", pages: 2, severity: "high", oneClick: false },
  { code: "canonical_tag_errors", label: "Canonical tag error", pages: 1, severity: "high", oneClick: false },
  { code: "multiple_h1_tags", label: "Two main headings on one page", pages: 1, severity: "high", oneClick: false },
] as const;

export const quickWins = {
  top5Pages: dp({ value: 29, display: "29 of 39", route: "/app/onpage", source: "Site audit", date: D.audit, note: "Top 5 issue types by pages affected" }),
  top5Share: dp({ value: 74.4, display: "74%", unit: "%", route: "/app/onpage", source: "Site audit", date: D.audit }),
  top5OneClickTypes: dp({ value: 2, display: "2 of 5", route: "/app/onpage", source: "Site audit", date: D.audit, note: "sameAs + image alt text have a one-click apply path" }),
  automaticNow: missing("not_connected", "/app/settings", "Site audit", "No WordPress connection for this project, so no fix can be applied from odito today. Fixes are one-click after connecting + approval, never fully automatic."),
};

// ── Performance (Lighthouse, homepage) ───────────────────────────────────────────────────────────────────────────
export const performance = {
  mobileScore: dp({ value: 17, display: "17", unit: "/100", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse }),
  desktopScore: dp({ value: 44, display: "44", unit: "/100", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse }),
  lcpMobile: dp({ value: 8.702, display: "8.7 s", unit: "s", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse, note: "Target ≤ 2.5 s" }),
  lcpDesktop: dp({ value: 2.0, display: "2 s", unit: "s", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse }),
  fcpMobile: dp({ value: 3.955, display: "4.0 s", unit: "s", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse, note: "Target ≤ 1.8 s" }),
  tbtMobile: dp({ value: 8900.5, display: "8,900 ms", unit: "ms", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse, note: "Target ≤ 200 ms" }),
  clsMobile: dp({ value: 0.212, display: "0.21", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse, note: "Target ≤ 0.1" }),
  ttfbMobile: dp({ value: 274, display: "274 ms", unit: "ms", route: "/app/pagespeed", source: "Lighthouse (PageSpeed)", date: D.lighthouse, note: "Good (≤ 800 ms)" }),
  // Real visitors (Chrome UX Report, 28-day p75 for the homepage URL): much better than the lab test.
  fieldLcp: dp({ value: 2.571, display: "2.6 s", unit: "s", route: "/app/pagespeed", source: "Chrome UX Report (field data)", date: D.lighthouse, note: "AVERAGE (needs improvement); 74% of visits good" }),
  fieldInp: dp({ value: 236, display: "236 ms", unit: "ms", route: "/app/pagespeed", source: "Chrome UX Report (field data)", date: D.lighthouse, note: "AVERAGE; target ≤ 200 ms" }),
  fieldCls: dp({ value: 0.12, display: "0.12", route: "/app/pagespeed", source: "Chrome UX Report (field data)", date: D.lighthouse, note: "AVERAGE; target ≤ 0.1" }),
};

// ── Domain overview / keywords (DataForSEO Labs, Google India) ───────────────────────────────────────────────────
export const traffic = {
  organicTraffic: dp({ value: 81233, display: "81.2K", unit: "visits/month", route: "/app/domain-overview", source: "DataForSEO Labs", date: D.labs, estimate: true }),
  trafficValue: dp({ value: 19152, display: "$19.2K", unit: "USD/month", route: "/app/domain-overview", source: "DataForSEO Labs", date: D.labs, estimate: true, note: "What the same visits would cost as Google Ads. USD; no INR rate source in the app." }),
  peakTraffic: dp({ value: 185047, display: "185K", unit: "visits/month", route: "/app/traffic-history", source: "DataForSEO Labs", date: "2026-02-01", estimate: true, note: "Feb 2026, highest of the 13 months" }),
  /** 13 months, oldest first: [month, estimated visits, keywords, top-10 keywords] */
  history: [
    ["2025-11", 147375, 14394, 1285], ["2025-12", 139717, 14997, 1373], ["2026-01", 171928, 16464, 1526],
    ["2026-02", 185047, 16589, 1498], ["2026-03", 154828, 14476, 1403], ["2026-04", 146666, 8649, 1326],
    ["2026-05", 166641, 4725, 1352], ["2026-06", 151912, 4089, 1320], ["2026-07", 110567, 3758, 1263],
    ["2026-08", 76204, 3278, 1260], ["2026-09", 62200, 3571, 1353], ["2026-10", 100942, 4166, 1522],
    ["2026-11", 81233, 3551, 1274],
  ] as const,
  historyMeta: { route: "/app/traffic-history", source: "DataForSEO Labs" as Source, date: D.labs, estimate: true, window: "Nov 2025 – Nov 2026" },
};

export const keywords = {
  total: dp({ value: 3551, display: "3,551", unit: "keywords", route: "/app/organic-keywords", source: "DataForSEO Labs", date: D.labs }),
  top10: dp({ value: 1274, display: "1,274", unit: "keywords", route: "/app/organic-keywords", source: "DataForSEO Labs", date: D.labs }),
  /** Position buckets (exact; sum 3,551). */
  buckets: [
    { label: "#1", count: 140 }, { label: "#2–3", count: 267 }, { label: "#4–10", count: 867 },
    { label: "#11–20", count: 856 }, { label: "#21–50", count: 1023 }, { label: "#51–100", count: 398 },
  ],
  movement: { new: 2370, improved: 537, declined: 515, lost: 1850, route: "/app/organic-keywords", source: "DataForSEO Labs" as Source, date: D.labs,
    caveat: "Three different 'net' numbers exist (+542 dashboard text, +520 movement strip, −615 month-over-month totals). Show the four bars only, no net figure, until the net formula is decided." },
  monthOverMonth: dp({ value: -615, display: "−615", unit: "keywords", route: "/app/traffic-history", source: "DataForSEO Labs", date: D.labs, note: "Oct 4,166 → Nov 3,551" }),
  /** Top keywords by estimated traffic: all brand / navigational, all #1 India-wide. */
  topBrand: [
    { keyword: "asg hospital", position: 1, volume: 74000, traffic: 26068 },
    { keyword: "asg eye hospital near me", position: 1, volume: 12100, traffic: 3416, caveat: "Tracked check from Jodhpur shows #27 desktop / #52 mobile (Dec 4). Labs #1 is India-wide. Don't put this row on screen." },
    { keyword: "asg eye hospital varanasi", position: 1, volume: 5400, traffic: 2990 },
    { keyword: "asg eye hospital jaipur", position: 1, volume: 5400, traffic: 2092 },
    { keyword: "ahmedabad eye hospitals", position: 1, volume: 5400, traffic: 2084, note: "Non-brand, informational" },
  ],
  topBrandMeta: { route: "/app/organic-keywords", source: "DataForSEO Labs" as Source, date: D.labs, estimate: true },
  /** Tracked keywords (route /app/keywords), live SERP checks. */
  tracked: [
    { keyword: "blinking of right eye jodhpur", desktop: 1, mobile: null, maps: 2, date: D.tracked },
    { keyword: "best eyecare center near me", desktop: 2, mobile: 2, maps: 13, date: "2026-11-06" },
    { keyword: "asg eye hospital near me", desktop: 27, mobile: 52, maps: 1, date: D.tracked },
  ],
  trackedSlots: { used: 3, limit: 30, route: "/app/keywords" },
};

// ── Competitors (DataForSEO Labs competitors_domain) ─────────────────────────────────────────────────────────────
export const competitor = {
  name: "dragarwal.com",
  sharedKeywords: dp({ value: 2040, display: "2,040", unit: "keywords", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs }),
  theirKeywords: dp({ value: 8879, display: "8,879", unit: "keywords", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs }),
  ourKeywords: dp({ value: 3551, display: "3,551", unit: "keywords", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs }),
  keywordMultiplier: dp({ value: 2.5, display: "2.5×", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs, note: "8,879 ÷ 3,551 = 2.50" }),
  theirTraffic: dp({ value: 131568, display: "131.6K", unit: "visits/month", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs, estimate: true }),
  ourTraffic: dp({ value: 81233, display: "81.2K", unit: "visits/month", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs, estimate: true }),
  trafficMultiplier: dp({ value: 1.62, display: "1.6×", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs, estimate: true }),
  visitsToPass: dp({ value: 50335, display: "50.3K", unit: "visits/month", route: "/app/competitors", source: "DataForSEO Labs", date: D.labs, estimate: true, note: "131,568 − 81,233" }),
  sharedTop1: { ours: 28, theirs: 194, note: "Shared keywords where each site ranks #1" },
  sharedTop10: { ours: 28 + 135 + 527, theirs: 194 + 280 + 753, note: "690 vs 1,227" },
  rank: 1, // first in the competitor list (by shared keywords), 17,764 competitors listed
};

// ── Backlinks (DataForSEO Backlinks, live links) ─────────────────────────────────────────────────────────────────
export const backlinks = {
  domainRank: dp({ value: 355, display: "355", unit: "/1000", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs }),
  backlinks: dp({ value: 15731, display: "15.7K", unit: "links", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs }),
  linkingSites: dp({ value: 1271, display: "1,271", unit: "sites", route: "/app/referring-domains", source: "DataForSEO Backlinks", date: D.labs }),
  linkingSitesNew30d: dp({ value: 105, display: "+105", route: "/app/referring-domains", source: "DataForSEO Backlinks", date: D.labs, note: "since 2026-10-12" }),
  linkingSitesLost30d: dp({ value: 52, display: "−52", route: "/app/referring-domains", source: "DataForSEO Backlinks", date: D.labs }),
  dofollowSites: dp({ value: 807, display: "63.5%", unit: "%", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs, note: "807 of 1,271" }),
  spamScore: dp({ value: 6, display: "6", unit: "/100", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs, note: "Low. Own site scores 5." }),
  toxicSites: dp({ value: 235, display: "235", unit: "sites", route: "/app/referring-domains", source: "DataForSEO Backlinks", date: D.labs, note: "spam score above 30" }),
  brokenBacklinks: dp({ value: 2058, display: "2,058", unit: "links", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs }),
  brokenShare: dp({ value: 13.1, display: "13.1%", unit: "%", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs }),
  homepage403Links: dp({
    value: 1156, display: "1,156", unit: "links", route: "/app/backlinks/top-pages", source: "DataForSEO Backlinks", date: D.labs,
    caveat: "These point at the homepage, which answered 403 (CloudFront) to the backlink crawler on 2026-10-09; the homepage works for people. The fix is a CDN/bot rule, not redirects.",
  }),
  crawledErrorPages: dp({ value: 2520, display: "2,520", unit: "pages", route: "/app/backlinks/overview", source: "DataForSEO Backlinks", date: D.labs, note: "of 6,771 crawled pages, linked or not" }),
  linkedPages: dp({ value: 495, display: "495", unit: "pages", route: "/app/backlinks/top-pages", source: "DataForSEO Backlinks", date: D.labs }),
  linkedErrorPages: dp({ value: 112, display: "112", unit: "pages", route: "/app/backlinks/top-pages", source: "DataForSEO Backlinks", date: D.labs }),
  linkedRedirectPages: dp({ value: 346, display: "346", unit: "pages", route: "/app/backlinks/top-pages", source: "DataForSEO Backlinks", date: D.labs }),
  linkedWorkingPages: dp({ value: 37, display: "37", unit: "pages", route: "/app/backlinks/top-pages", source: "DataForSEO Backlinks", date: D.labs }),
  rdListRows: dp({ value: 1213, display: "1,213", unit: "sites", route: "/app/referring-domains", source: "DataForSEO Backlinks", date: D.rdList, note: "Stored list (Nov 6) vs 1,271 summary (Nov 12)" }),
  countriesKnown: { india: 50.4, us: 16.2, worldwide: 16.0, route: "/app/backlinks/overview", date: D.labs },
  anchors: missing("no_data", "/app/backlinks/anchors", "DataForSEO Backlinks", "Anchor profile was never collected for this project (peek returned null). Collecting it is a paid call (~$0.02–0.05)."),
};

// ── AI search ────────────────────────────────────────────────────────────────────────────────────────────────────
export const aiSearch = {
  aeo: dp({ value: 28, display: "28", unit: "/100", route: "/app/aeo-hub", source: "odito score", date: D.audit, note: "Answer readiness 33, question coverage 55, FAQ & voice 0" }),
  aiso: areas.aiso,
  aisoCards: { crawlability: 0, citability: 89, authority: 69, coverage: 83 },
  geo: dp({ value: 13, display: "13", unit: "/100", route: "/app/geo-hub", source: "odito score", date: D.audit, note: "LocalBusiness schema missing on 3 of 3 applicable pages" }),
  aiVisibility: areas.aiVisibility,
  questionH2: dp({ value: 6, display: "6 of 165", route: "/app/aeo-hub", source: "Site audit", date: D.audit, note: "Headings phrased as questions" }),
  faqSchemaPages: dp({ value: 0, display: "0", unit: "pages", route: "/app/aeo-hub", source: "Site audit", date: D.audit, note: "Real zero: 0 of 6 pages have FAQ schema" }),
  botsBlocked: dp({
    value: 5, display: "0 of 5", route: "/app/aiso", source: "Site audit", date: D.audit,
    caveat: "FALSE POSITIVE: robots.txt has an empty 'Disallow:' (allow all). Do NOT say 'AI assistants are blocked'.",
  }),
  llmsTxt: dp({ value: "missing", display: "Missing", route: "/app/aiso", source: "Site audit", date: D.audit }),
  questions: missing("no_data", "/app/google-ai-overview/questions", "DataForSEO SERP", "No Google AI Overview run yet"),
  answersCitations: missing("no_data", "/app/google-ai-overview/results", "DataForSEO SERP", "No Google AI Overview run yet"),
  history: missing("no_data", "/app/google-ai-overview/history", "DataForSEO SERP", "No Google AI Overview run yet"),
};

// ── Google accounts (all not connected) ──────────────────────────────────────────────────────────────────────────
export const google = {
  searchConsole: areas.searchConsole,
  analytics: areas.analytics,
  businessProfile: areas.businessProfile,
  reviews: missing("not_connected", "/app/google-visibility/business-profile/reviews", "Google account", "Needs Business Profile"),
  posts: missing("not_connected", "/app/google-visibility/business-profile/posts", "Google account", "Needs Business Profile"),
  /** Public Maps listing seen in the tracked-keyword SERP. Third-party; NOT the connected Business Profile. */
  mapsListingSeen: dp({ value: 4.7, display: "4.7 ★ · 4,988 reviews", route: "/app/keywords", source: "DataForSEO SERP", date: "2026-11-06", note: "Jodhpur branch listing only; don't present as the hospital's total reviews" }),
};

export const asgReportData = { meta, areas, areaSummary, dashboardHeader, audit, onPageIssueTypes, quickWins, performance, traffic, keywords, competitor, backlinks, aiSearch, google };
export default asgReportData;
