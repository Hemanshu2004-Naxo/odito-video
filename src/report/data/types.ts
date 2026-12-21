/**
 * ProjectReportData: everything the report video can say about ONE project, for any project in odito.
 *
 * Every number is a Metric. A metric that the app does not have is never 0: its status says why
 * ("not_connected" = the Google/CMS account is not linked, "no_data" = linked or collectable but nothing is stored,
 * "unreliable" = the checker found two places in the app that disagree). The story engine and the scenes only ever
 * use metrics whose status is "ok".
 */

/** "stale" = older than DROP_DAYS: not used, shown as "needs a fresh scan". */
export type MetricStatus = "ok" | "not_connected" | "no_data" | "unreliable" | "stale";

export type MetricSource =
  | "DataForSEO Labs"
  | "DataForSEO Backlinks"
  | "DataForSEO SERP"
  | "Lighthouse"
  | "Chrome UX Report"
  | "Site audit"
  | "odito score"
  | "Google Search Console"
  | "Google Analytics"
  | "Google Business Profile"
  | "Google AI Overview"
  | "Connection";

export interface Metric<V = number> {
  /** Stable id, e.g. "perf.lcpMobile". Thresholds, impact weights and script lines are keyed by it. */
  key: MetricKey;
  /** Plain-words label, e.g. "Main content on a phone". */
  label: string;
  value: V | null;
  /** Exactly what the app shows ("81.2K", "8.7 s", "1,274"). Scenes print this; the voice uses speak.ts. */
  displayText: string;
  unit?: string;
  /** ISO date of collection (not of reading). Null only when status is not "ok". */
  date: string | null;
  source: MetricSource;
  isEstimate: boolean;
  status: MetricStatus;
  /** App page that shows it (proof shots, captions). */
  route: string;
  /** Why it is missing / unreliable, in plain words (for the report log, never spoken as-is). */
  reason?: string;
  /** Older than STALE_DAYS: the script must say this date. */
  sayDate?: boolean;
}

/** Every metric key. Adding a metric = add it here, in thresholds.ts and in the loader. */
export type MetricKey =
  // 12 dashboard areas
  | "area.onPage" | "area.technical" | "area.accessibility" | "area.performance" | "area.keywordRanking"
  | "area.searchConsole" | "area.analytics" | "area.businessProfile"
  | "area.aiVisibility" | "area.aeo" | "area.aiso" | "area.geo"
  // site audit
  | "audit.pagesCrawled" | "audit.pagesDiscovered" | "audit.onPageIssues" | "audit.onPageHigh" | "audit.onPageIssuesPerPage"
  | "audit.totalIssues" | "audit.technicalPassed" | "audit.accessibilityTypes" | "audit.accessibilityFindings"
  // performance (homepage, Lighthouse lab + Chrome field data)
  | "perf.mobileScore" | "perf.desktopScore" | "perf.lcpMobile" | "perf.lcpDesktop" | "perf.fcpMobile" | "perf.tbtMobile"
  | "perf.clsMobile" | "perf.ttfbMobile" | "perf.lighthouseAccessibility" | "perf.fieldLcp" | "perf.fieldInp" | "perf.fieldCls"
  // organic search (DataForSEO Labs estimates)
  | "traffic.organic" | "traffic.value" | "traffic.peak" | "traffic.changeFromPeak" | "traffic.changeFromPrevious"
  | "keywords.total" | "keywords.top10" | "keywords.top10Share" | "keywords.changeFromPeak" | "keywords.changeFromPrevious"
  | "keywords.tracked" | "keywords.top10ChangeFromPeak"
  // competitor (the first competitor the app lists, or the user's first tracked one)
  | "competitor.keywordRatio" | "competitor.trafficRatio" | "competitor.sharedKeywords" | "competitor.trafficGap"
  // backlinks
  | "backlinks.domainRank" | "backlinks.total" | "backlinks.referringDomains" | "backlinks.referringDomainsNet30"
  | "backlinks.brokenShare" | "backlinks.broken" | "backlinks.spamScore" | "backlinks.toxicShare" | "backlinks.dofollowShare"
  | "backlinks.linkedErrorPages" | "backlinks.blockedToChecker" | "anchors.outOfRange"
  // AI search
  | "ai.botsAllowed" | "ai.llmsTxt" | "ai.questionHeadingShare" | "ai.faqSchemaPages" | "ai.aioAppearance"
  // Google accounts
  | "gsc.clicks" | "gsc.impressions" | "gsc.avgPosition" | "gsc.clicksChange"
  | "ga.users" | "ga.sessions" | "ga.usersChange"
  | "gbp.rating" | "gbp.reviewCount" | "gbp.replyRate" | "gbp.actions"
  // fixing
  | "fix.autoFixAvailable";

export interface MonthPoint {
  month: string; // "2026-11"
  traffic: number | null; // estimated visits
  keywords: number | null;
  top10: number | null;
  /** fromPage[p] = keywords ranking on Google page p or later (p = 2..10, positions (p-1)*10+1 .. 100). Null when
   *  the month has no position buckets. Index 0/1 unused. */
  fromPage: number[] | null;
}

export interface IssueType {
  code: string;
  label: string;
  pages: number;
  severity: "critical" | "high" | "medium" | "low";
  category: string;
  /** odito has a one-click apply path for it (WordPress SEO Bridge). Only "automatic" when fix.autoFixAvailable is ok + true. */
  oneClick: boolean;
}

export interface TechnicalCheck {
  id: string; // ssl_certificate, security_headers, canonical_tags, robots_txt, noindex_tags, h1_tags, structured_data, mobile_friendliness, xml_sitemap, og_social_tags
  name: string;
  status: "OK" | "Warning" | "Critical";
  affectedPages: number;
  message: string;
}

export interface KeywordRow {
  keyword: string;
  position: number;
  volume: number | null;
  traffic: number | null; // estimate
  isBrand: boolean;
  /** Set by the checker when a live tracked check for the same keyword disagrees by > 10 positions. */
  unreliable?: boolean;
}

export interface TrackedKeyword {
  keyword: string;
  desktop: number | null;
  mobile: number | null;
  maps: number | null;
  date: string | null;
}

export interface Competitor {
  domain: string;
  /** "tracked" = the user picked it; "suggested" = first in the app's list (most shared keywords). */
  basis: "tracked" | "suggested";
  keywords: number | null;
  traffic: number | null; // estimate
  sharedKeywords: number | null;
  date: string | null;
}

export interface AnchorShare {
  type: "branded" | "naked_url" | "other" | "partial" | "exact" | "generic" | "empty";
  percent: number;
}

export type Connection = "connected" | "not_connected" | "connected_no_data";

export interface ProjectReportData {
  meta: {
    projectId: string;
    name: string; // shown on screen
    domain: string;
    market: string; // "Google India · English"
    /** How the voice says the name / domain ("asgeyehospital.com" → "A S G Eye Hospital"). Set per project. */
    pronunciation?: { name?: string; domain?: string };
    readOn: string; // ISO date the data was read
    /** TEST DATA. Fixtures set this; the renderer refuses to make a client video from it. */
    isTestFixture: boolean;
  };
  connections: {
    searchConsole: Connection;
    analytics: Connection;
    businessProfile: Connection;
    /** WordPress (SEO Bridge) or Wix connected: fixes can be applied from odito (after approval). */
    cms: "wordpress" | "wix" | "none";
  };
  /** All metrics by key. A key that is absent is treated as no_data. */
  metrics: Partial<Record<MetricKey, Metric>>;
  /** 12-area grid order (same as the dashboard). */
  areaOrder: MetricKey[];
  history: MonthPoint[]; // oldest first; empty = no_data
  keywordBuckets: { label: string; count: number }[] | null; // exact counts, sum = keywords.total
  topKeywords: KeywordRow[];
  trackedKeywords: TrackedKeyword[];
  competitor: Competitor | null; // null = no competitor data → "gap" chapter is skipped
  issueTypes: IssueType[];
  /** The app's 10 technical checks with their real status (Technical page). Empty = not stored. */
  technicalChecks: TechnicalCheck[];
  anchorMix: AnchorShare[] | null; // null = not collected
  /** What the checker found (for the report log and for me to review). */
  checks: CheckResult[];
}

export interface CheckResult {
  id: string;
  result: "pass" | "label" | "mismatch";
  detail: string;
  /** Metrics this check marked unreliable (status changed to "unreliable"). */
  marked: MetricKey[];
}
