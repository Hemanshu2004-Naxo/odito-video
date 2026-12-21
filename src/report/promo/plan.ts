/**
 * Promo plan: the poster scenes for one project, built ONLY from saved report data. Pure (no Node, no React).
 * A scene whose data is missing or not "ok" is dropped, never filled in. Every on-screen number is the app's own
 * displayText, except three computed ones (shares/sums from the same saved history), whose maths is shown here.
 *
 * The voice says one short sentence per scene. Captions show what the voice says; headlines are worded differently.
 */
import type { Metric, MetricKey, ProjectReportData } from "../data/types";
import { grade, THRESHOLDS } from "../rules/thresholds";
import type { Tone } from "./theme";

export type PromoScene =
  | { id: "intro"; name: string; headline: string }
  | { id: "brand"; query: string; domain: string; title: string; headline: string }
  | { id: "visits"; peak: string; peakValue: number; now: string; nowValue: number; change: string; since: string; series: number[]; peakIndex: number; headline: string }
  | { id: "lostDeep"; page: number; peakPerPage: number[]; nowPerPage: number[]; lostShare: string; headline: string }
  | { id: "pageOne"; now: string; nowValue: number; change: string; peakPerPage: number[]; nowPerPage: number[]; headline: string }
  | { id: "scores"; items: { label: string; value: number; display: string; tone: Tone }[]; headline: string }
  | { id: "speed"; display: string; value: number; target: number; tone: Tone; headline: string }
  | { id: "competitor"; domain: string; you: string; youValue: number; them: string; themValue: number; ratio: string; gap: string; headline: string }
  | { id: "quickWins"; items: { text: string; oneClick: boolean }[]; headline: string }
  | { id: "outro"; oneClick: number; headline: string; button: string }
  | { id: "end"; domain: string };

export interface PromoLine { say: string; cap: string }
export interface PlannedScene { scene: PromoScene; line: PromoLine | null; minSeconds: number }

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const monthName = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1];
const ok = (m: Metric | undefined): m is Metric<number> & { value: number } => !!m && m.status === "ok" && typeof m.value === "number";
const toneOfGrade = (g: string): Tone => (g === "great" || g === "good" ? "good" : g === "needs_work" ? "warn" : g === "poor" ? "bad" : "neutral");
/** Same compact style the app uses ("81.2K", "185K"). */
export const compact = (v: number) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)}K` : String(Math.round(v)));

/** Short poster names for audit issue codes (the app's labels are long). Unknown codes keep the app's label. */
const SHORT_ISSUE: Record<string, string> = {
  mixed_http_https: "Secure every file",
  sameas_array: "Link social profiles",
  images_missing_alt_text: "Describe images",
  missing_meta_description: "Add page summaries",
  h1_missing: "Add page headings",
};

const AREA_SHORT: Partial<Record<MetricKey, string>> = {
  "area.onPage": "On-Page", "area.technical": "Technical", "area.accessibility": "Access", "area.performance": "Performance",
  "area.aeo": "AEO", "area.aiso": "AISO", "area.geo": "GEO",
};

export function buildPromo(d: ProjectReportData, quickWinCodes: string[]): PlannedScene[] {
  const M = d.metrics as Record<MetricKey, Metric | undefined>;
  const out: PlannedScene[] = [];
  const name = d.meta.name;

  out.push({ scene: { id: "intro", name, headline: "your SEO in 60 seconds" }, line: { say: `Here's where ${name} stands on Google.`, cap: `Here's where ${name} stands on Google.` }, minSeconds: 3 });

  // #1 for your own name: a brand keyword at position 1 (skip rows the loader marked unreliable).
  const brand = d.topKeywords.filter((k) => k.isBrand && k.position === 1 && !k.unreliable).sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0))[0];
  if (brand) out.push({
    scene: { id: "brand", query: brand.keyword, domain: d.meta.domain, title: name, headline: "#1 for your own name" },
    line: { say: "Search for your name, and you come up first.", cap: "Search for your name, and you come up first." }, minSeconds: 3,
  });

  // Visits: peak → now (estimated, DataForSEO).
  const hist = d.history.filter((h) => typeof h.traffic === "number");
  const peak = M["traffic.peak"], now = M["traffic.organic"], chg = M["traffic.changeFromPeak"];
  if (ok(peak) && ok(now) && ok(chg) && hist.length >= 3) {
    const peakIndex = hist.reduce((b, h, i) => ((h.traffic as number) > (hist[b].traffic as number) ? i : b), 0);
    const since = monthName(hist[peakIndex].month);
    const pct = Math.abs(chg.value);
    const amount = pct > 50 && pct < 66 ? "more than half" : `${Math.round(pct)} percent`;
    out.push({
      scene: { id: "visits", peak: peak.displayText, peakValue: peak.value, now: now.displayText, nowValue: now.value, change: chg.displayText, since, series: hist.map((h) => h.traffic as number), peakIndex, headline: `Visits down ${chg.displayText.replace(/^[−-]/, "")}` },
      line: { say: `But estimated Google visits fell by ${amount} since ${since}.`, cap: `But estimated Google visits fell by ${amount} since ${since}.` }, minSeconds: 3,
    });

    // Where the lost keywords were: deepest page p (2–6) holding ≥ 85% of the loss, from the same saved history.
    const pk = d.history.find((h) => h.month === hist[peakIndex].month), cur = d.history[d.history.length - 1];
    if (pk?.fromPage && cur.fromPage && typeof pk.keywords === "number" && typeof cur.keywords === "number" && pk.keywords > cur.keywords) {
      const lost = pk.keywords - cur.keywords;
      let page = 0;
      for (let p = 2; p <= 6; p++) if ((pk.fromPage[p] - cur.fromPage[p]) / lost >= 0.85) page = p;
      const perPage = (fp: number[], top10: number) => Array.from({ length: 10 }, (_, i) => (i === 0 ? top10 : (fp[i + 1] ?? 0) - (i + 2 <= 10 ? fp[i + 2] ?? 0 : 0)));
      const peakPer = perPage(pk.fromPage, pk.top10 as number), nowPer = perPage(cur.fromPage, cur.top10 as number);
      if (page >= 2) {
        const share = ((pk.fromPage[page] - cur.fromPage[page]) / lost) * 100;
        out.push({
          scene: { id: "lostDeep", page, peakPerPage: peakPer, nowPerPage: nowPer, lostShare: `${share.toFixed(1)}%`, headline: `Most lost keywords: page ${page}+` },
          line: { say: "Most keywords you lost sat deep in the results, where few people ever look.", cap: "Most keywords you lost sat deep in the results, where few people ever look." }, minSeconds: 4,
        });
      }
      const t10 = M["keywords.top10"], t10c = M["keywords.top10ChangeFromPeak"];
      if (ok(t10) && t10c && t10c.status === "ok" && typeof t10c.value === "number" && t10c.value > -20) {
        const p = Math.round(Math.abs(t10c.value));
        out.push({
          scene: { id: "pageOne", now: t10.displayText, nowValue: t10.value, change: t10c.displayText, peakPerPage: peakPer, nowPerPage: nowPer, headline: "keywords still on page one" },
          line: { say: `Your page-one keywords held up, down just ${p} percent.`, cap: `Your page-one keywords held up, down just ${p} percent.` }, minSeconds: 3,
        });
      }
    }
  }

  // Scores: the owner's four if present, else the strongest + weakest graded areas.
  const prefer: MetricKey[] = ["area.onPage", "area.technical", "area.performance", "area.geo"];
  let keys = prefer.filter((k) => ok(M[k]));
  if (keys.length < 4) {
    const rest = d.areaOrder.filter((k) => ok(M[k]) && AREA_SHORT[k] && !keys.includes(k)).sort((a, b) => (M[a]!.value as number) - (M[b]!.value as number));
    keys = [...keys, ...rest].slice(0, 4);
  }
  if (keys.length >= 2) {
    const items = keys.map((k) => ({ label: AREA_SHORT[k] ?? M[k]!.label, value: M[k]!.value as number, display: M[k]!.displayText, tone: toneOfGrade(grade(M[k])) }));
    const sorted = [...items].sort((a, b) => b.value - a.value);
    const best = sorted[0], weak = sorted.slice(-2).reverse().filter((x) => x.tone === "bad" || x.tone === "warn");
    const say = weak.length === 2 ? `${best.label} leads, while ${weak[1].label} and ${weak[0].label} need the most work.` : weak.length === 1 ? `${best.label} leads, while ${weak[0].label} needs the most work.` : `${best.label} leads the way.`;
    out.push({ scene: { id: "scores", items, headline: "Out of 100" }, line: { say, cap: say }, minSeconds: 4 });
  }

  // Phone speed (real visitors, Chrome field data; target from the rules).
  const lcp = M["perf.fieldLcp"];
  if (ok(lcp)) {
    const tone = toneOfGrade(grade(lcp));
    const rule = THRESHOLDS["perf.fieldLcp"].rule, target = rule.kind === "lower" ? rule.good : 2.5; // from the rules file
    const secs = lcp.displayText.replace(/\s*s$/, "");
    out.push({
      scene: { id: "speed", display: lcp.displayText, value: lcp.value, target, tone, headline: `Phones wait ${lcp.displayText}` },
      line: { say: `Real visitors on phones see your main content after ${secs} seconds.`, cap: `Real visitors on phones see your main content after ${secs} seconds.` }, minSeconds: 3,
    });
  }

  // Competitor: visits race.
  const ratio = M["competitor.trafficRatio"], gap = M["competitor.trafficGap"];
  if (d.competitor && ok(now) && ok(ratio) && typeof d.competitor.traffic === "number" && d.competitor.traffic > now.value && gap && typeof gap.value === "number") {
    const g = gap.value, sig = Math.round(g / Math.pow(10, Math.floor(Math.log10(g)) - 1)) * Math.pow(10, Math.floor(Math.log10(g)) - 1);
    const amount = sig >= 1000 ? `${sig / 1000} thousand` : String(sig);
    out.push({
      scene: { id: "competitor", domain: d.competitor.domain, you: now.displayText, youValue: now.value, them: compact(d.competitor.traffic), themValue: d.competitor.traffic, ratio: ratio.displayText, gap: gap.displayText, headline: `${d.competitor.domain} gets ${ratio.displayText} your visits` },
      line: { say: `That's about ${amount} more visits than you, every month.`, cap: `That's about ${amount} more visits than you, every month.` }, minSeconds: 3,
    });
  }

  // Quick wins (the story engine's pick) + the one-click unlock.
  const wins = quickWinCodes.map((c) => d.issueTypes.find((i) => i.code === c)).filter((x): x is NonNullable<typeof x> => !!x).slice(0, 3);
  if (wins.length) {
    const n = WORDS[wins.length];
    out.push({
      scene: { id: "quickWins", items: wins.map((w) => ({ text: SHORT_ISSUE[w.code] ?? w.label, oneClick: !!w.oneClick })), headline: `${wins.length} quick wins` },
      line: { say: `Start with ${n} quick fixes.`, cap: `Start with ${n} quick fixes.` }, minSeconds: 4,
    });
    const one = wins.filter((w) => w.oneClick).length;
    if (one > 0 && d.connections.cms === "none") {
      out.push({
        scene: { id: "outro", oneClick: one, headline: `Fix ${one} of these in one click`, button: "Connect" },
        line: { say: `Connect your website to odito, and ${WORDS[one]} of these take one click.`, cap: `Connect your website to odito, and ${WORDS[one]} of these take one click.` }, minSeconds: 4,
      });
    }
  }
  out.push({ scene: { id: "end", domain: d.meta.domain }, line: null, minSeconds: 3 });
  return out;
}
