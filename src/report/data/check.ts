/* eslint-disable @typescript-eslint/no-explicit-any -- reads the raw API bundle (untyped JSON) to cross-check it */
/**
 * General consistency check (was asgReport/checkData.ts, now for every project).
 *
 * Each check compares two places in the app that should agree. When they don't, the metrics involved get
 * status "unreliable" and the story / scenes skip them: one bad number never breaks the video, and is never shown.
 * "label" = both numbers are right but measure different things (kept, the script must name which one).
 */
import type { CheckResult, Metric, MetricKey, ProjectReportData } from "./types";
import type { RawBundle } from "./loadProject";
import { DROP_DAYS, PEAK_SANITY, RANK_DISAGREEMENT, STALE_DAYS } from "../rules/thresholds";

const body = (raw: RawBundle, k: string): any => {
  const e = raw[k];
  if (!e || e.status >= 400 || !e.body) return null;
  const b = e.body as Record<string, unknown>;
  return typeof b === "object" && "data" in b ? b.data : b;
};

export function runChecks(data: ProjectReportData, raw: RawBundle): ProjectReportData {
  const M = data.metrics;
  const checks: CheckResult[] = [];
  const ok = (k: MetricKey) => M[k]?.status === "ok";
  const v = (k: MetricKey) => (ok(k) ? (M[k] as Metric).value as number : null);
  const mark = (keys: MetricKey[], reason: string) => {
    for (const k of keys) {
      const m = M[k];
      if (m && m.status === "ok") { m.status = "unreliable"; m.reason = reason; }
    }
    return keys;
  };
  const add = (id: string, pass: boolean | "label", detail: string, onFail: MetricKey[] = [], reason = detail) =>
    checks.push({ id, result: pass === "label" ? "label" : pass ? "pass" : "mismatch", detail, marked: pass === false ? mark(onFail, reason) : [] });

  // 1. Keyword position buckets add up to the keyword total, and page one = #1 + #2–3 + #4–10.
  if (data.keywordBuckets && ok("keywords.total")) {
    const sum = data.keywordBuckets.reduce((s, b) => s + b.count, 0);
    const top = data.keywordBuckets.slice(0, 3).reduce((s, b) => s + b.count, 0);
    add("keyword-buckets", sum === v("keywords.total") && top === v("keywords.top10"),
      `buckets ${sum} vs total ${v("keywords.total")}; page one ${top} vs ${v("keywords.top10")}`,
      ["keywords.total", "keywords.top10", "keywords.top10Share"]);
  }

  // 2. The newest history month equals the current overview (else the trend lines can't be trusted).
  const last = data.history[data.history.length - 1];
  if (last && ok("traffic.organic") && last.traffic !== null) {
    const same = Math.abs(last.traffic - (v("traffic.organic") as number)) <= Math.max(1, 0.01 * last.traffic)
      && (last.keywords === null || last.keywords === v("keywords.total"));
    add("history-matches-current", same, `history ${last.month}: ${Math.round(last.traffic)} visits / ${last.keywords} keywords vs overview ${Math.round(v("traffic.organic") as number)} / ${v("keywords.total")}`,
      ["traffic.changeFromPeak", "traffic.changeFromPrevious", "keywords.changeFromPeak", "keywords.changeFromPrevious", "traffic.peak"]);
  }

  // 3. "Net" keyword change: DataForSEO's new − lost vs the change in monthly totals. The video only uses monthly totals.
  const org = body(raw, "rankOverview")?.result?.organic;
  const prev = data.history[data.history.length - 2];
  if (org && last?.keywords != null && prev?.keywords != null) {
    const netNewLost = (org.is_new ?? 0) - (org.is_lost ?? 0), netTotals = last.keywords - prev.keywords;
    add("keyword-net", netNewLost === netTotals ? true : "label",
      `new − lost = ${netNewLost}, monthly totals ${prev.keywords} → ${last.keywords} = ${netTotals}. The video uses monthly totals only and never says "net".`);
  }

  // 4. AI crawlers: AISO says the bots are blocked, while the Technical check says robots.txt is fine.
  //    No read endpoint exposes a second crawler check, so a disagreement = unreliable (skip, never accuse).
  const robots = (body(raw, "technical")?.checks ?? []).find((c: any) => c.id === "robots_txt");
  const crawl = body(raw, "aiso")?.cards?.crawlability;
  if (robots && ok("ai.botsAllowed")) {
    const disagree = robots.status === "OK" && v("ai.botsAllowed") === 0 && crawl && crawl.total_passed === 0;
    add("ai-crawlers-vs-robots", !disagree,
      disagree ? `Technical: "${robots.message}". AISO: 0 of 5 AI crawlers allowed, crawlability ${crawl.total_passed}/${crawl.checks_executed} passed.` : "agree",
      ["ai.botsAllowed", "area.aiso", "area.aiVisibility"],
      "AISO crawler check disagrees with the robots.txt check (known empty-Disallow bug)");
  }

  // 5. AI Visibility = average of AEO, AISO, GEO (same audit).
  if (ok("area.aiVisibility") && ok("area.aeo") && ok("area.aiso") && ok("area.geo")) {
    const avg = ((v("area.aeo") as number) + (v("area.aiso") as number) + (v("area.geo") as number)) / 3;
    add("ai-visibility-average", Math.abs(avg - (v("area.aiVisibility") as number)) <= 1.5, `avg ${avg.toFixed(1)} vs ${v("area.aiVisibility")}`, ["area.aiVisibility"]);
  }

  // 6. Broken backlinks: summary share re-computed.
  if (ok("backlinks.broken") && ok("backlinks.total")) {
    const share = (100 * (v("backlinks.broken") as number)) / (v("backlinks.total") as number);
    add("broken-share", v("backlinks.broken")! <= v("backlinks.total")!, `${share.toFixed(1)}% of backlinks`, ["backlinks.broken", "backlinks.brokenShare"]);
  }

  // 7. Linking sites: summary card vs the stored list (different collection dates → label, the video uses the card).
  const rdBuckets = body(raw, "rdBuckets");
  if (rdBuckets?.result?.buckets && ok("backlinks.referringDomains")) {
    const listTotal = rdBuckets.result.buckets.reduce((s: number, b: any) => s + (b.count ?? 0), 0);
    const listDate = String(rdBuckets.fetchedAt ?? "").slice(0, 10), cardDate = M["backlinks.referringDomains"]!.date;
    add("linking-sites-card-vs-list", listTotal === v("backlinks.referringDomains") ? true : "label",
      `card ${v("backlinks.referringDomains")} (${cardDate}) vs list ${listTotal} (${listDate}). Video uses the card; the list page is not captured until re-run.`);
  }

  // 8. Tracked keyword vs the Labs position for the same keyword.
  for (const t of data.trackedKeywords) {
    const lab = data.topKeywords.find((k) => k.keyword.toLowerCase() === t.keyword.toLowerCase());
    if (lab && t.desktop !== null && Math.abs(lab.position - t.desktop) > RANK_DISAGREEMENT) {
      lab.unreliable = true;
      add(`rank:${t.keyword}`, false, `"${t.keyword}": India-wide estimate #${lab.position} vs tracked check #${t.desktop} desktop / #${t.mobile ?? "–"} mobile (${t.date}). This keyword is not used.`);
    }
  }

  // 9. Performance: dashboard header (70% mobile + 30% desktop) vs the grid card (mobile).
  const header = body(raw, "overview")?.performance?.summary?.performanceScore;
  if (typeof header === "number" && ok("perf.mobileScore")) {
    add("performance-label", header === v("perf.mobileScore") ? true : "label",
      `dashboard header ${header} (70/30 weighted) vs card ${v("perf.mobileScore")} (mobile). Video always says "mobile" / "desktop".`);
  }

  // 10. Lab vs real visitors (both kept; the script names which one).
  if (ok("perf.lcpMobile") && ok("perf.fieldLcp")) {
    add("lcp-lab-vs-field", "label", `lab ${M["perf.lcpMobile"]!.displayText} vs real visitors ${M["perf.fieldLcp"]!.displayText}`);
  }

  // 11. Dates spread (report only).
  const dates = [...new Set(Object.values(M).filter((m) => m?.status === "ok" && m.source !== "Connection").map((m) => m!.date as string))].sort();
  if (dates.length) {
    const spanDays = (Date.parse(dates[dates.length - 1]) - Date.parse(dates[0])) / 86_400_000;
    add("date-spread", spanDays <= 7 ? true : "label", `${dates.length} collection dates, ${dates[0]} → ${dates[dates.length - 1]} (${Math.round(spanDays)} days)`);
  }

  // 12. Peak sanity (owner): a peak > PEAK_SANITY.ratio× today needs PEAK_SANITY.months consecutive months within
  //     PEAK_SANITY.near of it. A one-month spike is more likely a provider artefact than a real high.
  for (const [k, field] of [["traffic.changeFromPeak", "traffic"], ["keywords.changeFromPeak", "keywords"]] as const) {
    const h = data.history.filter((p) => p[field] !== null);
    const cur = h[h.length - 1]?.[field] ?? null, peak = h.reduce((mx, p) => Math.max(mx, p[field] as number), 0);
    if (!M[k] || M[k]!.status !== "ok" || cur === null || !cur || peak <= PEAK_SANITY.ratio * cur) continue;
    let run = 0, best = 0;
    for (const p of h) { run = (p[field] as number) >= PEAK_SANITY.near * peak ? run + 1 : 0; best = Math.max(best, run); }
    const near = h.filter((p) => (p[field] as number) >= PEAK_SANITY.near * peak).map((p) => p.month).join(", ");
    const pass = best >= PEAK_SANITY.months;
    add(`peak-sanity:${field}`, pass, `${field} peak ${Math.round(peak)} is ${(peak / cur).toFixed(1)}× today (${Math.round(cur)}); months within ${PEAK_SANITY.near * 100}% of it: ${near} (longest run ${best})`,
      [k, ...(field === "keywords" ? (["keywords.top10ChangeFromPeak"] as MetricKey[]) : [])], `peak backed by only ${best} month(s): likely a provider artefact`);
  }

  // 13. Age: older than STALE_DAYS → the script says the date; older than DROP_DAYS → not used ("needs a fresh scan").
  const read = Date.parse(data.meta.readOn);
  const dropped: MetricKey[] = [], dated: MetricKey[] = [];
  for (const m of Object.values(M)) {
    if (!m || m.status !== "ok" || !m.date || m.source === "Connection") continue;
    const age = (read - Date.parse(m.date)) / 86_400_000;
    if (age > DROP_DAYS) { m.status = "stale"; m.reason = `collected ${m.date}, older than ${DROP_DAYS} days: needs a fresh scan`; dropped.push(m.key); }
    else if (age > STALE_DAYS) { m.sayDate = true; dated.push(m.key); }
  }
  if (dropped.length || dated.length) checks.push({ id: "age", result: "label", detail: `${dated.length} metrics older than ${STALE_DAYS} days (date is spoken), ${dropped.length} older than ${DROP_DAYS} days (not used)`, marked: dropped });

  data.checks = checks;
  return data;
}
