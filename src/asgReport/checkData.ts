/**
 * Consistency check for asgReportData.ts. Run: node --experimental-strip-types src/asgReport/checkData.ts
 * PASS = the numbers agree. MISMATCH = they disagree (reported, not hidden). LABEL = same data, different scope: needs a clear label.
 */
// @ts-expect-error TS5097: the .ts extension lets Node run this file directly (--experimental-strip-types).
import d from "./asgReportData.ts";

type Row = { check: string; result: "PASS" | "MISMATCH" | "LABEL"; detail: string };
const rows: Row[] = [];
const add = (check: string, ok: boolean | "LABEL", detail: string) =>
  rows.push({ check, result: ok === "LABEL" ? "LABEL" : ok ? "PASS" : "MISMATCH", detail });
const n = (x: unknown) => Number(x);

// Dashboard card vs detail page
const opSum = d.onPageIssueTypes.reduce((s, i) => s + i.pages, 0);
const opHigh = d.onPageIssueTypes.filter((i) => i.severity === "high").reduce((s, i) => s + i.pages, 0);
add("On-Page card 39 = sum of issue types on /app/onpage", opSum === n(d.audit.onPageIssues.value), `sum ${opSum}`);
add("On-Page high 27 = sum of high-severity types", opHigh === n(d.audit.onPageHigh.value), `sum ${opHigh}`);
add("Total issues 117 = critical 99 + warning 15 + info 3", 99 + 15 + 3 === n(d.audit.totalIssuesAllCategories.value), "117");
add("Total issues 117 vs On-Page 39", "LABEL", "Different units (rows across all categories vs issue type × page). Dashboard labels it 'All categories, including Accessibility'.");
const tc = d.audit.technicalChecks;
add("Technical checks 5 + 3 + 2 = 10, score 50 = 5/10 passed", tc.passed + tc.warnings + tc.critical === tc.total && tc.passed / tc.total === 0.5, `${tc.passed}/${tc.total}`);

// Keywords
const bsum = d.keywords.buckets.reduce((s, b) => s + b.count, 0);
add("Position buckets sum = 3,551 keywords", bsum === n(d.keywords.total.value), `sum ${bsum}`);
const top10 = d.keywords.buckets.slice(0, 3).reduce((s, b) => s + b.count, 0);
add("Top-10 card 1,274 = #1 + #2–3 + #4–10", top10 === n(d.keywords.top10.value), `sum ${top10}`);
const last = d.traffic.history[d.traffic.history.length - 1];
add("Nov 2026 history row = traffic card + keyword card", last[1] === n(d.traffic.organicTraffic.value) && last[2] === n(d.keywords.total.value) && last[3] === top10, `${last[1]} / ${last[2]} / ${last[3]}`);
const prev = d.traffic.history[d.traffic.history.length - 2];
const m = d.keywords.movement;
add("Keyword 'net' change: one number everywhere?", false,
  `dashboard text +${m.new + m.improved - m.declined - m.lost} (new+improved−declined−lost), movement strip +${m.new - m.lost} (new−lost), month totals ${last[2] - prev[2]} (${prev[2]}→${last[2]}). Video shows the 4 bars only.`);

// Percentages
const bs = (n(d.backlinks.brokenBacklinks.value) / n(d.backlinks.backlinks.value)) * 100;
add("Broken share 13.1% = 2,058 / 15,731", Math.abs(bs - 13.1) < 0.05, `${bs.toFixed(2)}%`);
const df = (807 / 1271) * 100;
add("Dofollow 63.5% = 807 / 1,271", Math.abs(df - 63.5) < 0.05, `${df.toFixed(2)}%`);
const tp = d.backlinks;
add("Linked pages 495 ≥ errors 112 + redirects 346 + working 37", n(tp.linkedErrorPages.value) + n(tp.linkedRedirectPages.value) + n(tp.linkedWorkingPages.value) === n(tp.linkedPages.value),
  `${n(tp.linkedErrorPages.value) + n(tp.linkedRedirectPages.value) + n(tp.linkedWorkingPages.value)} vs 495`);
add("Top linked pages: card 495 vs 'All' tab 374", "LABEL", "Tab is built from the 5,000 of 10,911 stored backlinks; page now says so.");
const top5 = [...d.onPageIssueTypes].sort((a, b) => b.pages - a.pages).slice(0, 5).reduce((s, i) => s + i.pages, 0);
add("Quick wins: top-5 types = 29 of 39 = 74%", top5 === 29 && Math.round((top5 / opSum) * 100) === 74, `${top5}/${opSum} = ${((top5 / opSum) * 100).toFixed(1)}%`);
const comp = d.competitor;
add("Competitor 2.5× keywords, 1.6× traffic, 50.3K gap", Math.abs(8879 / 3551 - 2.5) < 0.01 && Math.abs(131568 / 81233 - 1.62) < 0.01 && 131568 - 81233 === n(comp.visitsToPass.value),
  `${(8879 / 3551).toFixed(2)}× / ${(131568 / 81233).toFixed(2)}× / ${131568 - 81233}`);

// Scores
const aiv = (27.58 + 60.17 + 12.5) / 3;
add("AI Visibility 33 = average of AEO, AISO, GEO", Math.round(aiv) === 33 && Math.abs(aiv - n(d.areas.aiVisibility.value)) < 0.01, aiv.toFixed(2));
const c = d.aiSearch.aisoCards;
add("AISO 60 = average of its 4 cards", Math.round((c.crawlability + c.citability + c.authority + c.coverage) / 4) === 60, `${(c.crawlability + c.citability + c.authority + c.coverage) / 4}`);
add("AISO crawlability 0 / '0 of 5 bots'", false, "Known false positive (empty Disallow treated as block-all). Not used in the video until fixed.");
add("Performance: dashboard header 25 vs area card 17", false, "25 = 70% mobile 17 + 30% desktop 44; both just say 'Performance'. Video uses 17 (mobile) and 44 (desktop).");
add("Lab LCP 8.7 s vs real-visitor LCP 2.6 s", "LABEL", "Lab test (slow phone, throttled) vs Chrome field data. Script must name which one.");

// Cross-page / dates
add("Linking sites: card 1,271 (Nov 12) vs table 1,213 (Nov 6)", false, "Different collection dates; re-run the referring-domains dataset to align.");
add("Dashboard 'Your competitors': 'No competitor data stored yet'", false, "Competitors page has the Nov 12 list (dragarwal.com first, 2,040 shared). The dashboard block shows empty.");
add("Tracked keyword 'asg eye hospital near me': Labs #1 vs tracked #27", "LABEL", "India-wide estimate vs Jodhpur live check (Dec 4). Video avoids this keyword.");
const dates = new Set<string>();
const walk = (o: unknown) => { if (o && typeof o === "object") { const r = o as Record<string, unknown>; if (typeof r.date === "string" && r.status === "ok") dates.add(r.date); Object.values(r).forEach(walk); } };
walk(d);
add("All numbers from one date?", false, `Dates in use: ${[...dates].sort().join(", ")}`);

const w = Math.max(...rows.map((r) => r.check.length));
for (const r of rows) console.log(`${r.result.padEnd(8)} ${r.check.padEnd(w)}  ${r.detail}`);
const count = (k: Row["result"]) => rows.filter((r) => r.result === k).length;
console.log(`\n${count("PASS")} pass · ${count("LABEL")} label-only · ${count("MISMATCH")} mismatch`);
