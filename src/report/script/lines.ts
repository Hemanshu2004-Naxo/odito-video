/**
 * Sentence templates. Per topic: a win line (great/good, plus an optional "to go further"), a problem line
 * (needs_work / poor: what it is + why it matters + the fix) and a short headline for the hook. 2–3 variants where it
 * helps, picked by Ctx.pick (seeded by project id → same project, same script).
 *
 * Tone: good = specific praise + how to go further · needs_work = what + why + fix · poor = plain, never scary, always
 * followed by the fix · missing = "connect X to see Y" (unlock chapter only). Every number comes from c.m / c.n.
 */
import type { MetricKey, ProjectReportData } from "../data/types";
import { THRESHOLDS } from "../rules/thresholds";
import type { Topic } from "../story/topics";
import { Ctx, sentenceCase, type Line, type Part } from "./parts";
import { speakSeconds, spellDecimal, spellInt } from "./speak";
import { TECH_NAMES } from "./issueNames";
import type { TechnicalCheck } from "../data/types";

const ok = (d: ProjectReportData, k: MetricKey) => d.metrics[k]?.status === "ok";
const val = (d: ProjectReportData, k: MetricKey) => Number(d.metrics[k]?.value);

export function joinLines(...ls: (Line | null | undefined)[]): Line {
  const xs = ls.filter(Boolean) as Line[];
  return {
    cap: sentenceCase(xs.map((l) => l.cap).join(" ")), say: sentenceCase(xs.map((l) => l.say).join(" ")), keys: [...new Set(xs.flatMap((l) => l.keys))],
    pauses: xs.reduce((s, l) => s + l.pauses, 0), words: xs.reduce((s, l) => s + l.words, 0), seconds: xs.reduce((s, l) => s + l.seconds, 0),
  };
}

// ── Speed ──────────────────────────────────────────────────────────────────────────────────────────────────────────
const isField = (k: MetricKey | null) => !!k && k.startsWith("perf.field");
const isShift = (k: MetricKey | null) => k === "perf.fieldCls" || k === "perf.clsMobile";

/** Google's "good" line for a speed metric, as a Part. */
function target(c: Ctx, key: MetricKey): Part {
  const r = THRESHOLDS[key].rule as { good: number };
  const unit = c.data.metrics[key]?.unit;
  if (unit === "s") return c.t(`${r.good} s`, speakSeconds(r.good));
  if (unit === "ms") return c.t(`${r.good} ms`, `${spellInt(r.good)} milliseconds`);
  return c.t(String(r.good), spellDecimal(r.good));
}

/** "real visitors on phones wait 2.6 s to see your main content" etc. */
function speedFact(c: Ctx, k: MetricKey): Line {
  switch (k) {
    case "perf.fieldLcp": return c.s`real visitors on phones wait ${c.m(k)} to see your main content`;
    case "perf.fieldInp": return c.s`real visitors wait ${c.m(k)} for the page to react to a tap`;
    case "perf.lcpMobile": return c.s`in Google's phone test, it takes ${c.m(k)} to see your main content`;
    case "perf.tbtMobile": return c.s`in Google's phone test, the page freezes for ${c.m(k)} while it loads`;
    case "perf.fieldCls": return c.s`for real visitors, your pages jump around while they load, a layout shift of ${c.m(k)}`;
    default: return c.s`in Google's phone test, your pages jump around while they load, a layout shift of ${c.m(k)}`;
  }
}

function speedProblem(c: Ctx, t: Topic): Line {
  const d = c.data, k = t.primary!;
  if (isShift(k)) {
    return joinLines(c.s`Speed: ${speedFact(c, k)}. ${c.p}`, c.s`The target is ${target(c, k)}. Giving images and banners a fixed size stops it.`);
  }
  const close = t.grade === "needs_work";
  const main = c.s`Speed: ${speedFact(c, k)}. ${c.p} Google's target is ${target(c, k)}${close ? ", so you're close" : ""}.`;
  // Lab data only explains when real-visitor data did the grading (owner rule 1).
  const lab = c.labExplain && isField(k) && k === "perf.fieldLcp" && ok(d, "perf.lcpMobile")
    ? c.s`Google's own test, on a slower phone, takes ${c.m("perf.lcpMobile")}.` : null;
  const fix = c.pick("speed.fix", [() => c.s`Smaller images and delaying heavy scripts are the fix.`, () => c.s`Lighter images and fewer heavy scripts close the gap.`]);
  return joinLines(main, lab, fix);
}

function speedWin(c: Ctx, t: Topic, further: boolean): Line {
  const k = t.primary!;
  const base = isShift(k) ? c.s`Your pages stay steady while they load.` : c.s`Speed is a strength: ${speedFact(c, k)}, inside Google's ${target(c, k)} target.`;
  return joinLines(base, further ? c.s`To keep it there, check new images are compressed before they go live.` : null);
}

// ── Wins ───────────────────────────────────────────────────────────────────────────────────────────────────────────
type WinGen = (c: Ctx, t: Topic, further: boolean) => Line;
const f = (further: boolean, l: Line) => (further ? l : null);

const WIN: Partial<Record<Topic["id"], WinGen>> = {
  speed: speedWin,
  pageOne: (c, _t, fu) => joinLines(c.pick("pageOne.win", [
    () => c.s`${c.m("keywords.top10")} of your keywords are on Google's first page, ${c.m("keywords.top10Share")} of everything you rank for. ${c.p}`,
    () => c.s`You have ${c.m("keywords.top10")} keywords on Google's first page. ${c.p}`,
  ]), f(fu, c.s`To go further, push the ones sitting just below the top three.`)),
  brandSearch: (c) => c.pick("brand.win", [() => c.s`When people search for ${c.name} by name, you come first.`, () => c.s`Searches for ${c.name} by name put you at number one.`]),
  onPage: (c, _t, fu) => joinLines(c.s`Your pages are well built: about ${c.m("audit.onPageIssuesPerPage")} small issue a page.`, f(fu, c.s`Clearing the last ${c.m("audit.onPageIssues")} takes you to the top.`)),
  technical: (c, _t, fu) => {
    const fails = failingChecks(c.data);
    return joinLines(c.s`The technical basics are solid: ${c.m("audit.technicalPassed")} technical checks pass.`,
      fu && fails.length ? c.s`${fails.length === 1 ? "The one left" : "Still open"}: ${checkList(c, fails, 2)}.` : null,
      fu && fails.length ? serverNote(c, fails.slice(0, 2)) : null);
  },
  accessibility: (c, _t, fu) => (val(c.data, "audit.accessibilityTypes") === 0
    ? c.s`We found no accessibility issues, so the site works with a keyboard or screen reader.`
    : joinLines(c.s`Accessibility is good: ${c.m("audit.accessibilityTypes")} ${val(c.data, "audit.accessibilityTypes") === 1 ? "kind" : "kinds"} of issue left.`, f(fu, c.s`Fixing ${val(c.data, "audit.accessibilityTypes") === 1 ? "it" : "them"} makes the site usable for everyone.`))),
  links: (c) => c.s`Almost every link to you works: only ${c.m("backlinks.brokenShare")} land on a broken page.`,
  linkQuality: (c, _t, fu) => joinLines(c.s`The sites linking to you are clean, with a spam score of ${c.m("backlinks.spamScore")}.`, f(fu, c.s`Links from local news and industry sites take it further.`)),
  linkGrowth: (c) => c.pick("linkGrowth.win", [
    () => c.s`You're winning more links than you lose: linking sites grew ${c.m("backlinks.referringDomainsNet30", { abs: true })} in the last 30 days.`,
    () => c.s`Your linking sites grew ${c.m("backlinks.referringDomainsNet30", { abs: true })} in the last month.`,
  ]),
  aiAnswers: (c, _t, fu) => joinLines(c.s`Your pages are ready to be quoted by AI: ${c.term("AEO", "how ready your pages are to be the answer")} is ${c.m("area.aeo")}.`, f(fu, c.s`More question-style headings take it higher.`)),
  localEntity: (c, _t, fu) => joinLines(c.s`AI can confirm you're a real, local business: ${c.term("GEO", "how sure AI is of your business details")} is ${c.m("area.geo")}.`, f(fu, c.s`Adding opening hours and service areas to your pages takes it higher.`)),
  aiCrawlers: (c) => c.s`All the main AI assistants can read your site.`,
  reviewsRating: (c, _t, fu) => joinLines(c.s`Customers rate you ${c.m("gbp.rating")} on Google${fewReviews(c)}. ${c.p}`, f(fu, c.s`Replying to every review keeps it there.`)),
  reviewsCount: (c) => c.s`You have ${c.m("gbp.reviewCount")} Google reviews, which builds trust fast.`,
  aiOverview: (c) => c.s`Google's AI answers show you for ${c.m("ai.aioAppearance")} of your questions.`,
};

/** ", from 5 reviews" when the count is below "good" (a 5.0 from 5 reviews is not a 5.0 from 500). */
function fewReviews(c: Ctx): Part | string {
  const good = (THRESHOLDS["gbp.reviewCount"].rule as { good: number }).good;
  return ok(c.data, "gbp.reviewCount") && val(c.data, "gbp.reviewCount") < good
    ? { ...c.m("gbp.reviewCount", { noDate: true }), cap: `, from ${c.m("gbp.reviewCount", { noDate: true }).cap} reviews`, say: `, from ${c.m("gbp.reviewCount", { noDate: true }).say} review${val(c.data, "gbp.reviewCount") === 1 ? "" : "s"}` }
    : "";
}

// ── Problems ───────────────────────────────────────────────────────────────────────────────────────────────────────
const PROBLEM: Partial<Record<Topic["id"], (c: Ctx, t: Topic) => Line>> = {
  speed: speedProblem,
  pageOne: (c) => c.pick("pageOne.problem", [
    () => c.s`Only ${c.m("keywords.top10Share")} of your keywords reach Google's first page. ${c.p} A clear page for each main service is how they move up.`,
    () => c.s`Most of your keywords sit beyond page one: just ${c.m("keywords.top10Share")} make it. ${c.p} One focused page per service lifts them.`,
  ]),
  onPage: (c) => c.s`Page quality: the ${c.m("audit.pagesCrawled")} pages we checked have ${c.m("audit.onPageIssues")} issues, about ${c.m("audit.onPageIssuesPerPage")} a page. ${c.p} Most are quick edits to titles, images and page markup.`,
  technical: (c) => {
    const fails = failingChecks(c.data);
    if (!fails.length) return c.s`Only ${c.m("audit.technicalPassed")} technical checks pass. ${c.p} The Technical page lists each one.`;
    const shown = fails.slice(0, 2), rest = fails.length - shown.length;
    return joinLines(c.s`Behind the scenes, ${c.m("audit.technicalPassed")} technical checks pass. ${c.p}`,
      c.s`The biggest gaps: ${checkList(c, shown, 2)}${rest ? `, plus ${spellInt(rest)} smaller ${rest === 1 ? "one" : "ones"}` : ""}.`, serverNote(c, shown));
  },
  accessibility: (c) => c.s`Accessibility: ${c.m("audit.accessibilityTypes")} kinds of issue make the site harder to use with a keyboard or screen reader. ${c.p} Each is a small code fix.`,
  links: (c) => {
    const d = c.data;
    const blocked = ok(d, "backlinks.blockedToChecker") && val(d, "backlinks.blockedToChecker") > 0;
    const good = (THRESHOLDS["backlinks.brokenShare"].rule as { good: number }).good;
    const brokenBad = ok(d, "backlinks.brokenShare") && val(d, "backlinks.brokenShare") > good;
    return joinLines(
      brokenBad ? c.s`Links: ${c.m("backlinks.broken")} links to your site land on pages that no longer work. ${c.p} A redirect for each page wins them back.` : null,
      blocked ? c.s`${brokenBad ? "Another" : "Links:"} ${c.m("backlinks.blockedToChecker")} look broken only because your server turns away link checkers. ${c.p} The pages work for visitors, so one server setting fixes it.` : null,
    );
  },
  linkQuality: (c) => c.s`${c.m("backlinks.toxicShare")} of the sites linking to you look spammy. ${c.p} Most do no harm, but they're worth a review.`,
  linkGrowth: (c) => c.s`You lost more linking sites than you gained in the last 30 days, ${c.m("backlinks.referringDomainsNet30", { abs: true })} fewer. ${c.p} A few new local links each month turns that around.`,
  aiAnswers: (c) => joinLines(
    c.known("AEO") ? c.s`AEO is ${c.m("area.aeo")}.` : c.s`AI answers: ${c.term("AEO", "how ready your pages are to be quoted as an answer")} is ${c.m("area.aeo")}.`,
    ok(c.data, "ai.questionHeadingShare") ? c.s`Only ${c.m("ai.questionHeadingShare")} headings ask a question. ${c.p}` : null,
    c.s`Short question-and-answer sections fix this.`,
  ),
  localEntity: (c) => c.known("GEO") ? c.s`GEO is ${c.m("area.geo")}. ${c.p} A structured address and opening hours on your pages fix most of it.` : c.pick("geo.problem", [
    () => c.s`Local details: ${c.term("GEO", "how sure AI is that you're a real, local business")} is ${c.m("area.geo")}. ${c.p} Adding your address, hours and map location in a structured way fixes most of it.`,
    () => c.s`AI can't yet confirm your business details: ${c.term("GEO", "your local business score")} is ${c.m("area.geo")}. ${c.p} Structured address and opening hours on your pages fix that.`,
  ]),
  aiCrawlers: (c) => c.s`${c.m("ai.botsAllowed")} AI assistants can read your site. ${c.p} If that isn't on purpose, one line in your robots file lets them in.`,
  reviewsRating: (c) => c.s`Your Google rating is ${c.m("gbp.rating")}. ${c.p} Asking happy customers for a review, and replying to every one, lifts it over time.`,
  reviewsCount: (c) => c.s`Only ${c.m("gbp.reviewCount")} Google reviews so far. ${c.p} A simple ask after each visit grows this quickly.`,
  aiOverview: (c) => c.s`Google's AI answers show you for only ${c.m("ai.aioAppearance")} of your questions. ${c.p} Clear answers on your pages raise that.`,
};

// ── Technical checks: always the app's real failing checks, never a fixed sentence ─────────────────────────────────
const STATUS_RANK = { Critical: 0, Warning: 1, OK: 2 } as const;
export function failingChecks(d: ProjectReportData): TechnicalCheck[] {
  return d.technicalChecks.filter((t) => t.status !== "OK").sort((a, b) => STATUS_RANK[a.status] - STATUS_RANK[b.status] || b.affectedPages - a.affectedPages);
}
function pagesPhrase(c: Ctx, t: TechnicalCheck, digits: boolean): string {
  const crawled = c.data.metrics["audit.pagesCrawled"]?.status === "ok" ? Number(c.data.metrics["audit.pagesCrawled"]!.value) : null;
  if (!t.affectedPages) return "";
  if (crawled && t.affectedPages >= crawled) return " on every page we checked";
  return ` on ${digits ? String(t.affectedPages) : spellInt(t.affectedPages)} page${t.affectedPages === 1 ? "" : "s"}`;
}
function checkList(c: Ctx, ts: TechnicalCheck[], max: number): Part {
  const name = (t: TechnicalCheck) => TECH_NAMES[t.id]?.fail ?? t.name.toLowerCase();
  const join = (xs: string[]) => (xs.length === 1 ? xs[0] : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const shown = ts.slice(0, max);
  return { cap: join(shown.map((t) => name(t) + pagesPhrase(c, t, true))), say: join(shown.map((t) => name(t) + pagesPhrase(c, t, false))) };
}
/** Only says "server setting" for checks that really are one (TECH_NAMES.server). */
function serverNote(c: Ctx, ts: TechnicalCheck[]): Line | null {
  const server = ts.filter((t) => TECH_NAMES[t.id]?.server), page = ts.filter((t) => TECH_NAMES[t.id] && !TECH_NAMES[t.id].server);
  if (!server.length && !page.length) return null;
  if (ts.length === 1) return server.length ? c.s`It's a server setting your developer can change.` : c.s`It's a change to your pages, not the server.`;
  if (!page.length) return c.s`Both are server settings your developer can change.`;
  if (!server.length) return c.s`Both are changes to your pages.`;
  return c.s`${TECH_NAMES[server[0].id].label} ${server.length === 1 ? "is a server setting" : "are server settings"}; the other is a page change.`;
}

/** Short phrase for the hook (lower-case start; the hook sentence wraps it). */
export function headline(c: Ctx, t: Topic, asWin: boolean): Line {
  const d = c.data, k = t.primary;
  if (asWin) switch (t.id) {
    case "brandSearch": return c.s`you're number one on Google for your own name`;
    case "pageOne": return c.s`${c.m("keywords.top10")} of your keywords are on Google's first page`;
    case "speed": return isShift(k) ? c.s`your pages stay steady while they load` : isField(k) ? c.s`your site is fast for real visitors on phones` : c.s`your site is fast on phones`;
    case "reviewsRating": return c.s`customers rate you ${c.m("gbp.rating")} on Google${fewReviews(c)}`;
    case "linkQuality": return c.s`the sites linking to you are clean`;
    case "linkGrowth": return c.s`you're winning more links than you lose`;
    case "links": return c.s`almost every link to your site works`;
    case "technical": return c.s`your technical basics are solid`;
    case "onPage": return c.s`your pages are well built`;
    default: return WIN[t.id]!(c, t, false);
  }
  switch (t.id) {
    case "speed": return isShift(k) ? c.s`your pages jump around while they load` : c.s`your site is ${t.grade === "poor" ? "slow" : "a little slow"} on phones${isField(k) ? " for real visitors" : ""}`;
    case "links": return ok(d, "backlinks.broken") && val(d, "backlinks.brokenShare") > 5 ? c.s`${c.m("backlinks.broken")} links to you lead to pages that no longer work` : c.s`${c.m("backlinks.blockedToChecker")} links to you look broken to link checkers`;
    case "localEntity": return c.s`AI can't yet confirm your business details`;
    case "onPage": return c.s`your pages have ${c.m("audit.onPageIssues")} fixable issues`;
    case "technical": return c.s`only ${c.m("audit.technicalPassed")} technical checks pass`;
    case "pageOne": return c.s`only ${c.m("keywords.top10Share")} of your keywords reach page one`;
    case "reviewsRating": return c.s`your Google rating is ${c.m("gbp.rating")}`;
    default: return PROBLEM[t.id]!(c, t);
  }
}

export function winLine(c: Ctx, t: Topic, further = false): Line | null { return WIN[t.id]?.(c, t, further) ?? null; }
export function problemLine(c: Ctx, t: Topic): Line | null { return PROBLEM[t.id]?.(c, t) ?? null; }

/** Area names for the big picture, each explained on first use. */
export const AREA_TERMS: Partial<Record<MetricKey, [string, string]>> = {
  "area.onPage": ["On-Page", "how well each page is built for Google"],
  "area.technical": ["Technical", "the setup behind the scenes"],
  "area.performance": ["Performance", "speed on a phone"],
  "area.aeo": ["AEO", "how ready your pages are to be the answer"],
  "area.aiso": ["AISO", "how easily AI systems can read your site"],
  "area.geo": ["GEO", "how sure AI is that you're a real, local business"],
  "area.aiVisibility": ["AI Visibility", "your three AI scores together"],
};
