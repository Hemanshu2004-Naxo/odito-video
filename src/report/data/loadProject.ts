/* eslint-disable @typescript-eslint/no-explicit-any -- parses raw, untyped API JSON from many odito routes; every value goes through num()/unwrap() before use */
/**
 * Load ANY project from the odito app's read-only API and turn it into ProjectReportData.
 *
 * Two steps, so the mapping can be tested offline:
 *   1. fetchRawBundle(projectId, { apiBase, token })  → the raw JSON of a fixed list of GET endpoints (no paid calls:
 *      never `refresh`; domain-overview sections are read-only page views while SEO_DB_FIRST_READS is not "false";
 *      anchor-profile uses `peek`).
 *   2. buildReportData(raw)  → ProjectReportData, then runChecks() marks disagreeing metrics "unreliable".
 *
 * Missing data is never 0: a failed / empty / NOT_SYNCED answer becomes "no_data", an unlinked account "not_connected".
 */
import type { TechnicalCheck,
  AnchorShare, Competitor, Connection, IssueType, KeywordRow, Metric, MetricKey, MetricSource, MonthPoint,
  ProjectReportData, TrackedKeyword,
} from "./types";
import { runChecks } from "./check";
import { MIN_SIZE } from "../rules/thresholds";

// ── 1. Fetch ──────────────────────────────────────────────────────────────────────────────────────────────────────

const DO = (id: string, section: string, qs = "") => `/projects/${id}/domain-overview/${section}${qs}`;

/** Every endpoint the report reads. All GET, all read-only. */
export function endpoints(id: string): Record<string, string> {
  const q = encodeURIComponent(id);
  return {
    overview: `/app_user/projects/${id}/overview`,
    audits: `/projects/${id}/audits?page=1&limit=1`,
    onpage: `/app_user/projects/${id}/onpage-issues`,
    technical: `/app_user/projects/${id}/technical-checks`,
    perf: `/app_user/projects/${id}/performance`,
    access: `/accessibility/issues?projectId=${q}`,
    rankings: `/seo/rankings/${id}`,
    aeo: `/aeo-hub/${id}`,
    aiso: `/aiso-hub/${id}`,
    geo: `/geo-hub/${id}`,
    aio: `/ai-visibility/google-aio/projects/${id}/summary`,
    gscStatus: `/projects/${id}/search-console/status`,
    gscTrends: `/projects/${id}/search-console/trends?range=90`,
    gaStatus: `/projects/${id}/analytics/status`,
    gaTrends: `/projects/${id}/analytics/trends?range=90`,
    gbpStatus: `/projects/${id}/business-profile/status`,
    gbpRating: `/projects/${id}/business-profile/rating`,
    gbpTrends: `/projects/${id}/business-profile/trends?range=30`,
    wordpress: `/wordpress/status?projectId=${q}`,
    wix: `/wix/status?projectId=${q}`,
    compSettings: `/projects/${id}/competitor-settings`,
    rankOverview: DO(id, "rank-overview"),
    history: DO(id, "history"),
    backlinks: DO(id, "backlinks"),
    competitors: DO(id, "competitors"),
    rdLast30: DO(id, "rd-last-30"),
    rdToxic: DO(id, "rd-toxic-count"),
    tpCounts: DO(id, "tp-counts"),
    rdBuckets: DO(id, "rd-rank-buckets"),
    anchors: DO(id, "anchor-profile", "?peek=1"),
    rankedKeywords: DO(id, "ranked-keywords", "?limit=5&order_by=ranked_serp_element.serp_item.etv%2Cdesc"),
    fixFirst: DO(id, "tp-fix-first"),
  };
}

export type RawBundle = Record<string, { status: number; body: unknown }>;

export async function fetchRawBundle(
  projectId: string,
  opts: { apiBase: string; token: string; fetchImpl?: typeof fetch },
): Promise<RawBundle> {
  const f = opts.fetchImpl ?? fetch;
  const out: RawBundle = {};
  await Promise.all(Object.entries(endpoints(projectId)).map(async ([k, path]) => {
    try {
      const r = await f(opts.apiBase + path, { headers: { Authorization: `Bearer ${opts.token}` } });
      out[k] = { status: r.status, body: await r.json().catch(() => null) };
    } catch {
      out[k] = { status: 0, body: null };
    }
  }));
  return trimRaw(out);
}

/** Drop the heavy parts (Lighthouse audits, full project record) so a bundle can be saved as a fixture. */
export function trimRaw(raw: RawBundle): RawBundle {
  const copy: RawBundle = JSON.parse(JSON.stringify(raw));
  const ov = unwrap(copy.overview) as Record<string, any> | null;
  if (ov) {
    const p = ov.project ?? {};
    ov.project = { name: p.name ?? null, website_url: p.website_url ?? p.websiteUrl ?? p.url ?? null, website_score: p.website_score ?? null, country: p.country ?? null, language: p.language ?? null };
    if (ov.performance) ov.performance = { summary: ov.performance.summary ?? null };
    if (ov.technical) ov.technical = { summary: ov.technical.summary ?? null };
  }
  const perf = unwrap(copy.perf) as Record<string, any> | null;
  if (perf) for (const dev of ["mobile", "desktop"]) {
    const d = perf[dev];
    if (d) perf[dev] = {
      performance_score: d.performance_score ?? null, accessibility: d.accessibility ?? null, ttfb: d.ttfb ?? d.metrics?.ttfb ?? null,
      metrics: d.metrics ?? null, field_data: d.field_data ?? null, fetch_time: d.lab_environment?.fetch_time ?? null,
    };
  }
  const geo = unwrap(copy.geo) as Record<string, any> | null;
  if (geo) delete geo.opportunities;
  const aeo = unwrap(copy.aeo) as Record<string, any> | null;
  if (aeo?.pages) aeo.pages = aeo.pages.map((p: Record<string, any>) => ({ url: p.url })); // audited URLs: proof a page loads for a normal visitor
  const access = copy.access?.body as Record<string, any> | null;
  if (access?.issues) for (const i of access.issues) delete i.page_urls;
  const onpage = unwrap(copy.onpage) as Record<string, any> | null;
  if (onpage?.issues) for (const i of onpage.issues) delete i.page_urls;
  const ff = unwrap(copy.fixFirst) as Record<string, any> | null;
  if (ff?.result?.items) ff.result.items = ff.result.items.map((i: Record<string, any>) => ({ url: i.url, status_code: i.status_code, status_group: i.status_group, broken_backlinks: i.broken_backlinks, backlinks: i.backlinks, server: i.server, fetch_time: i.fetch_time }));
  for (const k of ["competitors", "rankedKeywords"]) {
    const s = unwrap(copy[k]) as Record<string, any> | null;
    if (s?.result?.items) s.result.items = s.result.items.slice(0, 10).map((it: Record<string, any>) => { const { monthly_searches: _m, ...rest } = it; void _m; return rest; });
  }
  const bl = unwrap(copy.backlinks) as Record<string, any> | null;
  if (bl?.result) for (const k of Object.keys(bl.result)) if (k.startsWith("referring_links_")) delete bl.result[k];
  for (const k of ["gscStatus", "gaStatus", "gbpStatus"]) { // never keep account e-mails in a fixture
    const s = unwrap(copy[k]) as Record<string, any> | null;
    if (s) { delete s.googleEmail; delete s.google_email; }
  }
  return copy;
}

// ── 2. Map ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** `{ success, data }` envelope → data. */
function unwrap(entry: { status: number; body: unknown } | undefined): unknown {
  if (!entry || entry.status >= 400 || entry.body === null || entry.body === undefined) return null;
  const b = entry.body as Record<string, unknown>;
  return b && typeof b === "object" && "data" in b ? b.data : b;
}
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const day = (v: unknown): string | null => (typeof v === "string" && v.length >= 10 ? v.slice(0, 10) : null);

export const fmtInt = (v: number) => Math.round(v).toLocaleString("en-US");
/** Same style as the app: exact below 10,000, then 81.2K / 1.2M. */
export function fmtCount(v: number): string {
  const a = Math.abs(v);
  if (a < 10_000) return fmtInt(v);
  if (a < 1_000_000) return `${(Math.round(v / 100) / 10).toFixed(1).replace(/\.0$/, "")}K`;
  return `${(Math.round(v / 100_000) / 10).toFixed(1).replace(/\.0$/, "")}M`;
}
const fmtPct = (v: number) => `${(Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "")}%`;
const fmtSigned = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtPct(Math.abs(v))}`;
const fmtSec = (v: number) => `${(Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "")} s`;

interface Spec { label: string; route: string; source: MetricSource; date: string | null; isEstimate?: boolean; unit?: string; display?: (v: number) => string }

export function buildReportData(raw: RawBundle, opts: { name?: string; pronunciation?: { name?: string; domain?: string }; readOn?: string } = {}): ProjectReportData {
  const metrics: Partial<Record<MetricKey, Metric>> = {};
  const put = (key: MetricKey, value: number | null, s: Spec, missing: "no_data" | "not_connected" = "no_data", reason?: string) => {
    const ok = value !== null && s.date !== null;
    metrics[key] = {
      key, label: s.label, value: ok ? value : null,
      displayText: ok ? (s.display ?? fmtCount)(value as number) : missing === "not_connected" ? "Not connected" : "No data yet",
      unit: s.unit, date: ok ? s.date : null, source: s.source, isEstimate: Boolean(s.isEstimate),
      status: ok ? "ok" : missing, route: s.route, reason: ok ? undefined : reason ?? (missing === "not_connected" ? "not connected" : value === null ? "not stored" : "no collection date"),
    };
  };

  const ov = unwrap(raw.overview) as Record<string, any> | null;
  const audit = ((unwrap(raw.audits) as any[] | null) ?? [])[0] as Record<string, any> | undefined;
  const auditDate = day(audit?.completedAt);
  const project = ov?.project ?? {};
  const target = [raw.rankOverview, raw.backlinks, raw.perf].map((x) => (unwrap(x) as any)?.target ?? (unwrap(x) as any)?.domain).find(Boolean);
  const domain = String(project.website_url ?? target ?? "").replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");

  // Connections
  const conn = (statusKey: string, dataOk: boolean): Connection => {
    const s = unwrap(raw[statusKey]) as Record<string, any> | null;
    if (!s?.connected) return "not_connected";
    return dataOk ? "connected" : "connected_no_data";
  };
  const gscSeries = ((unwrap(raw.gscTrends) as any)?.series ?? []) as Record<string, number>[];
  const gaData = unwrap(raw.gaTrends) as Record<string, any> | null;
  const gbpRating = unwrap(raw.gbpRating) as Record<string, any> | null;
  const gbpTr = unwrap(raw.gbpTrends) as Record<string, any> | null;
  const connections = {
    searchConsole: conn("gscStatus", gscSeries.length > 0),
    analytics: conn("gaStatus", Array.isArray(gaData?.series) && gaData.series.length > 0),
    businessProfile: conn("gbpStatus", gbpRating?.available === true),
    cms: ((unwrap(raw.wordpress) as any)?.connected ? "wordpress" : (unwrap(raw.wix) as any)?.connected ? "wix" : "none") as "wordpress" | "wix" | "none",
  };

  // ── Areas
  const hubs = { aeo: unwrap(raw.aeo) as any, aiso: unwrap(raw.aiso) as any, geo: unwrap(raw.geo) as any };
  const score = (v: unknown) => { const n = num(v); return n === null ? null : Math.round(n); };
  const scoreSpec = (label: string, route: string, date: string | null, source: MetricSource = "odito score"): Spec => ({ label, route, source, date, unit: "/100", display: (v) => String(Math.round(v)) });
  put("area.onPage", score(project.website_score ?? audit?.websiteScore), scoreSpec("On-Page", "/app/onpage", auditDate));
  put("area.technical", score(ov?.technical?.summary?.healthScore ?? audit?.technicalHealthScore), scoreSpec("Technical", "/app/technicalchecks", auditDate));
  put("area.accessibility", null, scoreSpec("Accessibility", "/app/accessibility", auditDate), "no_data", "the app has no Accessibility score");
  const perf = unwrap(raw.perf) as Record<string, any> | null;
  const perfDate = day(perf?.tested_at ?? perf?.mobile?.fetch_time);
  put("area.performance", num(perf?.mobile?.performance_score), scoreSpec("Performance (mobile)", "/app/pagespeed", perfDate, "Lighthouse"));
  const rk = unwrap(raw.rankings) as any[] | null;
  const tracked: TrackedKeyword[] = ((rk?.[0]?.keywords ?? []) as any[]).map((k) => ({
    keyword: String(k.keyword), desktop: num(k.current_rank), mobile: num(k.mobile?.current_rank), maps: num(k.maps_rank),
    date: day(k.last_rescanned_at ?? k.desktop_scan?.last_successful_scan_at),
  }));
  const trackedDate = tracked.map((t) => t.date).filter(Boolean).sort().pop() ?? null;
  put("area.keywordRanking", tracked.length || null, { label: "Keyword Ranking", route: "/app/keywords", source: "DataForSEO SERP", date: trackedDate, display: (v) => `${v} tracked` });
  put("keywords.tracked", tracked.length || null, { label: "Tracked keywords", route: "/app/keywords", source: "DataForSEO SERP", date: trackedDate });
  const connMetric = (key: MetricKey, label: string, route: string, c: Connection, source: MetricSource) =>
    put(key, c === "connected" ? 1 : null, { label, route, source, date: opts.readOn ?? null, display: () => "Connected" }, c === "not_connected" ? "not_connected" : "no_data", c === "connected_no_data" ? "connected, no saved report yet" : "not connected");
  connMetric("area.searchConsole", "Search Console", "/app/google-visibility/search-console", connections.searchConsole, "Google Search Console");
  connMetric("area.analytics", "Google Analytics", "/app/google-visibility/analytics", connections.analytics, "Google Analytics");
  connMetric("area.businessProfile", "Business Profile", "/app/google-visibility/business-profile", connections.businessProfile, "Google Business Profile");
  const aiDate = day(hubs.aiso?.computed_at ?? hubs.aeo?.computed_at) ?? auditDate;
  put("area.aiVisibility", num(ov?.ai_visibility?.score ?? audit?.aiVisibilityScore), { ...scoreSpec("AI Visibility", "/app/dashboard", aiDate) });
  put("area.aeo", score(hubs.aeo?.aeo_score), scoreSpec("AEO", "/app/aeo-hub", day(hubs.aeo?.computed_at)));
  put("area.aiso", score(hubs.aiso?.hero?.aiso ?? hubs.aiso?.aiso_score), scoreSpec("AISO", "/app/aiso", day(hubs.aiso?.computed_at)));
  put("area.geo", score(hubs.geo?.hero?.geo_score ?? hubs.geo?.geo_score), scoreSpec("GEO", "/app/geo-hub", day(hubs.geo?.computed_at)));

  // ── Site audit
  const onpage = ((unwrap(raw.onpage) as any)?.issues ?? null) as any[] | null;
  const ONE_CLICK = new Set(["sameas_array", "images_missing_alt_text", "organization_schema", "breadcrumblist_schema", "title_missing", "title_too_short", "title_too_long", "meta_description_missing", "meta_description_too_short", "meta_description_too_long"]);
  const issueTypes: IssueType[] = (onpage ?? []).map((i) => ({
    code: String(i.issue_code), label: String(i.title ?? i.issue_message ?? i.issue_code), pages: num(i.pages_affected) ?? 0,
    severity: (["critical", "high", "medium", "low"].includes(i.severity) ? i.severity : "medium") as IssueType["severity"],
    category: String(i.category ?? ""), oneClick: ONE_CLICK.has(String(i.issue_code)),
  }));
  const onPageCount = onpage ? issueTypes.reduce((s, i) => s + i.pages, 0) : null;
  const pagesCrawled = num(audit?.pagesCrawled);
  const auditSpec = (label: string, route = "/app/onpage", display?: (v: number) => string): Spec => ({ label, route, source: "Site audit", date: auditDate, display });
  put("audit.pagesCrawled", pagesCrawled, auditSpec("Pages checked"));
  put("audit.pagesDiscovered", num(audit?.pagesDiscovered), auditSpec("Pages found"));
  put("audit.onPageIssues", onPageCount, auditSpec("On-Page issues"));
  put("audit.onPageHigh", onpage ? issueTypes.filter((i) => i.severity === "high" || i.severity === "critical").reduce((s, i) => s + i.pages, 0) : null, auditSpec("High-priority issues"));
  put("audit.onPageIssuesPerPage", onPageCount !== null && pagesCrawled ? onPageCount / pagesCrawled : null, auditSpec("Issues per page", "/app/onpage", (v) => (Math.round(v * 10) / 10).toString()));
  put("audit.totalIssues", num(audit?.totalIssues), auditSpec("All issues", "/app/dashboard"));
  const tsum = (unwrap(raw.technical) as any)?.summary;
  const technicalChecks: TechnicalCheck[] = (((unwrap(raw.technical) as any)?.checks ?? []) as any[]).map((t) => ({
    id: String(t.id), name: String(t.name ?? t.id), status: t.status === "Critical" ? "Critical" : t.status === "Warning" ? "Warning" : "OK",
    affectedPages: num(t.affected_pages) ?? 0, message: String(t.message ?? ""),
  }));
  put("audit.technicalPassed", num(tsum?.total) ? (100 * (num(tsum.passed) ?? 0)) / tsum.total : null, auditSpec("Technical checks passed", "/app/technicalchecks", () => `${num(tsum?.passed)} of ${num(tsum?.total)}`));
  const acc = raw.access?.body as Record<string, any> | null;
  const accOk = raw.access?.status === 200 && acc?.success !== false && acc?.summary;
  put("audit.accessibilityTypes", accOk ? num(acc!.summary.total_issue_types) : null, auditSpec("Accessibility issue types", "/app/accessibility"));
  put("audit.accessibilityFindings", accOk ? num(acc!.summary.total_issues_found) : null, auditSpec("Accessibility findings", "/app/accessibility"));

  // ── Performance
  const m = perf?.mobile?.metrics ?? {}, dm = perf?.desktop?.metrics ?? {};
  const field = perf?.mobile?.field_data?.url?.metrics ?? perf?.mobile?.field_data?.origin?.metrics ?? null;
  const lh = (label: string, display?: (v: number) => string, unit?: string): Spec => ({ label, route: "/app/pagespeed", source: "Lighthouse", date: perfDate, display, unit });
  const fd = (label: string, display: (v: number) => string, unit?: string): Spec => ({ label, route: "/app/pagespeed", source: "Chrome UX Report", date: perfDate, display, unit });
  put("perf.mobileScore", num(perf?.mobile?.performance_score), lh("Mobile speed score", (v) => String(v), "/100"));
  put("perf.desktopScore", num(perf?.desktop?.performance_score), lh("Desktop speed score", (v) => String(v), "/100"));
  put("perf.lcpMobile", num(m.lcp?.value), lh("Main content on a phone (lab)", fmtSec, "s"));
  put("perf.lcpDesktop", num(dm.lcp?.value), lh("Main content on desktop (lab)", fmtSec, "s"));
  put("perf.fcpMobile", num(m.fcp?.value), lh("First paint on a phone", fmtSec, "s"));
  put("perf.tbtMobile", num(m.tbt?.value), lh("Blocking time on a phone", (v) => `${fmtInt(v)} ms`, "ms"));
  put("perf.clsMobile", num(m.cls?.value), lh("Layout shift on a phone", (v) => (Math.round(v * 100) / 100).toString()));
  const ttfb = num(m.ttfb?.value ?? perf?.mobile?.ttfb?.value);
  put("perf.ttfbMobile", ttfb === null ? null : ttfb / 1000, lh("Server response", (v) => `${Math.round(v * 1000)} ms`, "s"));
  put("perf.lighthouseAccessibility", num(perf?.mobile?.accessibility), lh("Lighthouse accessibility", (v) => String(v), "/100"));
  const flcp = num(field?.lcp?.p75);
  put("perf.fieldLcp", flcp === null ? null : flcp / 1000, fd("Main content for real visitors", fmtSec, "s"));
  put("perf.fieldInp", num(field?.inp?.p75), fd("Response to taps for real visitors", (v) => `${fmtInt(v)} ms`, "ms"));
  put("perf.fieldCls", num(field?.cls?.p75), fd("Layout shift for real visitors", (v) => String(v)));

  // ── Organic search
  const ro = unwrap(raw.rankOverview) as any, histS = unwrap(raw.history) as any;
  const roDate = day(ro?.fetchedAt), org = ro?.result?.organic ?? null;
  const labs = (label: string, route: string, est = false, display?: (v: number) => string, unit?: string): Spec => ({ label, route, source: "DataForSEO Labs", date: roDate, isEstimate: est, display, unit });
  put("traffic.organic", num(org?.etv), labs("Visits from Google (est.)", "/app/domain-overview", true, undefined, "visits/month"));
  put("traffic.value", num(org?.estimated_paid_traffic_cost), labs("Traffic value (est.)", "/app/domain-overview", true, (v) => `$${fmtCount(v)}`, "USD/month"));
  put("keywords.total", num(org?.count), labs("Ranking keywords", "/app/organic-keywords"));
  const top10 = org ? (num(org.pos_1) ?? 0) + (num(org.pos_2_3) ?? 0) + (num(org.pos_4_10) ?? 0) : null;
  put("keywords.top10", top10, labs("Keywords on page one", "/app/organic-keywords"));
  put("keywords.top10Share", top10 !== null && num(org?.count) ? (100 * top10) / org.count : null, labs("Share on page one", "/app/organic-keywords", false, fmtPct, "%"));
  const keywordBuckets = org ? [
    { label: "#1", count: num(org.pos_1) ?? 0 }, { label: "#2–3", count: num(org.pos_2_3) ?? 0 }, { label: "#4–10", count: num(org.pos_4_10) ?? 0 },
    { label: "#11–20", count: num(org.pos_11_20) ?? 0 },
    { label: "#21–50", count: (num(org.pos_21_30) ?? 0) + (num(org.pos_31_40) ?? 0) + (num(org.pos_41_50) ?? 0) },
    { label: "#51–100", count: ["pos_51_60", "pos_61_70", "pos_71_80", "pos_81_90", "pos_91_100"].reduce((s, k) => s + (num(org[k]) ?? 0), 0) },
  ] : null;
  // Index = Google page (10 results each); pages 0 and 1 are placeholders so fromPage[p] reads naturally.
  const PAGE_BUCKETS = ["", "", "pos_11_20", "pos_21_30", "pos_31_40", "pos_41_50", "pos_51_60", "pos_61_70", "pos_71_80", "pos_81_90", "pos_91_100"];
  const hItems = ((histS?.result?.items ?? histS?.result ?? []) as any[]);
  const history: MonthPoint[] = hItems.map((i) => ({
    month: `${i.year}-${String(i.month).padStart(2, "0")}`, traffic: num(i.etv), keywords: num(i.count),
    top10: i.pos_1 === undefined ? null : (num(i.pos_1) ?? 0) + (num(i.pos_2_3) ?? 0) + (num(i.pos_4_10) ?? 0),
    fromPage: i.pos_11_20 === undefined ? null : PAGE_BUCKETS.map((_, p) => PAGE_BUCKETS.slice(Math.max(p, 2)).reduce((s, k) => s + (num(i[k]) ?? 0), 0)),
  })).sort((a, b) => a.month.localeCompare(b.month));
  const histDate = day(histS?.fetchedAt);
  const change = (cur: number | null, base: number | null) => (cur !== null && base ? (100 * (cur - base)) / base : null);
  const peakOf = (k: "traffic" | "keywords") => history.reduce<number | null>((mx, p) => (p[k] !== null && (mx === null || (p[k] as number) > mx) ? p[k] : mx), null);
  const last = history[history.length - 1], prev = history[history.length - 2];
  const tPeak = peakOf("traffic"), kPeak = peakOf("keywords");
  const trend = (label: string, route: string): Spec => ({ label, route, source: "DataForSEO Labs", date: histDate, isEstimate: true, display: fmtSigned, unit: "%" });
  put("traffic.peak", tPeak, { label: "Peak visits (est.)", route: "/app/traffic-history", source: "DataForSEO Labs", date: histDate, isEstimate: true });
  const bigT = Math.max(last?.traffic ?? 0, tPeak ?? 0) >= MIN_SIZE.trendTraffic, bigK = Math.max(last?.keywords ?? 0, kPeak ?? 0) >= MIN_SIZE.trendKeywords;
  const small = "too little traffic for a fair % change";
  put("traffic.changeFromPeak", history.length >= 3 && bigT ? change(last?.traffic ?? null, tPeak) : null, trend("Visits vs 13-month peak", "/app/traffic-history"), "no_data", bigT ? undefined : small);
  put("traffic.changeFromPrevious", history.length >= 2 && bigT ? change(last?.traffic ?? null, prev?.traffic ?? null) : null, trend("Visits vs last month", "/app/traffic-history"), "no_data", bigT ? undefined : small);
  put("keywords.changeFromPeak", history.length >= 3 && bigK ? change(last?.keywords ?? null, kPeak) : null, { ...trend("Keywords vs 13-month peak", "/app/traffic-history"), isEstimate: false }, "no_data", bigK ? undefined : "too few keywords for a fair % change");
  put("keywords.changeFromPrevious", history.length >= 2 && bigK ? change(last?.keywords ?? null, prev?.keywords ?? null) : null, { ...trend("Keywords vs last month", "/app/traffic-history"), isEstimate: false }, "no_data", bigK ? undefined : "too few keywords for a fair % change");
  const peakMonth = history.find((p) => p.keywords !== null && p.keywords === kPeak);
  put("keywords.top10ChangeFromPeak", history.length >= 3 && bigK && peakMonth?.top10 ? change(last?.top10 ?? null, peakMonth.top10) : null,
    { ...trend("Page-one keywords vs the keyword peak", "/app/traffic-history"), isEstimate: false }, "no_data");
  const rkS = unwrap(raw.rankedKeywords) as any;
  const nameTokens = (project.name ?? domain.split(".")[0] ?? "").toLowerCase().split(/[^a-z0-9]+/).filter((t: string) => t.length >= 3);
  const topKeywords: KeywordRow[] = ((rkS?.result?.items ?? []) as any[]).map((i) => ({
    keyword: String(i.keyword), position: num(i.position) ?? 0, volume: num(i.search_volume), traffic: num(i.etv),
    isBrand: i.intent === "navigational" || nameTokens.some((t: string) => String(i.keyword).toLowerCase().includes(t)),
  }));

  // ── Competitor: the user's first tracked competitor, else the app's first suggestion.
  const cs = unwrap(raw.competitors) as any;
  const trackedComp = ((unwrap(raw.compSettings) as any)?.tracked ?? []) as any[];
  const items = (cs?.result?.items ?? []) as any[];
  const pick = (trackedComp.length ? items.find((c) => trackedComp.some((t: any) => String(t.domain ?? t) === c.domain)) : null) ?? items[0] ?? null;
  const compDate = day(cs?.fetchedAt);
  const competitor: Competitor | null = pick ? {
    domain: String(pick.domain), basis: trackedComp.length && pick !== items[0] ? "tracked" : trackedComp.length ? "tracked" : "suggested",
    keywords: num(pick.total?.count), traffic: num(pick.total?.etv), sharedKeywords: num(pick.intersections), date: compDate,
  } : null;
  const ourKw = num(org?.count), ourTr = num(org?.etv);
  const cspec = (label: string, display?: (v: number) => string, est = false): Spec => ({ label, route: "/app/competitors", source: "DataForSEO Labs", date: compDate, display, isEstimate: est });
  const ratioFmt = (v: number) => `${(Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, "")}×`;
  const kwBig = (competitor?.keywords ?? 0) >= MIN_SIZE.competitorKeywords && (ourKw ?? 0) >= MIN_SIZE.competitorKeywords;
  const trBig = (competitor?.traffic ?? 0) >= MIN_SIZE.competitorTraffic && (ourTr ?? 0) >= MIN_SIZE.competitorTraffic;
  put("competitor.keywordRatio", kwBig && competitor?.keywords && ourKw ? competitor.keywords / ourKw : null, cspec("Their keywords vs yours", ratioFmt), "no_data", competitor && !kwBig ? "too few keywords on one side to compare" : undefined);
  put("competitor.trafficRatio", trBig && competitor?.traffic && ourTr ? competitor.traffic / ourTr : null, cspec("Their visits vs yours (est.)", ratioFmt, true), "no_data", competitor && !trBig ? "too little traffic on one side to compare" : undefined);
  put("competitor.sharedKeywords", competitor?.sharedKeywords ?? null, cspec("Keywords you share"));
  put("competitor.trafficGap", trBig && competitor?.traffic !== null && competitor?.traffic !== undefined && ourTr !== null ? competitor.traffic - ourTr : null, cspec("Visit gap (est.)", (v) => `${v < 0 ? "−" : ""}${fmtCount(Math.abs(v))}`, true));

  // ── Backlinks
  const bl = unwrap(raw.backlinks) as any, b = bl?.result ?? null, blDate = day(bl?.fetchedAt);
  const bspec = (label: string, route = "/app/backlinks/overview", display?: (v: number) => string, unit?: string): Spec => ({ label, route, source: "DataForSEO Backlinks", date: blDate, display, unit });
  put("backlinks.domainRank", num(b?.rank), bspec("Domain rank", undefined, (v) => String(v), "/1000"));
  put("backlinks.total", num(b?.backlinks), bspec("Backlinks"));
  put("backlinks.referringDomains", num(b?.referring_domains), bspec("Linking sites", "/app/referring-domains"));
  const last30 = unwrap(raw.rdLast30) as any;
  const net30 = num(last30?.result?.new) !== null && num(last30?.result?.lost) !== null && num(b?.referring_domains) ? (100 * (last30.result.new - last30.result.lost)) / b.referring_domains : null;
  put("backlinks.referringDomainsNet30", net30, { ...bspec("Linking sites, 30-day net", "/app/referring-domains", fmtSigned, "%"), date: day(last30?.fetchedAt) });
  // Blocked to checker: the backlink crawler got 403 for a URL that odito's own site audit loaded fine.
  const normUrl = (u: unknown) => String(u ?? "").toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  const audited = new Set(((hubs.aeo?.pages ?? []) as any[]).map((p) => normUrl(p.url)));
  const ffItems = ((unwrap(raw.fixFirst) as any)?.result?.items ?? []) as any[];
  const blocked = ffItems.filter((i) => i.status_code === 403 && audited.has(normUrl(i.url)));
  const blockedLinks = blocked.reduce((s, i) => s + (num(i.broken_backlinks) ?? 0), 0);
  const realBroken = num(b?.broken_backlinks) !== null ? Math.max(0, b.broken_backlinks - blockedLinks) : null;
  put("backlinks.broken", realBroken, bspec("Backlinks to pages that really fail"));
  put("backlinks.blockedToChecker", unwrap(raw.fixFirst) ? blockedLinks : null, { ...bspec("Backlinks the link checker could not open", "/app/backlinks/top-pages"), date: day((unwrap(raw.fixFirst) as any)?.fetchedAt) },
    "no_data", "top linked pages not stored");
  put("backlinks.brokenShare", realBroken !== null && num(b?.backlinks) ? (100 * realBroken) / b.backlinks : null, bspec("Backlinks to pages that really fail", undefined, fmtPct, "%"));
  put("backlinks.spamScore", num(b?.backlinks_spam_score), bspec("Spam score", undefined, (v) => String(v), "/100"));
  const tox = unwrap(raw.rdToxic) as any;
  put("backlinks.toxicShare", num(tox?.result?.count) !== null && num(b?.referring_domains) ? (100 * tox.result.count) / b.referring_domains : null, { ...bspec("Spammy linking sites", "/app/referring-domains", fmtPct, "%"), date: day(tox?.fetchedAt) });
  put("backlinks.dofollowShare", num(b?.referring_domains) && num(b?.referring_domains_nofollow) !== null ? (100 * (b.referring_domains - b.referring_domains_nofollow)) / b.referring_domains : null, bspec("Linking sites that pass value", undefined, fmtPct, "%"));
  const tp = unwrap(raw.tpCounts) as any;
  put("backlinks.linkedErrorPages", num(tp?.result?.errors), { ...bspec("Linked pages that error", "/app/backlinks/top-pages"), date: day(tp?.fetchedAt) });
  // Anchor mix: needs the app's classifier (frontend/components/dashboard/anchors/mapAnchor.js) — wired in step 2.
  const anc = unwrap(raw.anchors) as any;
  const anchorMix: AnchorShare[] | null = null;
  put("anchors.outOfRange", null, { label: "Anchor types out of range", route: "/app/backlinks/anchors", source: "DataForSEO Backlinks", date: day(anc?.fetchedAt) }, "no_data", anc?.result ? "collected; classification not wired yet" : "anchor profile never collected");

  // ── AI search
  const bots = hubs.aiso?.bots as Record<string, string> | undefined;
  const BOT_KEYS = ["gptbot", "claudebot", "perplexitybot", "google_extended", "bingbot"];
  const known = bots ? BOT_KEYS.filter((k) => bots[k] === "pass" || bots[k] === "fail") : [];
  const aiSpec = (label: string, route: string, display?: (v: number) => string): Spec => ({ label, route, source: "Site audit", date: aiDate, display });
  put("ai.botsAllowed", known.length === 5 ? known.filter((k) => bots![k] === "pass").length : null, aiSpec("AI crawlers allowed", "/app/aiso", (v) => `${v} of 5`));
  put("ai.llmsTxt", bots?.llms_txt === "pass" ? 1 : bots?.llms_txt === "fail" ? 0 : null, aiSpec("llms.txt", "/app/aiso", (v) => (v ? "Present" : "Missing")));
  const qc = hubs.aeo?.structure?.question_coverage;
  put("ai.questionHeadingShare", num(qc?.total_h2_sum) ? (100 * (num(qc.question_h2_sum) ?? 0)) / qc.total_h2_sum : null, aiSpec("Headings that ask a question", "/app/aeo-hub", () => `${num(qc?.question_h2_sum)} of ${num(qc?.total_h2_sum)}`));
  put("ai.faqSchemaPages", num(hubs.aeo?.structure?.faq_intelligence?.pages_with_faq_schema), aiSpec("Pages with FAQ markup", "/app/aeo-hub"));
  const aio = unwrap(raw.aio) as any;
  const appearance = num(aio?.latest?.appearanceRate ?? aio?.overview?.appearanceRate);
  put("ai.aioAppearance", appearance === null ? null : appearance * 100, { label: "Shown in Google AI Overviews", route: "/app/google-ai-overview", source: "Google AI Overview", date: day(aio?.latest?.completedAt ?? aio?.latest?.createdAt), display: fmtPct, unit: "%" }, "no_data", "no AI Overview run yet");

  // ── Google accounts (last 30 days vs the 30 before, from a 90-day series)
  const windowSum = (series: Record<string, any>[], key: string, from: number, to: number) => {
    const rows = series.slice(Math.max(0, series.length - to), series.length - from);
    return rows.length ? rows.reduce((s, r) => s + (num(r[key]) ?? 0), 0) : null;
  };
  const gscMissing = connections.searchConsole === "not_connected" ? "not_connected" : "no_data";
  const gscDate = day(gscSeries[gscSeries.length - 1]?.date as unknown);
  const gspec = (label: string, display?: (v: number) => string): Spec => ({ label, route: "/app/google-visibility/search-console", source: "Google Search Console", date: gscDate, display });
  const clicks30 = windowSum(gscSeries, "clicks", 0, 30), clicksPrev = gscSeries.length >= 60 ? windowSum(gscSeries, "clicks", 30, 60) : null;
  put("gsc.clicks", clicks30, gspec("Clicks from Google"), gscMissing);
  put("gsc.impressions", windowSum(gscSeries, "impressions", 0, 30), gspec("Times shown in Google"), gscMissing);
  const posRows = gscSeries.slice(-30).filter((r) => num(r.position) !== null);
  put("gsc.avgPosition", posRows.length ? posRows.reduce((s, r) => s + r.position, 0) / posRows.length : null, gspec("Average position", (v) => (Math.round(v * 10) / 10).toString()), gscMissing);
  put("gsc.clicksChange", (clicksPrev ?? 0) >= MIN_SIZE.gscClicksTrend ? change(clicks30, clicksPrev) : null, gspec("Clicks vs previous 30 days", fmtSigned), gscMissing, clicksPrev !== null && clicksPrev < MIN_SIZE.gscClicksTrend ? "too few clicks for a fair % change" : undefined);
  const gaSeries = (gaData?.series ?? []) as Record<string, any>[];
  const gaMissing = connections.analytics === "not_connected" ? "not_connected" : "no_data";
  const gaDate = day(gaSeries[gaSeries.length - 1]?.date);
  const aspec = (label: string, display?: (v: number) => string): Spec => ({ label, route: "/app/google-visibility/analytics", source: "Google Analytics", date: gaDate, display });
  const users30 = windowSum(gaSeries, "users", 0, 30), usersPrev = gaSeries.length >= 60 ? windowSum(gaSeries, "users", 30, 60) : null;
  put("ga.users", users30, aspec("Visitors"), gaMissing);
  put("ga.sessions", windowSum(gaSeries, "sessions", 0, 30), aspec("Visits"), gaMissing);
  put("ga.usersChange", change(users30, usersPrev), aspec("Visitors vs previous 30 days", fmtSigned), gaMissing);
  const gbpMissing = connections.businessProfile === "not_connected" ? "not_connected" : "no_data";
  const rDate = day(gbpRating?.lastSyncedAt);
  const rspec = (label: string, display?: (v: number) => string, route = "/app/google-visibility/business-profile/reviews"): Spec => ({ label, route, source: "Google Business Profile", date: rDate, display });
  put("gbp.rating", gbpRating?.available ? num(gbpRating.averageRating) : null, rspec("Google rating", (v) => `${v.toFixed(1)}★`), gbpMissing);
  put("gbp.reviewCount", gbpRating?.available ? num(gbpRating.totalReviewCount) : null, rspec("Google reviews"), gbpMissing);
  put("gbp.replyRate", gbpRating?.available && num(gbpRating.syncedReviewCount) ? (100 * (num(gbpRating.repliedCount) ?? 0)) / gbpRating.syncedReviewCount : null, rspec("Reviews answered", fmtPct), gbpMissing);
  const gbpSeries = (gbpTr?.series ?? []) as Record<string, any>[];
  put("gbp.actions", gbpSeries.length ? gbpSeries.reduce((s, r) => s + (num(r.calls) ?? 0) + (num(r.directions) ?? 0) + (num(r.clicks) ?? 0), 0) : null,
    { ...rspec("Calls, directions and website clicks", undefined, "/app/google-visibility/business-profile"), date: day(gbpSeries[gbpSeries.length - 1]?.date) }, gbpMissing);

  put("fix.autoFixAvailable", connections.cms !== "none" ? 1 : null, { label: "One-click fixes", route: "/app/settings", source: "Connection", date: opts.readOn ?? null, display: () => (connections.cms === "wix" ? "Wix connected" : "WordPress connected") }, "not_connected", "no WordPress or Wix connection");

  const data: ProjectReportData = {
    meta: {
      projectId: String(audit?.projectId ?? ""), name: String(project.name || opts.name || domain), domain,
      market: [project.country, project.language].filter(Boolean).join(" · ") || "Google",
      pronunciation: opts.pronunciation, readOn: opts.readOn ?? new Date().toISOString().slice(0, 10), isTestFixture: Boolean((raw as any).__testFixture),
    },
    connections, metrics,
    areaOrder: ["area.onPage", "area.technical", "area.accessibility", "area.performance", "area.keywordRanking", "area.searchConsole", "area.analytics", "area.businessProfile", "area.aiVisibility", "area.aeo", "area.aiso", "area.geo"],
    history, keywordBuckets, topKeywords, trackedKeywords: tracked, competitor, issueTypes, technicalChecks, anchorMix, checks: [],
  };
  return runChecks(data, raw);
}
