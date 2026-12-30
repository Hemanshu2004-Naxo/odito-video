/**
 * Weekly video script per task, written from the task's real evidence (snapshot task.facts, built by the backend from the
 * site audit, Search Console, rankings and Business Profile data). One spoken line per task card: what is wrong, with the
 * real pages and numbers, then what to do. Plus a short on-card action ("chip") with the same numbers.
 *
 * Rules: say only what the facts say (no invented numbers), name at most three pages, keep a line to about two sentences so
 * it fits one card's spotlight. Unknown task types fall back to the task's own title + first sentence of its "why".
 */

export interface PageFact { path: string; length?: number; codes?: string[]; h1Count?: number; broken?: number; serverErrors?: number }
export interface TaskFacts {
  rule?: string | null; sources?: string[]; pages?: PageFact[]; pageCount?: number;
  imageCount?: number; imagePages?: string[];
  path?: string | null; impressions?: number | null; clicks?: number | null; ctrPct?: number | null; position?: number | null; expectedCtrPct?: number | null;
  keyword?: string | null; currentRank?: number | null; weekAgoRank?: number | null;
  daysSinceLastPost?: number | null; livePosts?: number | null;
  reviewCount?: number | null; totalUnreplied?: number | null; lowRated?: number | null; windowDays?: number | null;
}
export interface ScriptTask {
  title: string; type: "auto" | "diy" | "dev"; group: string; why?: string; steps?: string[];
  catalogId?: string | null; facts?: TaskFacts; impact?: string | null; effort?: string | null;
}
export interface TaskScript { line: string; chip?: string; chipLabel?: string }

const NUM = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const say = (n: number) => (n >= 0 && n < NUM.length ? NUM[n] : String(n));
export const Say = (n: number) => { const w = say(n); return w.charAt(0).toUpperCase() + w.slice(1); };
const s = (n: number, one: string, many = `${one}s`) => (n === 1 ? one : many);

/** "/" -> "homepage", "/about-us" -> "about us page", "/blog/my-post" -> "my post page". */
export function pageName(path?: string | null): string {
  if (!path || path === "/") return "homepage";
  const last = decodeURIComponent(path).replace(/\.(html?|php|aspx?)$/i, "").split("/").filter(Boolean).pop() || "";
  const w = last.replace(/[-_]+/g, " ").trim();
  return w ? `${w} page` : "homepage";
}
/** "your homepage, videos and careers pages" (max three, "and 2 more"). */
export function pageList(paths: string[], total = paths.length): string {
  const names = paths.slice(0, 3).map(pageName);
  const bare = names.map((n) => n.replace(/ page$/, ""));
  const allPages = names.every((n) => n.endsWith(" page"));
  const more = total - names.length;
  let out: string;
  if (names.length === 1) out = names[0];
  else if (allPages) out = `${bare.slice(0, -1).join(", ")} and ${bare[bare.length - 1]} pages`;
  else out = `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  out = `your ${out}`;
  return more > 0 ? `${out}, and ${say(more)} more` : out;
}
const range = (xs: number[]) => { const lo = Math.min(...xs), hi = Math.max(...xs); return lo === hi ? `${lo}` : `${lo} to ${hi}`; };
const firstSentence = (t?: string) => (t || "").split(/(?<=[.!?])\s+/).find((x) => x && !/https?:\/\//.test(x)) || "";

const lab = (t: ScriptTask) => (t.type === "auto" ? "AUTO" : "STEP 1");

function who(t: ScriptTask): string {
  if (t.type === "auto") return "Odito can make this change for you once you approve it.";
  if (t.type === "dev") return "Send this one to your developer.";
  return "";
}

export function scriptFor(t: ScriptTask): TaskScript {
  const f = t.facts || {};
  const pages = f.pages || [];
  const paths = pages.map((p) => p.path);
  const count = f.pageCount || pages.length;
  const tail = who(t);
  const join = (...parts: string[]) => parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();

  switch (f.rule || t.catalogId) {
    case "AUTO-TITLE": {
      const lens = pages.map((p) => p.length).filter((n): n is number => typeof n === "number");
      const long = pages.filter((p) => p.codes?.includes("title_too_long")).length;
      const short = pages.filter((p) => p.codes?.some((c) => /short|missing/.test(c))).length;
      const problem = long === pages.length && lens.length
        ? `The titles on ${pageList(paths, count)} are ${range(lens)} characters long, so Google cuts them off.`
        : long ? `${Say(long)} of your page titles ${long === 1 ? "is" : "are"} too long${short ? ` and ${say(short)} ${short === 1 ? "is" : "are"} too short or missing` : ""}, on ${pageList(paths, count)}.`
        : `The page titles on ${pageList(paths, count)} are too short or missing.`;
      return { line: join(problem, "Rewrite each one in 30 to 60 characters, saying what the page offers.", tail), chip: `Rewrite ${count} ${s(count, "title")} in 30–60 characters`, chipLabel: lab(t) };
    }
    case "AUTO-META": {
      const lens = pages.map((p) => p.length).filter((n): n is number => typeof n === "number");
      const long = pages.some((p) => p.codes?.some((c) => /long/.test(c)));
      const problem = long && lens.length
        ? `The description under ${pageList(paths, count)} in Google is ${range(lens)} characters, so it gets cut off.`
        : `${pageList(paths, count).replace(/^your/, "Your")} ${count === 1 ? "has" : "have"} a missing or too-short description in Google.`;
      return { line: join(problem, long ? "Trim it to under 160 characters." : "Write 70 to 160 characters that make people want to click.", tail), chip: long ? "Trim to under 160 characters" : "Write a 70–160 character description", chipLabel: lab(t) };
    }
    case "AUTO-ALT":
    case "DIY-ALT-TEXT": {
      const n = f.imageCount || 0;
      const where = (f.imagePages || []).length ? pageList(f.imagePages || [], f.pageCount || (f.imagePages || []).length) : "your site";
      return { line: join(`${Say(n)} ${s(n, "image")} on ${where} ${n === 1 ? "has" : "have"} no alt text, so Google and screen readers can't tell what ${n === 1 ? "it shows" : "they show"}.`, "Add a short description to each one in your Media Library.", tail), chip: `Describe ${n} ${s(n, "image")} in your Media Library`, chipLabel: lab(t) };
    }
    case "DIY-AUTHOR-PROFILE": {
      const noBio = pages.filter((p) => p.codes?.includes("author_name_bio")).length;
      const noPhoto = pages.filter((p) => p.codes?.includes("author_photo")).length;
      const what = noBio && noPhoto ? "who wrote them: no author name, bio or photo" : noBio ? "who wrote them: no author name or bio" : "an author photo";
      return { line: join(`${count === 1 ? "Your" : `${Say(count)} of your pages, including`} ${pageList(paths, count).replace(/^your /, "").replace(/, and \w+ more$/, "")}, ${count === 1 ? "doesn't" : "don't"} show ${what}.`, "Add the author's real name, a short bio and a photo, so readers and Google can trust your content."), chip: "Add a real author name, bio and photo", chipLabel: lab(t) };
    }
    case "DIY-HEADINGS": {
      const multi = pages.filter((p) => p.codes?.includes("multiple_h1_tags"));
      const missing = pages.filter((p) => p.codes?.includes("h1_missing"));
      const skipped = pages.filter((p) => p.codes?.includes("heading_hierarchy_skipped")).length;
      const bits = [
        ...multi.slice(0, 1).map((p) => `your ${pageName(p.path)} has ${p.h1Count ? say(p.h1Count) : "several"} main headings instead of one`),
        ...missing.slice(0, 1).map((p) => `your ${pageName(p.path)} has none`),
        ...(skipped ? [`${say(skipped)} ${s(skipped, "page")} skip a heading level`] : []),
      ];
      const problem = bits.length ? `${bits.join(", ").replace(/, ([^,]*)$/, ", and $1")}.` : `The headings on ${pageList(paths, count)} are out of order.`;
      return { line: join(problem.charAt(0).toUpperCase() + problem.slice(1), "Keep one main heading per page, and use the levels in order."), chip: "One H1 per page, levels in order", chipLabel: lab(t) };
    }
    case "DIY-SCHEMA": {
      const codes = new Set(pages.flatMap((p) => p.codes || []));
      const what = codes.has("organization_schema") ? "business details in their code, so Google can't confirm your name, logo and address"
        : codes.has("breadcrumblist_schema") ? "breadcrumb details, so Google can't show where the page sits on your site"
        : codes.has("logo_url_returns_200") ? "a working logo link in their business details" : "structured data Google can read";
      return { line: join(`${pageList(paths, count).replace(/^your/, "Your")} ${count === 1 ? "is" : "are"} missing ${what}.`, "Fill in your business details in your SEO plugin, using your real name, address and logo."), chip: "Add business details in your SEO plugin", chipLabel: lab(t) };
    }
    case "AUTO-CTR": {
      const where = `your ${pageName(f.path)}`;
      const line = f.impressions && f.ctrPct !== null && f.ctrPct !== undefined && f.position
        ? `${where.charAt(0).toUpperCase() + where.slice(1)} showed up ${f.impressions.toLocaleString("en-US")} times in Google, around position ${Math.round(f.position)}, but only ${f.ctrPct}% of people clicked.`
        : `${where.charAt(0).toUpperCase() + where.slice(1)} shows up in Google often, but few people click it.`;
      return { line: join(line, "A clearer title and description can bring more visits without a new ranking.", tail), chip: "Rewrite the title and description", chipLabel: lab(t) };
    }
    case "DEV-BROKEN-LINKS": {
      const broken = pages.reduce((a, p) => a + (p.broken || 0), 0);
      const server = pages.reduce((a, p) => a + (p.serverErrors || 0), 0);
      return { line: join(`${broken ? `${Say(broken)} broken ${s(broken, "link")}` : "Broken links"} on ${pageList(paths, count)} send visitors to dead ends${server ? `, and ${say(server)} ${server === 1 ? "is a server error" : "are server errors"}` : ""}.`, "Send the list to your developer to fix or remove each link."), chip: `Fix or remove ${broken || "the"} broken ${s(broken, "link")}`, chipLabel: "DEV" };
    }
    case "DIY-GBP-POST": {
      const d = f.daysSinceLastPost;
      const line = d === null || d === undefined ? "You haven't posted on your Google Business Profile yet." : `Your last Google Business Profile post was ${d} ${s(d, "day")} ago.`;
      return { line: join(line, "Share a short update this week — a service, an offer or a recent job — to stay fresh on Google Maps."), chip: "Post a short update on Google", chipLabel: lab(t) };
    }
    case "DIY-RANK-DROP": {
      const kw = f.keyword ? `"${f.keyword}"` : "One of your keywords";
      const line = f.currentRank && f.weekAgoRank
        ? `${kw} dropped from position ${f.weekAgoRank} to ${f.currentRank} in Google this week.`
        : `${kw} dropped in Google this week.`;
      return { line: join(line, `Check that your ${pageName(f.path)} still answers that search well and is up to date.`), chip: `Refresh your ${pageName(f.path)}`, chipLabel: lab(t) };
    }
    case "DIY-REVIEW-REPLY": {
      const n = f.reviewCount || 0;
      const low = f.lowRated || 0;
      return { line: join(`${Say(n)} Google ${s(n, "review")} ${n === 1 ? "is" : "are"} waiting for a reply${low ? `, including ${say(low)} low-rated ${s(low, "one")}` : ""}.`, "Reply to each one — it shows future customers you care."), chip: `Reply to ${n} ${s(n, "review")}`, chipLabel: lab(t) };
    }
    default: {
      const why = firstSentence(t.why);
      return { line: join(`${t.title.replace(/[.!?]+$/, "")}.`, why, tail), chip: t.steps?.[0]?.slice(0, 60), chipLabel: lab(t) };
    }
  }
}

/** Where this week's tasks came from, in words ("your latest site audit and Search Console"). */
export function sourcesPhrase(tasks: ScriptTask[]): string {
  const names: Record<string, string> = { site_audit: "your latest site audit", seo_page_issues: "your latest site audit", search_console: "Search Console", search_console_data: "Search Console", rankings: "your keyword rankings", rank_tracking: "your keyword rankings", rank_tracker: "your keyword rankings", seo_rankings_current: "your keyword rankings", business_profile: "your Google Business Profile", business_profile_posts: "your Google Business Profile", business_profile_reviews: "your Google Business Profile", gbp: "your Google Business Profile" };
  const all = [...new Set(tasks.flatMap((t) => t.facts?.sources || []).map((x) => names[x]).filter(Boolean))];
  if (!all.length) return "your site's latest data";
  return all.length === 1 ? all[0] : `${all.slice(0, -1).join(", ")} and ${all[all.length - 1]}`;
}
