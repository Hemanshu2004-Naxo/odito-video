/**
 * Homepage Audit video v2: graded areas -> story beats with their script lines.
 * Story order (HOMEPAGE_VIDEO_V2_SCRIPT.md 3.5): hook, score, wins, problems, keywords, local, quick fixes, not measured, CTA.
 * Wording variants are picked by a hash of the audit id: the same audit always gives the same video, different audits differ.
 */
import { type Area, type AreaId, type Level, domainOf, gradeAreas, overallScore } from "./levels";

export type Tone = "good" | "okay" | "bad" | "neutral";
export interface Card { area: AreaId; label: string; line: string; fix?: string; tone: Tone; stat?: number; /** chip word before the fix (default FIX) */ fixLabel?: string; /** small pill top-right of the card */ badge?: string }
export interface Bar { label: string; score: number | null; level: Level | null; /** shown instead of the number (e.g. a count) */ text?: string }
/**
 * Optional wording for a scene, so other videos (the weekly tasks video) can reuse these scenes. Unset = the homepage wording.
 * kicker: the pill heading. scanning/scanned: hook window status. unit: under the ring number. button: end-card button.
 * done: quick-fix rows that get ticked (default all). tags: right-hand tag per quick-fix row. tiles: CTA counters.
 */
export interface BeatUi { kicker?: string; scanning?: string; scanned?: string; unit?: string; button?: string; done?: boolean[]; tags?: (string | null)[]; tiles?: { n: number; label: string; tone: "good" | "bad" | "warn" | "blue" }[] }

export type Beat = (
  | { kind: "hook"; lines: string[]; domain: string; headline: string; tone: Tone }
  | { kind: "score"; lines: string[]; score: number; word: string; tone: Tone; bars: Bar[] }
  | { kind: "wins"; lines: string[]; cards: Card[] }
  | { kind: "problems"; lines: string[]; cards: Card[] }
  | { kind: "keywords"; state: "data" | "none" | "nodata"; lines: string[]; count: number; top3: number; visits: number | null; rows: { keyword: string; position: number | null; visits: number | null }[]; location: string | null; tone: Tone }
  | { kind: "local"; lines: string[]; name: string | null; category: string | null; rating: number | null; reviews: number; tone: Tone }
  | { kind: "quickfix"; lines: string[]; items: string[] }
  | { kind: "notMeasured"; lines: string[]; items: string[] }
  | { kind: "cta"; lines: string[]; morePages: number | null; moreIssues: number | null }
) & { ui?: BeatUi };

export interface Story { domain: string; score: number; beats: Beat[]; areas: Area[] }

// ── seeded variant picking ─────────────────────────────────────────────────────────────────────────────────────────
function hash(s: string): number { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const pick = (seed: string, key: string, variants: string[]) => variants[hash(`${seed}:${key}`) % variants.length];

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const fmt = (n: number) => (n >= 10000 ? `${(n / 1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "")}K` : Math.round(n).toLocaleString("en-US"));
const fact = <T,>(a: Area, k: string) => a.facts[k] as T;
/** Lowercase the first letter after a colon, except proper nouns. */
const lowerFirst = (s: string) => (/^(Google|AI|ChatGPT|Odito|HTTPS)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));
const listJoin = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

// ── area -> win / problem card ─────────────────────────────────────────────────────────────────────────────────────
function winCard(a: Area, seed: string): Card | null {
  const v = (k: string, xs: string[]) => pick(seed, `win:${a.id}:${k}`, xs);
  switch (a.id) {
    case "speed": return { area: a.id, tone: "good", label: "Fast on phones", line: v("s", [`Fast on phones too — a speed score of ${a.score}.`, "Your homepage loads quickly, even on mobile."]) };
    case "accessibility": return { area: a.id, tone: "good", label: "Fully accessible", line: v("a", ["Every accessibility check passed — your site works for everyone.", "Fully accessible: all checks passed."]) };
    case "technical": return { area: a.id, tone: "good", label: "Technically spotless", line: v("t", [`Your technical setup is spotless${a.score === 100 ? " — a perfect 100" : ""}.`, "Technically, everything checks out."]) };
    case "ai": return { area: a.id, tone: "good", label: "Easy for AI to read", line: v("ai", ["AI tools like ChatGPT can clearly understand your homepage.", "Your homepage is easy for AI search to read and quote."]) };
    case "onPage": return { area: a.id, tone: "good", label: "Strong page basics", line: "Your title, description and headings are all set up well." };
    case "security": return { area: a.id, tone: "good", label: "Safety settings in place", line: "All the important browser safety settings are in place." };
    case "indexing": return { area: a.id, tone: "good", label: "Visible to Google", line: "Google is allowed to show your homepage." };
    case "https": return { area: a.id, tone: "good", label: "Secure with HTTPS", line: "Your site is secure, with HTTPS set up properly." };
    case "nap": return { area: a.id, tone: "good", label: "Address & phone shown", line: "Your address and phone are right there on the homepage." };
    case "social": return { area: a.id, tone: "good", label: "Social profiles linked", line: "Your social profiles are linked from your homepage." };
    default: return null;
  }
}
function winCardWithStat(a: Area, seed: string): Card | null {
  const c = winCard(a, seed);
  return c && a.score !== null ? { ...c, stat: a.score } : c;
}

function problemCard(a: Area, seed: string): Card | null {
  const tone: Tone = a.level === "poor" ? "bad" : "okay";
  const v = (k: string, xs: string[]) => pick(seed, `prob:${a.id}:${k}`, xs);
  switch (a.id) {
    case "indexing":
      return { area: a.id, tone: "bad", label: "Hidden from Google", line: "Your homepage is telling Google not to show it in search results.", fix: "Remove the 'noindex' setting" };
    case "https":
      return fact<boolean>(a, "noHttps")
        ? { area: a.id, tone: "bad", label: "Not secure", line: "Your site isn't secure — browsers warn visitors before they even see it.", fix: "Turn on SSL — most hosts do it free" }
        : { area: a.id, tone: "bad", label: "No secure redirect", line: "People who type your address without https land on an insecure version.", fix: "Redirect http to https" };
    case "keywords":
      return { area: a.id, tone: "bad", label: "Not on Google's page one", line: v("k", ["Right now, your site isn't on Google's first page for any search.", "Google doesn't show you on page one for anything yet."]), fix: "Target the searches your customers use" };
    case "gbp":
      return fact<string>(a, "kind") === "notFound"
        ? { area: a.id, tone: "bad", label: "No Google Business profile", line: "We couldn't find a Google Business profile for you — that's how most people find local businesses on Maps.", fix: "Claim your free profile" }
        : { area: a.id, tone, label: "Low Google rating", line: `Your Google rating is ${fact<number>(a, "rating")} from ${fact<number>(a, "reviews")} reviews — below what most customers trust.`, fix: "Reply to reviews, ask for new ones" };
    case "nap": {
      const phone = fact<boolean>(a, "phone"), address = fact<boolean>(a, "address");
      if (!phone && !address) return { area: a.id, tone: "bad", label: "No address or phone", line: "Your homepage doesn't show your address or phone, so Google can't link your site to your business.", fix: "Add them to your header or footer" };
      return { area: a.id, tone: "okay", label: phone ? "Address missing" : "Phone missing", line: `Your homepage shows your ${phone ? "phone" : "address"} but not your ${phone ? "address" : "phone number"}.`, fix: `Add your ${phone ? "address" : "phone"} to the footer` };
    }
    case "speed": {
      const lcp = fact<number | null>(a, "lcp");
      if (a.level === "poor") return { area: a.id, tone: "bad", label: "Slow on phones", line: lcp ? `On a phone, your main content takes ${lcp.toFixed(1)} seconds to appear — many visitors leave before that.` : `Your homepage is slow on phones: a speed score of ${a.score} out of 100.`, fix: "Compress images, cut heavy scripts" };
      return { area: a.id, tone: "okay", label: "Could be faster", line: `Speed is okay — ${a.score} on phones — with room to be faster.`, fix: "Compress your largest images" };
    }
    case "ai": {
      const parts: string[] = [];
      if (fact<boolean>(a, "llmsMissing")) parts.push("there's no llms.txt guide");
      if (fact<boolean>(a, "noIdentity")) parts.push("nothing in your code says who you are");
      if (fact<boolean>(a, "tooShort")) parts.push("there's too little text for them to understand your business");
      if (a.level === "poor") return { area: a.id, tone: "bad", label: "Hard for AI to read", line: parts.length ? `AI tools like ChatGPT can barely see you: ${listJoin(parts.slice(0, 2))}.` : "AI tools like ChatGPT can barely understand your homepage.", fix: "Add llms.txt + business details in code" };
      return parts.length ? { area: a.id, tone: "okay", label: "AI can't see everything", line: `AI search can read your page, but ${parts[0]}.`, fix: "Add an llms.txt file" } : null;
    }
    case "onPage": {
      const f = a.facts as Record<string, number & boolean>;
      if (f.noTitle) return { area: a.id, tone: "bad", label: "No page title", line: "Your homepage has no title to show in Google results.", fix: "Write a clear 50–60 character title" };
      if (f.noMeta) return { area: a.id, tone: "bad", label: "No description", line: "There's no description under your link in Google.", fix: "Write a 150-character description" };
      if (f.noH1) return { area: a.id, tone: "bad", label: "No main heading", line: "Your page has no main heading, so Google has to guess what it's about.", fix: "Add one clear H1 heading" };
      if (f.thin && a.level === "poor") return { area: a.id, tone: "bad", label: "Very little text", line: `There's very little text on your homepage — just ${f.words} words.`, fix: "Explain what you do and for whom" };
      const bits: string[] = [];
      if (f.titleLong || f.titleShort) bits.push(`your title is ${f.titleLen} characters — a little ${f.titleLong ? "long" : "short"}`);
      if (f.noAlt > 0) bits.push(`${f.noAlt} ${plural(f.noAlt, "image has", "images have")} no description`);
      if (f.manyH1) bits.push("there's more than one main heading");
      if (!bits.length) return null;
      return { area: a.id, tone, label: "Small page fixes", line: `A few small fixes: ${listJoin(bits)}.`, fix: f.noAlt > 0 ? "Describe every image" : "Tidy up your title" };
    }
    case "technical": {
      if (fact<boolean>(a, "noSitemap")) return { area: a.id, tone, label: "No sitemap", line: "Google has no map of your site — your sitemap is missing.", fix: "Add a sitemap.xml" };
      if (fact<boolean>(a, "noRobots")) return { area: a.id, tone, label: "No robots file", line: "Your robots file is missing, so search engines get no guidance.", fix: "Add a robots.txt" };
      return a.level === "poor" ? { area: a.id, tone, label: "Technical gaps", line: "A few technical settings are stopping Google from reading your site properly.", fix: "Fix canonical and crawl settings" } : null;
    }
    case "security": {
      const n = fact<number>(a, "missing");
      return { area: a.id, tone, label: `${n} safety ${plural(n, "setting", "settings")} missing`, line: n >= 4 ? `${n} safety settings are missing on your server — one change fixes all of them.` : `${n} small safety ${plural(n, "setting is", "settings are")} missing — a quick server change.`, fix: "One server config change" };
    }
    case "accessibility": {
      const failedIds = fact<string[]>(a, "failed");
      const named: Record<string, string> = { missing_form_labels: "forms without labels", clickable_divs: "buttons screen readers can't use", focus_issues: "parts you can't reach with a keyboard", autoplay_media: "media that plays by itself", axe_violations: "elements screen readers can't read" };
      const what = failedIds.map((r) => named[r]).filter(Boolean);
      if (a.level === "poor") return { area: a.id, tone: "bad", label: "Accessibility gaps", line: what.length ? `Some visitors can't use your site properly: ${listJoin(what.slice(0, 2))}.` : "Some visitors can't use your site properly.", fix: "Label forms and buttons" };
      return what.length ? { area: a.id, tone: "okay", label: "Accessibility fixes", line: `Accessibility is mostly good, with ${failedIds.length} ${plural(failedIds.length, "issue", "issues")} to fix.`, fix: "Label forms and buttons" } : null;
    }
    case "analytics": return { area: a.id, tone: "bad", label: "No analytics", line: "There's no analytics on your site, so you can't see who visits.", fix: "Add Google Analytics — it's free" };
    case "social": return { area: a.id, tone: "okay", label: "No social links", line: "Your homepage doesn't link to any social profiles.", fix: "Link your social profiles" };
    default: return null;
  }
}

/** Quick-fix checklist label for an area with a problem (null = not a quick fix). */
function quickFix(a: Area): string | null {
  switch (a.id) {
    case "security": return `Add ${fact<number>(a, "missing")} server safety ${plural(fact<number>(a, "missing"), "setting", "settings")}`;
    case "nap": return "Show your address and phone";
    case "analytics": return "Install Google Analytics";
    case "social": return a.level === "poor" ? "Link your social profiles" : null;
    case "ai": return fact<boolean>(a, "llmsMissing") ? "Add an llms.txt file" : null;
    case "onPage": {
      const f = a.facts as Record<string, number & boolean>;
      if (f.noTitle || f.titleLong || f.titleShort) return f.noTitle ? "Write a page title" : `Trim your title to 50–60 characters`;
      if (f.noMeta) return "Write a meta description";
      if (f.noAlt > 0) return `Describe ${f.noAlt} ${plural(f.noAlt, "image", "images")}`;
      return null;
    }
    case "technical": return fact<boolean>(a, "noSitemap") ? "Add a sitemap" : null;
    default: return null;
  }
}

// Priorities (HOMEPAGE_VIDEO_V2_SCRIPT.md 3.4)
const WIN_ORDER: AreaId[] = ["speed", "accessibility", "technical", "ai", "onPage", "security"];
const FILLER_WINS: AreaId[] = ["indexing", "https", "nap", "social"];
const MAJOR: AreaId[] = ["indexing", "https", "keywords", "gbp", "nap", "speed", "ai", "onPage", "accessibility", "technical"];
const MINOR: AreaId[] = ["analytics", "security", "social"];
const NODATA_LABEL: Partial<Record<AreaId, string>> = { keywords: "Google rankings", speed: "Page speed", accessibility: "Accessibility" };

const HOOK_WEAK: Partial<Record<AreaId, string>> = {
  ai: "AI search can barely see you",
  speed: "your homepage is slow on phones",
  onPage: "Google gets a weak picture of your page",
  accessibility: "some visitors can't use your site",
  keywords: "Google doesn't show you on page one yet",
  nap: "Google can't tell where your business is",
  technical: "Google struggles to read your site",
};

export function buildStory(snap: unknown, auditId: string): Story {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = snap as any;
  const seed = auditId || "x";
  const areas = gradeAreas(s);
  const by = Object.fromEntries(areas.map((a) => [a.id, a])) as Record<AreaId, Area>;
  const domain = domainOf(s);
  const score = overallScore(s);
  const beats: Beat[] = [];

  const kw = by.keywords, gbp = by.gbp;
  // The Google keywords screen is always shown: rankings found, none on page one, or not measured yet.
  const keywordScene = true;
  const localScene = gbp.level !== "nodata" && gbp.facts.kind !== "notFound";
  const inScene = new Set<AreaId>([...(keywordScene ? ["keywords" as AreaId] : []), ...(localScene ? ["gbp" as AreaId] : [])]);
  const nodata = areas.filter((a) => a.level === "nodata" && NODATA_LABEL[a.id] && !inScene.has(a.id));
  const kwMissing = kw.level === "nodata";

  // ── problems first (the hook depends on them) ──
  const cand = (ids: AreaId[], lv: Level) => ids.map((id) => by[id]).filter((a) => a && a.level === lv && !inScene.has(a.id));
  const problemAreas = [...cand(MAJOR, "poor"), ...cand(MAJOR, "okay"), ...cand(MINOR, "poor")];
  const problems: Card[] = [];
  for (const a of problemAreas) { if (problems.length >= 3) break; const c = problemCard(a, seed); if (c) problems.push(c); }
  problems.sort((x, y) => (x.tone === "bad" ? 0 : 1) - (y.tone === "bad" ? 0 : 1) || [...MAJOR, ...MINOR].indexOf(x.area) - [...MAJOR, ...MINOR].indexOf(y.area));

  // ── wins ──
  const wins: Card[] = [];
  for (const id of [...WIN_ORDER, ...FILLER_WINS]) {
    if (wins.length >= 2) break;
    if (FILLER_WINS.includes(id) && wins.length >= 1) break; // filler only when nothing better exists
    const a = by[id];
    if (a?.level === "good") { const c = winCardWithStat(a, seed); if (c) wins.push(c); }
  }

  // ── hook ──
  let headline: string, tone: Tone = "neutral";
  if (by.indexing.level === "poor") { headline = "Stop — your homepage is telling Google not to show it."; tone = "bad"; }
  else if (by.https.level === "poor" && by.https.facts.noHttps) { headline = "Your site isn't secure — browsers warn visitors first."; tone = "bad"; }
  else if (nodata.length + (kwMissing ? 1 : 0) >= 3) { headline = "Some checks couldn't finish — so this is a partial look."; tone = "neutral"; }
  else if (kw.level === "good") { headline = `Already on Google's first page for ${fact<number>(kw, "count")} searches.`; tone = "good"; }
  else if (gbp.facts.kind === "notFound") { headline = "Customers can't find you on Google Maps yet."; tone = "bad"; }
  else {
    const scored = (["onPage", "technical", "ai", "speed", "accessibility"] as AreaId[]).map((id) => by[id]).filter((a) => a.score !== null && a.level !== "nodata");
    const weakest = [...scored].sort((x, y) => (x.score as number) - (y.score as number))[0];
    const strongest = [...scored].sort((x, y) => (y.score as number) - (x.score as number))[0];
    const weakPhrase = weakest && weakest.level !== "good" ? HOOK_WEAK[weakest.id] : null;
    if (weakPhrase && strongest?.level === "good") { headline = `Strong foundations — but ${weakPhrase}.`; tone = "okay"; }
    else if (weakPhrase && weakest.level === "poor") { headline = `Here's why ${weakPhrase}.`; tone = "bad"; }
    else if (weakest && weakest.level !== "good") { headline = "A solid homepage — with a few things holding it back."; tone = "okay"; }
    else { headline = "Your homepage is in great shape. Here's the proof."; tone = "good"; }
  }
  beats.push({ kind: "hook", domain, headline, tone, lines: [pick(seed, "hook", [`We checked ${domain}.`, `Here's your homepage report for ${domain}.`]), headline] });

  // ── score ──
  const word = score >= 85 ? "Excellent" : score >= 70 ? "Good" : score >= 50 ? "Needs work" : "Poor";
  const sTone: Tone = score >= 70 ? "good" : score >= 50 ? "okay" : "bad";
  const scoreLine = score >= 85 ? pick(seed, "score", [`${domain} scored ${score} out of 100 — that's excellent.`, `A score of ${score}. Your homepage is in great shape.`])
    : score >= 70 ? pick(seed, "score", [`${domain} scored ${score}. A good result, with a few things holding it back.`, `${score} out of 100 — good, and close to great.`])
      : score >= 50 ? pick(seed, "score", [`${domain} scored ${score}. Solid foundations, but some important gaps.`, `${score} out of 100. The basics are there — the details are costing you.`])
        : pick(seed, "score", [`${domain} scored ${score}. There's a lot of room to grow — and most fixes are simple.`, `${score} out of 100. Let's look at what's holding it back.`]);
  const bar = (id: AreaId, label: string): Bar => ({ label, score: by[id].level === "nodata" ? null : by[id].score, level: by[id].level });
  beats.push({ kind: "score", score, word, tone: sTone, lines: [scoreLine], bars: [bar("onPage", "On-page SEO"), bar("technical", "Technical"), bar("ai", "AI visibility"), bar("speed", "Speed"), bar("accessibility", "Accessibility")] });

  // ── wins ──
  if (wins.length) beats.push({ kind: "wins", cards: wins, lines: wins.map((w, i) => (i === 0 ? `Good news first: ${lowerFirst(w.line)}` : w.line)) });

  // ── keywords scene ──
  if (kw.level === "nodata") {
    beats.push({ kind: "keywords", state: "nodata", count: 0, top3: 0, visits: null, rows: [], location: null, tone: "neutral",
      lines: [pick(seed, "kwNo", ["We couldn't check your Google rankings this time — run the audit again in a few minutes to see them.", "Your Google rankings didn't load this time. Run the audit again to see which searches find you."])] });
  } else if (kw.level === "poor") {
    beats.push({ kind: "keywords", state: "none", count: 0, top3: 0, visits: null, rows: [], location: fact(kw, "location"), tone: "bad",
      lines: [pick(seed, "kw0", ["Right now, your site isn't on Google's first page for any search.", "Google doesn't show you on page one for anything yet."]), "Pages built around the searches your customers use can change that."] });
  } else {
    const count = fact<number>(kw, "count"), top3 = fact<number>(kw, "top3"), visits = fact<number | null>(kw, "visits");
    const best = fact<{ keyword: string; position: number | null } | null>(kw, "best");
    const line = kw.level === "good"
      ? pick(seed, "kw", [`You're on Google's first page for ${count} searches${top3 ? ` — ${top3} of them in the top three` : ""}${visits ? `, bringing about ${fmt(visits)} visits a month` : ""}.`, `Already on page one for ${count} searches${best ? `, led by '${best.keyword}'` : ""}.`])
      : pick(seed, "kw", [`You're on Google's first page for ${count} ${plural(count, "search", "searches")}${best?.position ? `, best for '${best.keyword}' at number ${best.position}` : ""}.`, `${count} ${plural(count, "search already finds", "searches already find")} you on page one${top3 ? "" : " — none in the top three yet"}.`]);
    beats.push({ kind: "keywords", state: "data", lines: [line], count, top3, visits, rows: fact(kw, "rows"), location: fact(kw, "location"), tone: kw.level === "good" ? "good" : "okay" });
  }

  // ── local scene ──
  if (localScene) {
    const rating = fact<number | null>(gbp, "rating"), reviews = fact<number>(gbp, "reviews"), kind = fact<string>(gbp, "kind");
    const r = rating !== null ? (Number.isInteger(rating) ? String(rating) : rating.toFixed(1)) : null;
    const line = kind === "good" ? pick(seed, "gbp", [`${r} stars on Google from ${reviews} reviews — customers clearly trust you.`, `A strong ${r}-star Google profile with ${reviews} reviews.`])
      : kind === "fewReviews" ? pick(seed, "gbp", [`${r} stars on Google — from just ${reviews} ${plural(reviews, "review", "reviews")}. A few more would make it far more convincing.`, `${r} stars on Google, but only ${reviews} ${plural(reviews, "review", "reviews")} — ask happy customers for more.`])
        : kind === "lowRating" ? `Your Google rating is ${r} from ${reviews} reviews — below what most customers trust.`
          : pick(seed, "gbp", [`${r} stars on Google from ${reviews} reviews — good, but more reviews would help.`, `Your Google profile is there: ${r} stars from ${reviews} reviews.`]);
    beats.push({ kind: "local", lines: [line], name: fact(gbp, "name"), category: fact(gbp, "category"), rating, reviews, tone: kind === "good" ? "good" : kind === "lowRating" ? "bad" : "okay" });
  }

  // ── problems ──
  if (problems.length) beats.push({ kind: "problems", cards: problems, lines: problems.map((p) => p.line) });

  // ── quick fixes (every problem area that is quick to fix, aired or not) ──
  const qf = areas.filter((a) => a.level === "poor" || a.level === "okay").map(quickFix).filter((x): x is string => Boolean(x));
  if (qf.length >= 2) beats.push({ kind: "quickfix", items: qf.slice(0, 4), lines: [pick(seed, "qf", [`The good news: ${qf.length} of these are quick fixes — most take under an hour.`, `${qf.length} quick wins you could fix this week.`])] });

  // ── not measured ──
  const nd = nodata.map((a) => NODATA_LABEL[a.id] as string);
  const ndLines: string[] = [];
  const spoken = nd.map(lowerFirst);
  if (nd.length === 1) ndLines.push(`We couldn't measure your ${spoken[0]} this time — run the audit again in a few minutes to see it.`);
  else if (nd.length > 1) ndLines.push(`A few checks didn't finish this time: ${listJoin(spoken)}. Run the audit again to fill them in.`);
  if (gbp.level === "nodata") ndLines.push("We didn't check a Google Business profile — add your business name in the audit to include it.");
  if (ndLines.length) beats.push({ kind: "notMeasured", items: [...nd, ...(gbp.level === "nodata" ? ["Google Business profile"] : [])], lines: ndLines });

  // ── CTA ──
  const totalPages = Number(s?.total_pages), hidden = Number(s?.hidden_issues);
  const morePages = Number.isFinite(totalPages) && totalPages > 1 ? totalPages - 1 : null;
  const moreIssues = Number.isFinite(hidden) && hidden > 0 ? hidden : null;
  const ctaLine = morePages && moreIssues ? `This was just your homepage. Odito found ${moreIssues} more issues across your other ${morePages} pages.` : "This was just your homepage. Odito can check every page of your site.";
  beats.push({ kind: "cta", morePages, moreIssues, lines: [ctaLine, "Get your full audit at odito.com."] });

  return { domain, score, beats, areas };
}
