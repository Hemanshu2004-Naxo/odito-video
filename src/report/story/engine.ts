/**
 * Story engine: ProjectReportData → chapters (scene + subtitles + voice + on-screen labels + why). Pure and
 * deterministic (seeded by project id).
 *
 * Chapter order and rules (owner, 2026-12-09, round 2):
 *  hook       strongest problem-side item vs strongest win-side item. A must-mention trend of ≥ HOOK_TREND_PCT
 *             competes with the problems (down) or the wins (up). A rating from < MIN_REVIEWS_FOR_LEAD reviews
 *             can't lead. If most data is old, the hook says its month once.
 *  bigPicture the 12-area grid, strongest + weakest; not-connected = grey "connect" cards; unreliable/stale =
 *             grey "updating" cards with NO voice line
 *  trend      right after the big picture. Any change ≥ MUST_MENTION_CHANGE_PCT is said. Never claims the fixes
 *             will reverse it: the closer is "connect Search Console…" or "we'll compare against today next month".
 *  working    top wins by impact (no fake praise; skipped when there are none)
 *  hurting    top problems by impact × severity; none → "how to go from good to great"
 *  gap        only with competitor data
 *  quickWins  3 issues if there are 3 (protected, never trimmed); the scene holds at least FIXLIST_MIN_SECONDS
 *  unlock     accounts not connected, then the CTA
 *  length     90–150 s (thin 45–90 s), each ± LENGTH_TOLERANCE. Trim order: filler → repeat explanations →
 *             lower-impact wins → lower-impact problems (top 2 protected). Never padded.
 */
import type { MetricKey, ProjectReportData } from "../data/types";
import {
  COMPETITOR_MAX_RATIO, FIXLIST_MIN_SECONDS, HOOK_TREND_PCT, LENGTH, LENGTH_TOLERANCE, MUST_MENTION_CHANGE_PCT, PAGE_ONE_STEADY_PCT,
  SEVERITY, STALE_DAYS, STALE_MAJORITY, THRESHOLDS, WIN_WEIGHT, grade,
} from "../rules/thresholds";
import { AREA_TERMS, failingChecks, headline, joinLines, problemLine, winLine } from "../script/lines";
import { Ctx, sentenceCase, type Line } from "../script/parts";
import { captionMonth, speakMonth } from "../script/speak";
import { issueName, TECH_NAMES } from "../script/issueNames";
import { computeTopics, rankProblems, rankWins, type Topic } from "./topics";
import { LABEL_MAX, labelsFor, metricLabel } from "./labels";

export type ChapterId = "hook" | "bigPicture" | "trend" | "working" | "hurting" | "gap" | "quickWins" | "unlock";
export const SCENE: Record<ChapterId, string> = {
  hook: "HookSplit", bigPicture: "AreaGrid", trend: "TrendLine", working: "WinCards", hurting: "ProblemCards",
  gap: "CompetitorBars", quickWins: "FixList", unlock: "ConnectCards",
};
const ORDER: ChapterId[] = ["hook", "bigPicture", "trend", "working", "hurting", "gap", "quickWins", "unlock"];

export interface Chapter {
  id: ChapterId; scene: string; line: Line; why: string; items?: string[];
  /** On-screen card text: number + unit + target, each under LABEL_MAX characters. */
  labels: string[];
  /** Scene length: the voice, or longer when the scene has a minimum (FixList). */
  seconds: number;
  /** Hook only: the two sides the HookSplit scene shows. */
  hook?: { win: HookSide | null; problem: HookSide | null };
}
export interface HookSide { text: string; key: MetricKey | null; topic: string | null }
export interface Story {
  projectId: string; name: string; isTestFixture: boolean;
  chapters: Chapter[];
  skipped: { id: ChapterId; why: string }[];
  trimmed: string[];
  warnings: string[];
  thin: boolean;
  seconds: number; words: number;
  target: readonly [number, number];
  tolerance: number;
  topics: Topic[];
}

const ok = (d: ProjectReportData, k: MetricKey) => d.metrics[k]?.status === "ok";
const val = (d: ProjectReportData, k: MetricKey) => Number(d.metrics[k]?.value);
const SEV_ORDER = { critical: 0, high: 1, medium: 2, low: 3 } as const;
const THIN_MAX_TOPICS = 4;
/** Quick wins said when available; never trimmed (owner). */
const QUICK_WINS = 3;

// ── Trim levels (each rebuilds the whole story from a fresh context) ─────────────────────────────────────────────
interface Level { label: string; filler: boolean; terse: boolean; wins: number; problems: number; gapShared: boolean; labExplain: boolean }
const BASE: Level = { label: "full", filler: true, terse: false, wins: 3, problems: 3, gapShared: true, labExplain: true };
const LEVELS: Level[] = [
  BASE,
  { ...BASE, label: "dropped filler lines", filler: false },
  { ...BASE, label: "dropped repeat descriptions of terms already explained", filler: false, terse: true },
  { ...BASE, label: "dropped the 3rd win", filler: false, terse: true, wins: 2 },
  { ...BASE, label: "dropped the 2nd win", filler: false, terse: true, wins: 1 },
  { ...BASE, label: "dropped the 3rd problem (top 2 are protected)", filler: false, terse: true, wins: 1, problems: 2 },
  // Beyond the owner's list: only reached if everything above wasn't enough.
  { ...BASE, label: "EXTRA: dropped the competitor's shared-searches sentence", filler: false, terse: true, wins: 1, problems: 2, gapShared: false },
  { ...BASE, label: "EXTRA: dropped the lab-test sentence under speed", filler: false, terse: true, wins: 1, problems: 2, gapShared: false, labExplain: false },
];

export function buildStory(d: ProjectReportData): Story {
  const trimmed: string[] = [];
  let st = compose(d, LEVELS[0]);
  const limit = () => st.target[1] + LENGTH_TOLERANCE;
  for (const lv of LEVELS.slice(1)) {
    if (st.seconds <= limit()) break;
    const next = compose(d, lv);
    if (next.seconds < st.seconds) { trimmed.push(`${lv.label} (${Math.round(st.seconds)} → ${Math.round(next.seconds)} s)`); st = next; }
  }
  const warnings = [...st.warnings];
  if (st.seconds > limit()) warnings.push(`still ${Math.round(st.seconds - st.target[1])} s over the ${st.target[1]} s target after every allowed trim (protected: hook, big picture, must-say trends, top 2 problems, quick wins, unlock)`);
  if (st.seconds < st.target[0] - LENGTH_TOLERANCE) warnings.push(`${Math.round(st.seconds)} s is under the ${st.target[0]} s target: left short, never padded`);
  return { ...st, trimmed, warnings };
}

// ── Hook candidates ─────────────────────────────────────────────────────────────────────────────────────────────────
interface TrendCand { key: MetricKey; dir: "down" | "up"; score: number; why: string }
const TREND_KEYS: MetricKey[] = ["traffic.changeFromPeak", "traffic.changeFromPrevious", "keywords.changeFromPeak", "keywords.changeFromPrevious"];

/** True when total keywords fell but page-one keywords held (the drop is outside page one). */
function deepTailOnly(d: ProjectReportData): boolean {
  return ok(d, "keywords.top10ChangeFromPeak") && Math.abs(val(d, "keywords.top10ChangeFromPeak")) < PAGE_ONE_STEADY_PCT;
}

function trendCandidates(d: ProjectReportData): TrendCand[] {
  const out: TrendCand[] = [];
  for (const k of TREND_KEYS) {
    if (!ok(d, k) || Math.abs(val(d, k)) < HOOK_TREND_PCT) continue;
    if (k === "keywords.changeFromPeak" && deepTailOnly(d)) continue; // a deep-tail drop isn't a headline
    const g = grade(d.metrics[k]);
    const dir = val(d, k) < 0 ? "down" : "up";
    const imp = THRESHOLDS[k].impact;
    const score = dir === "down" ? imp * (g === "poor" ? SEVERITY.poor : SEVERITY.needs_work) : imp * WIN_WEIGHT.great;
    out.push({ key: k, dir, score, why: `${k} ${val(d, k).toFixed(1)}% (≥ ${HOOK_TREND_PCT}%, impact ${imp})` });
  }
  return out.sort((a, b) => b.score - a.score);
}

function peakPoint(d: ProjectReportData, field: "traffic" | "keywords") {
  return d.history.reduce<(typeof d.history)[number] | null>((b, p) => (p[field] !== null && (!b || (p[field] as number) > (b[field] as number)) ? p : b), null);
}
const monthPart = (c: Ctx, ym: string) => c.t(captionMonth(ym), speakMonth(ym));

function trendHeadline(c: Ctx, t: TrendCand): Line {
  const d = c.data, m = c.m(t.key, { abs: true });
  switch (t.key) {
    case "traffic.changeFromPeak": return c.s`Google's estimate of your visits is ${t.dir} ${m} from its peak in ${monthPart(c, peakPoint(d, "traffic")!.month)}`;
    case "traffic.changeFromPrevious": return c.s`Google's estimate of your visits is ${t.dir} ${m} on last month`;
    case "keywords.changeFromPeak": return c.s`the number of keywords you rank for is ${t.dir} ${m} from its peak`;
    default: return c.s`the number of keywords you rank for is ${t.dir} ${m} on last month`;
  }
}

// ── One full composition ────────────────────────────────────────────────────────────────────────────────────────
function compose(d: ProjectReportData, lv: Level): Story {
  const c = new Ctx(d);
  c.labExplain = lv.labExplain; c.noFiller = !lv.filler; c.terse = lv.terse;
  const topics = computeTopics(d);
  const wins = rankWins(topics), problems = rankProblems(topics);
  const thin = wins.length + problems.length <= THIN_MAX_TOPICS;
  const target = thin ? LENGTH.short : LENGTH.target;
  const chapters: Chapter[] = [], skipped: Story["skipped"] = [], warnings: string[] = [];
  // Labels: the metrics the line uses, then the chapter's own cards (issues, checks, connect cards). The big picture
  // shows exactly its 12 cards, in grid order.
  const push = (ch: Omit<Chapter, "labels" | "seconds"> & { labels?: string[] }) =>
    chapters.push({ ...ch, labels: ch.id === "bigPicture" ? ch.labels ?? [] : [...new Set([...labelsFor(d, ch.line.keys), ...(ch.labels ?? [])])], seconds: ch.line.seconds });

  // Mostly-old data: the month is said once, in the hook.
  const usable = Object.values(d.metrics).filter((m) => m && m.status === "ok" && m.date && m.source !== "Connection");
  const old = usable.filter((m) => m!.sayDate);
  let staleNote: Line | null = null;
  if (usable.length && old.length / usable.length > STALE_MAJORITY) {
    c.datesMuted = true;
    const byMonth = new Map<string, number>();
    for (const m of old) byMonth.set(m!.date!.slice(0, 7), (byMonth.get(m!.date!.slice(0, 7)) ?? 0) + 1);
    const months = [...byMonth.entries()].filter(([, n]) => n / old.length >= 0.25).map(([ym]) => ym).sort();
    const name = (ym: string) => captionMonth(ym).replace(` ${d.meta.readOn.slice(0, 4)}`, "");
    const cap = months.map(name).join(" and ");
    staleNote = c.s`${c.t(`Most of the data in this report is from ${cap}.`, `Most of the data in this report is from ${months.map((ym) => speakMonth(ym).replace(/ twenty \S+$/, "")).join(" and ")}.`)}`;
    warnings.push(`most data is stale (${old.length} of ${usable.length} metrics older than ${STALE_DAYS} days, mostly ${cap}): re-scan recommended before sending`);
  }
  const dropped = Object.values(d.metrics).filter((m) => m?.status === "stale").length;
  if (dropped) warnings.push(`${dropped} metrics are older than 90 days and were left out ("needs a fresh scan")`);

  // ── hook ──
  const trends = trendCandidates(d);
  const downT = trends.find((t) => t.dir === "down"), upT = trends.find((t) => t.dir === "up");
  const p0 = problems[0], w0 = wins.find((t) => t.canLead);
  const probSide: { kind: "topic"; t: Topic } | { kind: "trend"; t: TrendCand } | null =
    downT && (!p0 || downT.score >= p0.score) ? { kind: "trend", t: downT } : p0 ? { kind: "topic", t: p0 } : null;
  const winSide: { kind: "topic"; t: Topic } | { kind: "trend"; t: TrendCand } | null =
    w0 && (!upT || w0.score >= upT.score) ? { kind: "topic", t: w0 } : upT ? { kind: "trend", t: upT } : null;
  // Each headline is built once (building marks terms/dates as said), then reused by whichever variant is picked.
  const winL = winSide ? (winSide.kind === "trend" ? trendHeadline(c, winSide.t) : headline(c, winSide.t, true)) : null;
  const probL = probSide ? (probSide.kind === "trend" ? trendHeadline(c, probSide.t) : headline(c, probSide.t, false)) : null;
  const probLine = () => probL!;
  const winLineH = () => winL!;
  const sideOf = (sd: typeof winSide, l: Line | null): HookSide | null => !sd || !l ? null
    : { text: upperFirst(l.cap), key: sd.kind === "trend" ? sd.t.key : sd.t.primary, topic: sd.kind === "topic" ? sd.t.id : null };
  const sideWhy = (s: typeof probSide) => (!s ? "-" : s.kind === "trend" ? `trend ${s.t.why}, score ${s.t.score}` : `"${s.t.id}" (${s.t.grade}, score ${s.t.score})`);
  const hookTrendKey = probSide?.kind === "trend" ? probSide.t.key : winSide?.kind === "trend" ? winSide.t.key : null;
  const intro = c.pick("hook.intro", [() => c.s`${c.name}, here's your report.`, () => c.s`This is the report for ${c.name}.`]);
  let body: Line;
  if (winSide && probSide) {
    body = c.pick("hook.contrast", [
      () => joinLines(c.s`Good news first: ${winLineH()}. ${c.p}`, c.s`But ${probLine()}. ${c.p}`, c.fill(() => c.s`Let's look at both.`)),
      () => joinLines(c.s`${winLineH()}. ${c.p}`, c.s`At the same time, ${probLine()}. ${c.p}`, c.fill(() => c.s`Here's the full picture.`)),
    ]);
  } else if (winSide) body = joinLines(c.s`${winLineH()}. ${c.p}`, c.fill(() => c.s`Here's what's working, and how to go further.`));
  else if (probSide) body = joinLines(c.s`${probLine()}. ${c.p}`, c.fill(() => c.s`Here's what we found, and what to fix first.`));
  else body = c.s`Most of your data is still being collected, so this report is short: what we know so far, and what to connect next.`;
  push({ id: "hook", scene: SCENE.hook, line: joinLines(intro, staleNote, body), hook: { win: sideOf(winSide, winL), problem: sideOf(probSide, probL) },
    why: `win side: ${sideWhy(winSide)}; problem side: ${sideWhy(probSide)}${downT && p0 ? ` (trend ${downT.score} vs problem ${p0.score}; ties go to the trend)` : ""}${wins.some((t) => !t.canLead) ? `; can't lead: ${wins.filter((t) => !t.canLead).map((t) => t.why).join(", ")}` : ""}` });

  // ── big picture ──
  push(bigPicture(c, d));

  // ── trend ──
  const tr = trendChapter(c, d, hookTrendKey);
  if ("line" in tr) push(tr); else skipped.push({ id: "trend", why: tr.why });

  // ── working (the hook's win is not repeated) ──
  const hookWinId = winSide?.kind === "topic" ? winSide.t.id : null;
  const workList = wins.filter((t) => t.id !== hookWinId).slice(0, lv.wins);
  if (workList.length) {
    push({ id: "working", scene: SCENE.working, why: workList.map((t) => `${t.id} (${t.grade}, impact ${t.impact}${t.canLead ? "" : ", can't lead"})`).join("; "),
      items: workList.map((t) => t.id), line: joinLines(c.s`What's working.`, ...workList.map((t, i) => winLine(c, t, i === 0))) });
  } else skipped.push({ id: "working", why: wins.length ? `the only win (${wins[0].id}) is already in the hook` : "no topic graded good or great: skipped (no fake praise)" });

  // ── hurting ──
  if (problems.length) {
    const list = problems.slice(0, lv.problems);
    push({ id: "hurting", scene: SCENE.hurting, why: list.map((t) => `${t.id} (${t.grade}, ${t.impact}×${t.grade === "poor" ? 3 : 2}=${t.score})`).join("; "),
      items: list.map((t) => t.id), line: joinLines(c.pick("hurting.intro", [() => c.s`What's holding you back.`, () => c.s`Now, what's costing you.`]), ...list.map((t) => problemLine(c, t))),
      labels: list.some((t) => t.id === "technical") ? techLabels(d) : [] });
  } else if (wins.some((t) => t.grade === "good")) {
    const list = wins.filter((t) => t.grade === "good").slice(0, 2);
    push({ id: "hurting", scene: "GoodToGreatCards", why: `nothing graded poor/needs_work: "good to great" on ${list.map((t) => t.id).join(", ")}`,
      items: list.map((t) => t.id), line: joinLines(c.s`Nothing here is broken. To go from good to great:`, ...list.map((t) => winLine(c, t, true))),
      labels: list.some((t) => t.id === "technical") ? techLabels(d) : [] });
  } else skipped.push({ id: "hurting", why: problems.length + wins.length ? "everything graded is great" : "nothing graded yet" });

  // ── gap ──
  const gap = gapChapter(c, d, !lv.gapShared);
  if ("line" in gap) push(gap); else skipped.push({ id: "gap", why: gap.why });

  // ── quick wins ──
  const qw = quickWins(c, d);
  const pitchedCms = "line" in qw && qw.pitchedCms;
  if ("line" in qw) { const { pitchedCms: _p, ...rest } = qw; void _p; push(rest); const ch = chapters[chapters.length - 1]; ch.seconds = Math.max(ch.seconds, FIXLIST_MIN_SECONDS); }
  else skipped.push({ id: "quickWins", why: qw.why });
  warnings.push(...unnamedIssues(d));

  // ── unlock + CTA ──
  push(unlock(c, d, pitchedCms));

  for (const ch of chapters) {
    ch.line = { ...ch.line, cap: upperFirst(sentenceCase(ch.line.cap)), say: upperFirst(sentenceCase(ch.line.say)) };
    for (const l of ch.labels) if (l.length > LABEL_MAX) warnings.push(`label over ${LABEL_MAX} characters in ${ch.id}: "${l}"`);
  }
  chapters.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  return { projectId: d.meta.projectId, name: d.meta.name, isTestFixture: d.meta.isTestFixture, chapters, skipped, trimmed: [], warnings, thin,
    seconds: chapters.reduce((s, ch) => s + ch.seconds, 0), words: chapters.reduce((s, ch) => s + ch.line.words, 0), target, tolerance: LENGTH_TOLERANCE, topics };
}

const upperFirst = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const countWord = (n: number) => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] ?? String(n);

function techLabels(d: ProjectReportData): string[] {
  return failingChecks(d).slice(0, 3).map((t) => `${TECH_NAMES[t.id]?.label ?? t.name} · ${t.status === "Critical" ? "critical" : "warning"}${t.affectedPages ? ` · ${t.affectedPages} pages` : ""}`);
}

// ── big picture ────────────────────────────────────────────────────────────────────────────────────────────────────
function bigPicture(c: Ctx, d: ProjectReportData): Omit<Chapter, "labels" | "seconds"> & { labels: string[] } {
  const areas = d.areaOrder.map((k) => d.metrics[k]).filter((m): m is NonNullable<typeof m> => !!m);
  const scored = areas.filter((m) => m.status === "ok" && m.unit === "/100" && AREA_TERMS[m.key]);
  const notConnected = areas.filter((m) => m.status === "not_connected").length;
  const updating = areas.filter((m) => m.status === "unreliable" || m.status === "stale");
  const sorted = [...scored].sort((a, b) => Number(b.value) - Number(a.value));
  const best = sorted[0], worst = sorted[sorted.length - 1];
  const term = (k: MetricKey) => c.term(AREA_TERMS[k]![0], AREA_TERMS[k]![1]);
  const parts: (Line | null)[] = [c.fill(() => c.pick("big.intro", [() => c.s`Here are your twelve areas at a glance.`, () => c.s`Here's the big picture: twelve areas, one screen.`]))];
  if (scored.length === 2) parts.push(c.s`Only two areas have a score so far: ${term(best.key)} at ${c.m(best.key)}, and ${term(worst.key)} at ${c.m(worst.key)}. ${c.p}`);
  else if (best && worst && best !== worst) parts.push(c.s`Your strongest area is ${term(best.key)}, at ${c.m(best.key)}. ${c.p} The weakest is ${term(worst.key)}, at ${c.m(worst.key)}. ${c.p}`);
  else if (best) parts.push(c.s`${term(best.key)} is scored so far, at ${c.m(best.key)}. ${c.p}`);
  else parts.push(c.s`None of your areas has a score yet: the first full scan fills this in.`);
  if (notConnected) parts.push(c.s`The ${notConnected === 1 ? "grey card needs" : `${countWord(notConnected)} grey cards need`} an account connected.`);
  return { id: "bigPicture", scene: SCENE.bigPicture, line: joinLines(...parts), labels: areas.map(metricLabel),
    why: `${scored.length} areas scored; strongest ${best?.key ?? "-"}, weakest ${worst?.key ?? "-"}; ${notConnected} grey "connect" cards; ${updating.length} grey "updating" cards, not spoken (${updating.map((m) => `${m.key}: ${m.reason}`).join("; ") || "none"})` };
}

// ── trend ──────────────────────────────────────────────────────────────────────────────────────────────────────────
function trendChapter(c: Ctx, d: ProjectReportData, hookKey: MetricKey | null): (Omit<Chapter, "labels" | "seconds"> & { labels?: string[] }) | { why: string } {
  const has = (k: MetricKey) => ok(d, k);
  const big = (k: MetricKey) => has(k) && Math.abs(val(d, k)) >= MUST_MENTION_CHANGE_PCT;
  const dir = (k: MetricKey) => (val(d, k) < 0 ? "down" : "up");
  const parts: (Line | null)[] = [], why: string[] = [];
  const tPeak = peakPoint(d, "traffic"), kPeak = peakPoint(d, "keywords");

  if (has("traffic.organic")) {
    if (hookKey === "traffic.changeFromPeak" && has("traffic.peak") && tPeak) {
      parts.push(c.s`Visits went from ${c.m("traffic.peak")} a month in ${monthPart(c, tPeak.month)} to ${c.m("traffic.organic")} now. ${c.p} That's our estimate from search data${d.connections.analytics === "connected" ? ", not your analytics" : ""}.`);
      why.push(`traffic vs peak ${val(d, "traffic.changeFromPeak").toFixed(1)}% (in the hook, so said as from → to)`);
    } else if (has("traffic.changeFromPeak") || has("traffic.changeFromPrevious")) {
      parts.push(c.s`Google sends you ${c.m("traffic.organic")} visits a month. That's our estimate from search data${d.connections.analytics === "connected" ? ", not your analytics" : ""}.`);
      if (big("traffic.changeFromPeak") && tPeak && hookKey !== "traffic.changeFromPeak") {
        parts.push(c.s`It's ${dir("traffic.changeFromPeak")} ${c.m("traffic.changeFromPeak", { abs: true })} from the peak in ${monthPart(c, tPeak.month)}. ${c.p}`);
        why.push(`traffic vs peak ${val(d, "traffic.changeFromPeak").toFixed(1)}% (must mention)`);
      }
    }
    const peakSaid = big("traffic.changeFromPeak");
    if (hookKey !== "traffic.changeFromPrevious" && has("traffic.changeFromPrevious") && (big("traffic.changeFromPrevious") || (!peakSaid && Math.abs(val(d, "traffic.changeFromPrevious")) >= 10))) {
      parts.push(c.s`Compared with last month, it's ${dir("traffic.changeFromPrevious")} ${c.m("traffic.changeFromPrevious", { abs: true })}. ${c.p}`);
      why.push(`traffic vs last month ${val(d, "traffic.changeFromPrevious").toFixed(1)}%${big("traffic.changeFromPrevious") ? " (must mention)" : ""}`);
    }
  }
  if (big("keywords.changeFromPeak") && hookKey !== "keywords.changeFromPeak") {
    if (deepTailOnly(d) && kPeak?.top10 && has("keywords.top10")) {
      const tail = lossPage(d, kPeak);
      const where = tail.page >= 3 ? `on page ${countWord(tail.page)} or later, where hardly anyone looks` : "beyond page one";
      const p1 = val(d, "keywords.top10ChangeFromPeak");
      parts.push(c.s`You've lost many keywords since ${monthPart(c, kPeak.month)}, but almost all were ${where}.`);
      parts.push(p1 < 0 ? c.s`Your page-one keywords are down only ${c.m("keywords.top10ChangeFromPeak", { abs: true })}. ${c.p}` : c.s`Your page-one keywords held steady. ${c.p}`);
      why.push(`keywords vs peak ${val(d, "keywords.changeFromPeak").toFixed(1)}% (must mention), page one ${p1.toFixed(1)}%: ${tail.why}`);
    } else {
      parts.push(c.s`The keywords you rank for are ${dir("keywords.changeFromPeak")} ${c.m("keywords.changeFromPeak", { abs: true })} from their peak.`);
      why.push(`keywords vs peak ${val(d, "keywords.changeFromPeak").toFixed(1)}% (must mention)`);
    }
  } else if (big("keywords.changeFromPrevious") && hookKey !== "keywords.changeFromPrevious") {
    parts.push(c.s`Your keywords are ${dir("keywords.changeFromPrevious")} ${c.m("keywords.changeFromPrevious", { abs: true })} on last month.`);
    why.push(`keywords vs last month ${val(d, "keywords.changeFromPrevious").toFixed(1)}% (must mention)`);
  }
  for (const k of ["traffic.changeFromPeak", "keywords.changeFromPeak"] as MetricKey[]) {
    const m = d.metrics[k];
    if (m?.status === "unreliable") why.push(`${k} left out: ${m.reason}`);
  }
  if (has("gsc.clicks") && has("gsc.impressions")) {
    parts.push(val(d, "gsc.clicks") === 0
      ? c.s`Search Console shows your site appeared in Google ${c.m("gsc.impressions")} times, with no clicks yet.`
      : c.s`Search Console shows ${c.m("gsc.clicks")} real clicks from ${c.m("gsc.impressions")} appearances in Google.`);
    if (big("gsc.clicksChange")) { parts.push(c.s`Clicks are ${dir("gsc.clicksChange")} ${c.m("gsc.clicksChange", { abs: true })}.`); why.push(`GSC clicks ${val(d, "gsc.clicksChange").toFixed(0)}% (must mention)`); }
    else why.push("GSC clicks/impressions (display)");
  }
  if (!parts.length) return { why: "no trend data (too little history or too small to measure)" };
  // Honest closer: never "the fixes will win it back".
  const falling = (["traffic.changeFromPeak", "traffic.changeFromPrevious", "keywords.changeFromPeak"] as MetricKey[]).some((k) => big(k) && val(d, k) < 0);
  if (falling) parts.push(d.connections.searchConsole === "not_connected" ? c.s`Connect Search Console, and next month's report can show why.` : c.s`We'll compare against today next month.`);
  return { id: "trend", scene: SCENE.trend, line: joinLines(c.fill(() => c.pick("trend.intro", [() => c.s`Now the trend.`, () => c.s`How things are moving.`])), ...parts),
    why: why.join("; ") || "traffic level only (no change ≥ 10%)" };
}

/** The deepest Google page p (2..6) such that ≥ 85% of the keywords lost since the peak ranked on page p or later.
 *  Built from the monthly position buckets; page 2 ("beyond page one") when buckets are missing. */
function lossPage(d: ProjectReportData, peak: (typeof d.history)[number]): { page: number; why: string } {
  const last = d.history[d.history.length - 1];
  const lost = (peak.keywords ?? 0) - (last?.keywords ?? 0);
  if (!peak.fromPage || !last?.fromPage || lost <= 0) return { page: 2, why: "no position buckets: said as beyond page one" };
  const shares: string[] = [];
  let best = 2;
  for (let p = 2; p <= 6; p++) {
    const share = (peak.fromPage[p] - last.fromPage[p]) / lost;
    shares.push(`page ${p}+ ${(100 * share).toFixed(0)}%`);
    if (share >= 0.85) best = p;
  }
  return { page: best, why: `${lost} keywords lost; share lost from ${shares.join(", ")} → "page ${best} or later" (≥ 85%)` };
}

// ── gap ────────────────────────────────────────────────────────────────────────────────────────────────────────────
function gapChapter(c: Ctx, d: ProjectReportData, compact = false): Omit<Chapter, "labels" | "seconds"> | { why: string } {
  const comp = d.competitor;
  if (!comp) return { why: "no competitor data stored" };
  if (!ok(d, "competitor.keywordRatio") && !ok(d, "competitor.trafficRatio")) return { why: `competitor ${comp.domain}: sites too small to compare fairly (ratios not computed)` };
  const kr = ok(d, "competitor.keywordRatio") ? val(d, "competitor.keywordRatio") : null;
  const trr = ok(d, "competitor.trafficRatio") ? val(d, "competitor.trafficRatio") : null;
  const dom = c.t(comp.domain, comp.domain.replace(/\./g, " dot "));
  const whoSay = comp.basis === "tracked" ? c.s`${dom}, the competitor you track,` : c.s`${dom}, the site that shares the most keywords with you,`;
  const max = Math.max(kr ?? 0, trr ?? 0);
  const basisWhy = `${comp.domain} (${comp.basis === "tracked" ? "user-added" : "auto-detected"})`;
  if (max > COMPETITOR_MAX_RATIO) {
    return { id: "gap", scene: SCENE.gap, why: `${basisWhy}: ratio ${max.toFixed(1)}× > ${COMPETITOR_MAX_RATIO} → "much larger site", no gap number`,
      line: joinLines(c.s`Next to ${whoSay} you're up against a much larger site, so matching it isn't the goal.`,
        ok(d, "competitor.sharedKeywords") ? c.s`Focus on the ${c.m("competitor.sharedKeywords")} searches you both appear for. ${c.p}` : null) };
  }
  if ((kr ?? 1) <= 1 && (trr ?? 1) <= 1) {
    return { id: "gap", scene: SCENE.gap, why: `${basisWhy}: you lead (keywords ${kr?.toFixed(2) ?? "-"}×, traffic ${trr?.toFixed(2) ?? "-"}×)`,
      line: c.pick("gap.lead", [
        () => c.s`Against ${whoSay} you lead: you rank for more searches and get more visits. ${c.p} Keep publishing to stay ahead.`,
        () => c.s`Compared with ${whoSay} you're ahead on both keywords and visits. ${c.p}`,
      ]) };
  }
  const parts: Line[] = [];
  parts.push(comp.basis === "tracked" ? c.s`Now your competitor, ${dom}.` : c.s`The site that shares the most keywords with you is ${dom}.`);
  if (kr !== null && kr > 1) parts.push(c.s`It ranks for ${c.m("competitor.keywordRatio")} as many keywords as you. ${c.p}`);
  if (trr !== null && trr > 1) parts.push(ok(d, "competitor.trafficGap")
    ? c.s`They get ${c.m("competitor.trafficRatio")} the visits from Google, ${c.m("competitor.trafficGap")} more a month. ${c.p}`
    : c.s`They get ${c.m("competitor.trafficRatio")} the visits from Google. ${c.p}`);
  else if (trr !== null) parts.push(c.s`But you get more visits from Google than they do.`);
  if (!compact && ok(d, "competitor.sharedKeywords")) parts.push(c.s`You already meet on ${c.m("competitor.sharedKeywords")} searches: that's where to catch up first.`);
  return { id: "gap", scene: SCENE.gap, why: `${basisWhy}: behind (keywords ${kr?.toFixed(2) ?? "-"}×, traffic ${trr?.toFixed(2) ?? "-"}×)`, line: joinLines(...parts) };
}

// ── quick wins (protected: QUICK_WINS when available) ─────────────────────────────────────────────────────────────
function quickWins(c: Ctx, d: ProjectReportData): (Omit<Chapter, "labels" | "seconds"> & { labels: string[]; pitchedCms: boolean }) | { why: string } {
  const auto = ok(d, "fix.autoFixAvailable");
  const speakable = d.issueTypes.filter((i) => issueName(i.code));
  if (!speakable.length) return { why: d.issueTypes.length ? "issues exist but none has a plain-English name" : "no issues stored" };
  const list = [...speakable].sort((a, b) => Number(b.oneClick && auto) - Number(a.oneClick && auto) || SEV_ORDER[a.severity] - SEV_ORDER[b.severity] || b.pages - a.pages).slice(0, QUICK_WINS);
  const phrases = list.map((i) => c.t(`${issueName(i.code)!.say} (${i.pages} page${i.pages === 1 ? "" : "s"})`, issueName(i.code)!.say));
  const listLine = phrases.length === 1 ? c.s`${phrases[0]}.` : phrases.length === 2 ? c.s`${phrases[0]}, and ${phrases[1]}.` : c.s`${phrases[0]}, ${phrases[1]}, and ${phrases[2]}.`;
  const autoCount = list.filter((i) => i.oneClick && auto).length;
  const oneClickNoCms = list.filter((i) => i.oneClick && !auto).length;
  const tail = autoCount
    ? c.s`${autoCount === list.length ? (list.length === 1 ? "it" : "all of these") : `${countWord(autoCount)} of these`} can be applied automatically from odito, after you approve ${autoCount === 1 ? "it" : "them"}.`
    : oneClickNoCms ? c.s`Connect your website to odito and ${oneClickNoCms === list.length ? (list.length === 1 ? "it" : "all of these") : `${countWord(oneClickNoCms)} of these`} can be applied in one click.` : null;
  return { id: "quickWins", scene: SCENE.quickWins, items: list.map((i) => i.code), pitchedCms: !autoCount && oneClickNoCms > 0,
    why: list.map((i) => `${i.code} (${i.severity}, ${i.pages} pages${i.oneClick ? (auto ? ", one-click" : ", one-click once a CMS is connected") : ""})`).join("; "),
    labels: list.map((i) => `${issueName(i.code)!.label} · ${i.pages} page${i.pages === 1 ? "" : "s"}`),
    line: joinLines(list.length === 3 ? c.pick("qw.intro", [() => c.s`Three quick wins to start with:`, () => c.s`Where to start this week:`]) : c.s`Where to start this week:`, listLine, tail) };
}
function unnamedIssues(d: ProjectReportData): string[] {
  const missing = d.issueTypes.filter((i) => !issueName(i.code)).map((i) => i.code);
  return missing.length ? [`issue codes with no plain-English name (shown, never spoken): ${missing.join(", ")}: add them to script/issueNames.ts`] : [];
}

// ── unlock + CTA ───────────────────────────────────────────────────────────────────────────────────────────────────
/** cmsSaid: the quick wins already said "connect your website": the card stays, the voice doesn't repeat it. */
function unlock(c: Ctx, d: ProjectReportData, cmsSaid = false): Omit<Chapter, "labels" | "seconds"> & { labels: string[] } {
  const k = d.connections;
  const missing: [string, string, string][] = [];
  if (k.searchConsole === "not_connected") missing.push(["Search Console", "real clicks", "Search Console · connect"]);
  if (k.analytics === "not_connected") missing.push(["Analytics", "visitor data", "Analytics · connect"]);
  if (k.businessProfile === "not_connected") missing.push(["your Business Profile", "calls and reviews", "Business Profile · connect"]);
  if (k.cms === "none") missing.push(["your website", "one-click fixes", "Website (WordPress/Wix) · connect"]);
  const waiting = (["searchConsole", "analytics", "businessProfile"] as const).filter((x) => k[x] === "connected_no_data");
  const stale = Object.values(d.metrics).filter((m) => m?.status === "stale").length;
  const parts: Line[] = [];
  const spoken = missing.filter((m) => !(cmsSaid && m[0] === "your website"));
  if (spoken.length) {
    const phr = spoken.map(([a, b]) => `${a} for ${b}`);
    parts.push(c.s`Connect ${phr.length === 1 ? phr[0] : `${phr.slice(0, -1).join(", ")}, and ${phr[phr.length - 1]}`}.`);
  }
  const WAIT_NAME = { searchConsole: "Search Console", analytics: "Google Analytics", businessProfile: "your Business Profile" };
  if (waiting.length) parts.push(c.s`${waiting.map((w) => WAIT_NAME[w]).join(" and ")} ${waiting.length === 1 ? "is" : "are"} connected but ${waiting.length === 1 ? "hasn't" : "haven't"} sent data yet.`);
  if (stale) parts.push(c.s`Some of your data is over three months old and needs a fresh scan.`);
  if (!missing.length && !waiting.length) parts.push(c.s`Everything is connected, so next month we'll compare against today.`);
  parts.push(c.pick("cta", [() => c.s`Open odito to see every fix, step by step.`, () => c.s`Your odito dashboard has every fix, step by step.`]));
  return { id: "unlock", scene: SCENE.unlock, line: joinLines(...parts),
    labels: [...missing.map((m) => m[2]), ...waiting.map((w) => `${WAIT_NAME[w].replace(/^your /, "")} · waiting for data`)],
    why: `not connected: ${missing.map((m) => m[0]).join(", ") || "none"}; waiting for data: ${waiting.join(", ") || "none"}; stale metrics: ${stale}` };
}
