/**
 * Weekly Tasks video (v2): the week's board -> story beats for the homepage-v2 scenes, so the weekly video looks and sounds
 * like the homepage audit video (same scenes, transitions, music, sound effects, word captions, voice per line).
 *
 * Input: the backend's weeklySnapshot (weekly_tasks/service/weeklyVideo.js buildSnapshot): every task on the board, grouped
 * thisWeek / carried / done / skipped. Every task gets a card and a spoken line, in board order.
 *
 * Story: hook (domain + headline) -> your week (ring = share done, bars = counts) -> task cards, three per scene ->
 * week at a glance (checklist) -> end card.
 */
import type { AreaId } from "../homepage-v2/engine/levels";
import type { Beat, Card, Tone } from "../homepage-v2/engine/story";
import { scriptFor, sourcesPhrase, type TaskFacts } from "./scripts";

export type Group = "thisWeek" | "carried" | "done" | "skipped";
export interface WeeklyTask {
  id?: string; group: Group; title: string; type: "auto" | "diy" | "dev"; typeLabel?: string; statusLabel?: string;
  target?: string; impact?: "High" | "Medium" | "Low" | null; effort?: "High" | "Medium" | "Low" | null; why?: string; steps?: string[];
  catalogId?: string | null; facts?: TaskFacts; batch?: { index: number; of: number } | null;
}
export interface WeeklySnapshot {
  projectName?: string; domain?: string; weekLabel?: string; weekKey?: string;
  business?: { type?: string | null; industry?: string | null; location?: string | null };
  counts?: { thisWeek?: number; carried?: number; done?: number; skipped?: number };
  progress?: { total?: number; done?: number; percent?: number };
  tasks: WeeklyTask[];
}
export interface WeeklyStory { domain: string; beats: Beat[]; tasks: WeeklyTask[] }

const MAX_TASKS = 12;
const PAGE = 3;
const ORDER: Record<Group, number> = { thisWeek: 0, carried: 1, done: 2, skipped: 3 };

const str = (v: unknown, max = 400) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const word = (n: number) => (["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n] ?? String(n));
const Word = (n: number) => { const w = word(n); return w.charAt(0).toUpperCase() + w.slice(1); };

/** "/about-us/" -> "about us" (for speech and captions). */
function pathWords(p: string): string {
  try { if (/^https?:\/\//i.test(p)) p = new URL(p).pathname; } catch { /* keep */ }
  const last = decodeURIComponent(p).replace(/\.(html?|php|aspx?)$/i, "").split("/").filter(Boolean).pop();
  return last ? last.replace(/[-_]+/g, " ").trim() : "homepage";
}
/** Paths in a title read as words: "Shorten the page title on /wowagent" -> "… on your wowagent page". */
const speakable = (t: string) => str(t)
  .replace(/https?:\/\/\S+/g, "")
  .replace(/(^|[\s(,])\/([\w\-./]*)/g, (_, pre: string, p: string) => `${pre}your ${pathWords("/" + p)} page`)
  .replace(/\(\s*(\d+)\s+of\s+(\d+)\s*\)/g, "— part $1 of $2")
  .replace(/\s+/g, " ").trim();
const lowerFirst = (s: string) => (/^(Google|AI|ChatGPT|Odito)\b/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

function hostOf(d?: string) { return str(d).replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, ""); }

function normalize(snap: WeeklySnapshot): WeeklyTask[] {
  return (snap.tasks || []).map((t) => ({
    ...t,
    group: (["thisWeek", "carried", "done", "skipped"] as Group[]).includes(t.group) ? t.group : "thisWeek",
    title: str(t.title, 140) || "Task",
    type: (["auto", "diy", "dev"] as const).includes(t.type) ? t.type : "diy",
    steps: Array.isArray(t.steps) ? t.steps.map((x) => str(x, 120)).filter(Boolean) : [],
  })).sort((a, b) => ORDER[a.group] - ORDER[b.group]);
}

const isSnoozed = (t: WeeklyTask) => /snooz/i.test(t.statusLabel || "");

function cardFor(t: WeeklyTask, i: number): Card {
  const area = `task${i}` as unknown as AreaId; // a unique key; these cards are not homepage areas
  const tone: Tone = t.group === "done" ? "good" : t.group === "skipped" ? "okay" : t.impact === "High" ? "bad" : "okay";
  const badge = t.group === "done" ? "DONE" : t.group === "skipped" ? (isSnoozed(t) ? "SNOOZED" : "SKIPPED") : t.group === "carried" ? "CARRIED OVER" : undefined;
  const sc = scriptFor(t);
  const showStep = (t.group === "thisWeek" || t.group === "carried") && !!sc.chip;
  return {
    area, tone, label: t.title, line: lineFor(t), badge,
    ...(showStep ? { fix: sc.chip, fixLabel: sc.chipLabel ?? "STEP 1" }
      : t.group === "skipped" ? { fix: "Bring it back from Skipped and snoozed", fixLabel: "TIP" }
      : t.group === "done" ? { fix: "Odito is checking the result", fixLabel: "NEXT" } : {}),
  };
}

/** The spoken line for one task card. */
function lineFor(t: WeeklyTask): string {
  const title = speakable(t.title).replace(/[.!?]+$/, "");
  // One short line per card: the card itself shows the details and first step.
  if (t.group === "done") return `Done: ${lowerFirst(title)}.`;
  if (t.group === "skipped") return `${isSnoozed(t) ? "Snoozed" : "Skipped"} for now: ${lowerFirst(title)}.`;
  if (t.group === "carried") return `Still open from last week: ${lowerFirst(title)}.`;
  return `${title}.`;
}

/** "Two to do, one done, and one skipped." / "Nothing is open right now — your one task is skipped." */
function statusLine(open: number, done: number, held: WeeklyTask[]): string {
  const snoozed = held.filter(isSnoozed).length, skipped = held.length - snoozed;
  const heldParts = [skipped ? `${word(skipped)} skipped` : "", snoozed ? `${word(snoozed)} snoozed` : ""].filter(Boolean);
  if (!open && !done) {
    const all = held.length;
    return `Nothing is open right now — ${all === 1 ? `your one task is ${skipped ? "skipped" : "snoozed"}` : `${heldParts.join(" and ")}`}.`;
  }
  const parts = [open ? `${Word(open)} to do` : "Nothing left to do", done ? `${word(done)} done` : "", ...heldParts];
  const list = parts.filter(Boolean);
  return `${list.length > 1 ? `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}` : list[0]}.`;
}

/** " Start with the page titles — high impact, low effort." */
function firstUp(all: WeeklyTask[]): string {
  const open = all.filter((t) => t.group === "thisWeek" || t.group === "carried");
  const best = open.find((t) => t.impact === "High" && t.effort === "Low") || open.find((t) => t.impact === "High");
  if (!best || open.length < 2) return "";
  return ` Do "${speakable(best.title).replace(/[.!?]+$/, "")}" first — ${best.effort === "Low" ? "it's high impact and quick to do" : "it has the biggest impact"}.`;
}

export function buildWeeklyStory(snapshot: WeeklySnapshot): WeeklyStory {
  const all = normalize(snapshot);
  const tasks = all.slice(0, MAX_TASKS);
  const more = all.length - tasks.length;
  const domain = hostOf(snapshot.domain) || str(snapshot.projectName, 60) || "your site";
  const n = (g: Group) => all.filter((t) => t.group === g).length;
  const open = n("thisWeek") + n("carried"), done = n("done"), skipped = n("skipped"), total = all.length;
  const handled = open + done; // skipped tasks don't count against progress
  const pct = handled ? Math.round((done / handled) * 100) : 0;
  const week = str(snapshot.weekLabel, 40);

  // ── hook ──
  const headline = total === 0 ? "Nothing on your board this week."
    : open === 0 && done === 0 ? `${Word(total)} ${total === 1 ? "task" : "tasks"} this week — on hold for now.`
    : open === 0 ? "Every task this week is done."
    : `${Word(open)} ${open === 1 ? "task" : "tasks"} to grow your site this week.`;
  const hook: Beat = {
    kind: "hook", domain, headline,
    tone: open === 0 && done > 0 ? "good" : open > 0 ? "okay" : "neutral",
    lines: [`Your weekly plan for ${domain}: ${lowerFirst(headline)}`],
    ui: { scanning: "Building your weekly plan…", scanned: "Your weekly plan is ready" },
  };

  // ── your week: ring = share done, bars = counts ──
  const bar = (label: string, count: number, level: "good" | "okay" | "poor" | null) => ({ label, score: total ? Math.round((count / total) * 100) : 0, level, text: String(count) });
  const bars = [
    bar("To do this week", n("thisWeek"), n("thisWeek") ? "okay" : null),
    ...(n("carried") ? [bar("Carried over", n("carried"), "okay" as const)] : []),
    bar("Done", done, done ? "good" : null),
    ...(skipped ? [bar("Skipped or snoozed", skipped, "okay")] : []),
  ];
  const high = all.filter((t) => (t.group === "thisWeek" || t.group === "carried") && t.impact === "High").length;
  const scoreLines = [
    total === 0 ? "Odito found nothing to add to your board this week."
      : open === 0 ? statusLine(open, done, all.filter((t) => t.group === "skipped"))
      : `Picked from ${sourcesPhrase(all)}${open >= 2 && high ? ` — ${word(high)} ${high === 1 ? "is" : "are"} high impact` : ""}.`,
  ];
  const score: Beat = {
    kind: "score", score: pct, word: open === 0 && done === 0 ? "On hold" : `${done} of ${handled} done`,
    tone: pct >= 100 ? "good" : pct > 0 || (open === 0 && done === 0 && total > 0) ? "okay" : "neutral", bars, lines: scoreLines,
    ui: { kicker: week ? `Your week · ${week}` : "Your week", unit: "% done" },
  };

  // ── task cards, three per scene ──
  const pages: Beat[] = [];
  for (let i = 0; i < tasks.length; i += PAGE) {
    const page = tasks.slice(i, i + PAGE);
    const kicker = total === 1 ? "Your task this week" : all.length <= PAGE ? `Your ${total} tasks this week` : (page.length === 1 ? `Task ${i + 1} of ${total}` : `Tasks ${i + 1}–${i + page.length} of ${total}`);
    pages.push({ kind: "problems", cards: page.map((t, k) => cardFor(t, i + k)), lines: page.map(lineFor), ui: { kicker } });
  }

  // ── week at a glance ──
  const glance = all.slice(0, 5);
  const quick: Beat = {
    kind: "quickfix", items: glance.map((t) => t.title),
    lines: [open ? `That's your week: ${plural(open, "task")} to do${done ? `, ${word(done)} already done` : ""}.${firstUp(all)}` : done ? `That's your week: ${plural(done, "task")} done.` : "That's your whole board for this week."],
    ui: {
      kicker: "Your week at a glance",
      done: glance.map((t) => t.group === "done"),
      tags: glance.map((t) => (t.group === "skipped" ? (isSnoozed(t) ? "SNOOZED" : "SKIPPED") : t.group === "carried" ? "CARRIED" : t.group === "done" ? null : "TO DO")),
    },
  };

  // ── end card ──
  const tiles = [
    ...(open ? [{ n: open, label: open === 1 ? "task to do" : "tasks to do", tone: "blue" as const }] : []),
    ...(done ? [{ n: done, label: "done", tone: "good" as const }] : []),
    ...(skipped ? [{ n: skipped, label: "skipped or snoozed", tone: "warn" as const }] : []),
  ].slice(0, 2);
  const cta: Beat = {
    kind: "cta", morePages: null, moreIssues: null,
    lines: [
      more > 0 ? `${Word(more)} more on your board. Open This week in Odito for every step.`
        : open ? "Open This week in Odito for the steps." : skipped ? "Bring it back from This week whenever you're ready." : "Odito picks new tasks for you every week.",
    ],
    ui: { kicker: "Next up", tiles, button: `Open This week · ${domain}` },
  };

  void quick; // the cards already list every task; the checklist only made the video longer
  return { domain, tasks: all, beats: [hook, score, ...pages, cta] };
}
