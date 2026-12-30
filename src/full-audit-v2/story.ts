/**
 * Full audit video v2: the full-audit slide data -> story beats for the homepage-v2 scenes, so it looks and sounds like the
 * homepage and weekly videos. Input: the slides built by processors/fullAuditProcessor.js (type + data).
 * A figure that was not measured is said to be missing, never shown as 0.
 */
import type { AreaId, Level } from "../homepage-v2/engine/levels";
import type { Bar, Beat, Card, Tone } from "../homepage-v2/engine/story";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export interface Slide { type: string; data: Any }
export interface FullAuditStory { domain: string; beats: Beat[] }

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const area = (s: string) => s as unknown as AreaId; // unique card key, not a homepage area
const levelOf = (s: number): Level => (s >= 75 ? "good" : s >= 50 ? "okay" : "poor");
const toneOf = (s: number): Tone => (s >= 75 ? "good" : s >= 50 ? "okay" : "bad");
const wordOf = (s: number) => (s >= 75 ? "Strong" : s >= 50 ? "Needs work" : "Weak");
/** "Missing focus indicators: 8 of 19 ..." -> "Missing focus indicators" */
const shortName = (s: string) => {
  const t = String(s ?? "").split(/:\s/)[0].replace(/\s+detected$/i, "").replace(/\s+/g, " ").trim();
  return t.length > 70 ? `${t.slice(0, 67).trim()}…` : t;
};

function issueCard(i: Any, k: number, group: string, tone: Tone): Card {
  const label = shortName(i.issue), pages = num(i.pages), count = num(i.count);
  const where = plural(pages, "page");
  return {
    area: area(`${group}${k}`), tone, label,
    line: count > pages ? `${label}: ${count} found, across ${where}.` : `${label}, on ${where}.`,
    ...(pages ? { fixLabel: "FOUND ON", fix: where } : {}),
  };
}

export function buildFullAuditStory(slides: Slide[]): FullAuditStory {
  const of = (type: string): Any => slides.find((s) => s.type === type)?.data ?? {};
  const cover = of("cover"), scores = cover.scores ?? {}, dist = cover.issueDistribution ?? {};
  let domain = String(cover.projectName ?? "your site");
  try { domain = new URL(cover.url).hostname.replace(/^www\./, ""); } catch { /* keep the project name */ }
  const perf = of("performanceSummary");
  const speedMeasured = num(perf.pageSpeed) > 0 || num(perf.mobileScore) > 0 || num(perf.desktopScore) > 0;
  const overall = num(scores.overall), total = num(dist.total), high = num(dist.high);
  const beats: Beat[] = [];
  const bar = (label: string, s: unknown): Bar => ({ label, score: num(s), level: levelOf(num(s)) });

  const headline = high ? `${plural(high, "high-priority issue")} to fix.` : total ? `${plural(total, "issue")} to tidy up.` : "No open issues. Great work.";
  beats.push({
    kind: "hook", domain, headline, tone: high ? "bad" : total ? "okay" : "good",
    lines: [`Here's your full website audit for ${domain}.`, `We found ${plural(total, "issue")}, and ${high} of them ${high === 1 ? "is" : "are"} high priority.`],
    ui: { scanning: "Auditing your website…", scanned: "Audit complete" },
  });

  beats.push({
    kind: "score", score: overall, word: wordOf(overall), tone: toneOf(overall),
    bars: [bar("SEO", scores.seo), bar("Technical health", scores.technicalHealth), bar("AI visibility", scores.aiVisibility),
      speedMeasured ? bar("Page speed", scores.performance) : { label: "Page speed", score: null, level: null }],
    lines: [`Your overall score is ${overall} out of 100.`, ...(speedMeasured ? [] : ["Page speed wasn't measured this time, and that pulls the score down."])],
    ui: { kicker: "Your overall score" },
  });

  const hub = of("aiVisibilityOverview").aiHubSnapshot;
  const checks: Any[] = of("technicalHighlights").auditSnapshot?.technicalHighlights?.checks ?? [];
  const passed = checks.filter((c) => c.status === "PASS");
  const wins: Card[] = [];
  if (num(hub?.aiso?.score) >= 75) wins.push({ area: area("aiso"), tone: "good", label: "AI search can read your site", line: "Good news first: AI search tools can read your site well.", stat: num(hub.aiso.score) });
  if (checks.length && passed.length / checks.length >= 0.7) wins.push({ area: area("tech"), tone: "good", label: `${passed.length} of ${checks.length} technical checks passed`, line: `${wins.length ? "And" : "Good news first:"} ${passed.length} of ${checks.length} technical checks passed.` });
  if (wins.length) beats.push({ kind: "wins", cards: wins, lines: wins.map((w) => w.line) });

  const page = (type: string, kicker: string, tone: Tone) => {
    const cards = ((of(type).issues ?? []) as Any[]).slice(0, 3).map((i, k) => issueCard(i, k, type, tone));
    if (cards.length) beats.push({ kind: "problems", cards, lines: cards.map((c) => c.line), ui: { kicker } });
    return cards;
  };
  const top = page("highIssues", "High priority", "bad");
  page("mediumIssues", "Medium priority", "okay");

  const failing = checks.filter((c) => c.status !== "PASS").sort((a, b) => (a.status === "FAIL" ? 0 : 1) - (b.status === "FAIL" ? 0 : 1)).slice(0, 3);
  if (failing.length) {
    const cards = failing.map((c, k): Card => ({
      area: area(`check${k}`), tone: c.status === "FAIL" ? "bad" : "okay", label: String(c.name),
      line: `${c.name} ${/s$/.test(c.name) ? "need" : "needs"} attention on ${plural(num(c.affected_pages), "page")}.`,
      fixLabel: "FOUND ON", fix: plural(num(c.affected_pages), "page"),
    }));
    beats.push({ kind: "problems", cards, lines: cards.map((c) => c.line), ui: { kicker: "Technical checks" } });
  }

  if (hub) {
    const hubs = [["AI search (AISO)", "AI search", hub.aiso], ["Answer engines (AEO)", "answer engines", hub.aeo], ["Generative AI (GEO)", "generative AI", hub.geo]].filter((h) => h[2]) as [string, string, Any][];
    const weakest = [...hubs].sort((a, b) => num(a[2].score) - num(b[2].score))[0];
    const ai = num(hub.overallScore);
    beats.push({
      kind: "score", score: ai, word: wordOf(ai), tone: toneOf(ai), bars: hubs.map(([label, , h]) => bar(label, h.score)),
      lines: [`Your AI visibility score is ${ai}.`, ...(weakest ? [`The biggest gap is ${weakest[1]}, at ${num(weakest[2].score)} out of 100.`] : [])],
      ui: { kicker: "AI visibility" },
    });
  }

  const kw = of("keywords");
  const ranked = ([...(kw.topRankings ?? []), ...(kw.opportunities ?? [])] as Any[]).filter((k) => num(k.rank) > 0).sort((a, b) => a.rank - b.rank).slice(0, 3);
  if (ranked.length) {
    const cards = ranked.map((k, i): Card => ({
      area: area(`kw${i}`), tone: k.rank <= 10 ? "good" : "okay", label: `“${k.keyword}”`, badge: `#${k.rank}`,
      line: `You rank number ${k.rank} for "${k.keyword}"${k.rank <= 10 ? ", on page one" : k.rank <= 20 ? ", on page two" : ""}.`,
      fixLabel: "GOOGLE POSITION", fix: `#${k.rank}`,
    }));
    beats.push({ kind: "problems", cards, lines: cards.map((c) => c.line), ui: { kicker: "Google rankings" } });
  }

  if (!speedMeasured) beats.push({ kind: "notMeasured", items: ["Page speed", "Core Web Vitals"], lines: ["We couldn't measure your page speed this time. Run the audit again to see it."] });

  const next = [...top.slice(0, 2).map((c) => c.label), ...failing.filter((c) => c.status === "FAIL").slice(0, 1).map((c) => String(c.name))];
  if (next.length >= 2) beats.push({ kind: "quickfix", items: next, lines: ["Start with these. They matter most."], ui: { kicker: "Start here", done: next.map(() => false) } });

  beats.push({
    kind: "cta", morePages: null, moreIssues: null, lines: [`${plural(total, "issue")} to work through.`, "Open Odito to see how to fix each one."],
    ui: { kicker: "What's next", button: `See your fixes · ${domain}`, tiles: [{ n: total, label: "issues found", tone: "blue" }, ...(high ? [{ n: high, label: "high priority", tone: "bad" as const }] : [])] },
  });
  return { domain, beats };
}
