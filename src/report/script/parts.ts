/**
 * A script line is written once as a tagged template and rendered twice: caption text (exact app numbers) and voice text
 * (spoken numbers + pause tokens). Every number in a line must come from a metric (`c.m`) or from project data (`c.n`).
 */
import type { Metric, MetricKey, ProjectReportData } from "../data/types";
import { PAUSE, captionDate, speakCount, speakDate, speakMetric, spellInt } from "./speak";

export interface Part { cap: string; say: string; keys?: MetricKey[]; pause?: boolean }
export interface Line { cap: string; say: string; keys: MetricKey[]; pauses: number; words: number; seconds: number }

export const WPM = 145;
export const PAUSE_SECONDS = 0.7;

const isPart = (x: unknown): x is Part => typeof x === "object" && x !== null && "cap" in x && "say" in x;

/** Seeded pick: same project + same slot → same variant, every time. */
export function fnv1a(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h;
}

export class Ctx {
  readonly explained = new Set<string>();
  /** Trim switch: false drops the lab-test sentence that explains a real-visitor speed grade. */
  labExplain = true;
  /** Trim switch: true drops filler lines (c.fill). */
  noFiller = false;
  /** Trim switch: true lets lines skip descriptions of a term the script already explained (c.known). */
  terse = false;
  /** Most data is old: the date was said once near the start, so metrics never add "as of …" themselves. */
  datesMuted = false;
  /** Old dates already spoken once in this script. */
  readonly datesSaid = new Set<string>();
  /** "out of a hundred" is said with the first score only; later scores are just the number. */
  private outOf100Said = false;
  constructor(readonly data: ProjectReportData) {}

  /** Variants are thunks: only the chosen one runs, so unused variants never mark a date or term as "already said". */
  pick<T>(slot: string, variants: readonly (() => T)[]): T {
    return variants[fnv1a(`${this.data.meta.projectId}:${slot}`) % variants.length]();
  }

  metric(key: MetricKey): Metric {
    const m = this.data.metrics[key];
    if (!m || m.status !== "ok") throw new Error(`script used ${key}, which is not "ok" (${m?.status ?? "absent"})`);
    return m;
  }

  /** A metric value: caption = app text, voice = spoken. Adds the date when the metric is old (sayDate). */
  m(key: MetricKey, opts: { noDate?: boolean; abs?: boolean } = {}): Part {
    const m = this.metric(key);
    const sayIt = m.sayDate && !opts.noDate && !this.datesMuted && m.date && !this.datesSaid.has(m.date);
    if (sayIt) this.datesSaid.add(m.date!);
    const mark = sayIt ? `${DATE_OPEN}${m.date}${DATE_CLOSE}` : ""; // moved to the end of its sentence by render()
    let cap = opts.abs ? m.displayText.replace(/^[+−-]/, "") : m.displayText;
    if (m.unit === "/100" && !this.outOf100Said) cap += "/100"; // the voice says "out of a hundred" once; so does the subtitle
    let say = speakMetric(m);
    if (m.unit === "/100") { if (this.outOf100Said) say = say.replace(/ out of a hundred$/, ""); this.outOf100Said = true; }
    return { cap: `${cap}${mark}`, say: `${say}${mark}`, keys: [key] };
  }

  /** A number taken from project data that is not a single metric (e.g. "29 of 39" issue counts). */
  n(v: number, isEstimate = false, keys: MetricKey[] = []): Part {
    return { cap: Math.round(v).toLocaleString("en-US"), say: speakCount(v, isEstimate), keys };
  }

  /** Words only, different caption and voice. */
  t(cap: string, say = cap): Part { return { cap, say }; }

  /** A term, explained in a few words the first time it is used in this script. */
  term(name: string, explain: string, sayName = name): Part {
    if (this.explained.has(name)) return { cap: name, say: sayName };
    this.explained.add(name);
    // Subtitles = the full voice text, so the explanation is shown too.
    return { cap: `${name}, ${explain},`, say: `${sayName}, ${explain},` };
  }

  /** A filler line ("Let's look at both."): the first thing trimmed. */
  fill(make: () => Line): Line | null { return this.noFiller ? null : make(); }

  /** True when trimming allows a short form because this term was already explained in this script. */
  known(term: string): boolean { return this.terse && this.explained.has(term); }

  get p(): Part { return { cap: "", say: PAUSE, pause: true }; }
  get name(): Part { return { cap: this.data.meta.name, say: this.data.meta.pronunciation?.name ?? this.data.meta.name }; }
  get domain(): Part { return { cap: this.data.meta.domain, say: this.data.meta.pronunciation?.domain ?? this.data.meta.domain.replace(/\./g, " dot ") }; }

  /** Tagged template → Line. */
  s = (strings: TemplateStringsArray, ...vals: (Part | string | number)[]): Line => {
    const parts: Part[] = [];
    strings.forEach((str, i) => {
      parts.push({ cap: str, say: str });
      if (i < vals.length) {
        const v = vals[i];
        parts.push(isPart(v) ? v : typeof v === "number" ? { cap: v.toLocaleString("en-US"), say: spellInt(v) } : { cap: v, say: v });
      }
    });
    return render(parts);
  };
}

const DATE_OPEN = "⟨date:", DATE_CLOSE = "⟩";
/** "…appeared 45⟨date:2026-09-14⟩ times, with no clicks yet." → "…appeared 45 times, with no clicks yet, as of 14 September." */
const DATE_RE = /⟨date:(\d{4}-\d{2}-\d{2})⟩((?:[^.!?]|[.!?](?!\s|$))*)([.!?](?=\s|$)|$)/g;
const placeDates = (x: string, fmt: (iso: string) => string) => x.replace(DATE_RE, (_m, iso: string, rest: string, end: string) => `${rest}${fmt(iso)}${end}`);
/** Capital letter after every sentence end (voice and caption). The first letter is left alone: a line may be
 *  embedded mid-sentence; the story engine capitalises each chapter's first letter. */
export const sentenceCase = (x: string) => x.replace(/([.!?]\s+(?:⟨pause⟩\s+)?)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
const tidy = (x: string) => x.replace(/\s+/g, " ").replace(/\s+([,.:;!?])/g, "$1").replace(/,\s*,/g, ",").replace(/,\./g, ".").replace(/\(\s*\)/g, "").trim();

export function render(parts: Part[]): Line {
  const cap = sentenceCase(tidy(placeDates(parts.map((p) => p.cap).join(""), (iso) => ` (as of ${captionDate(iso)})`)));
  const say = sentenceCase(tidy(placeDates(parts.map((p) => p.say).join(""), (iso) => `, as of ${speakDate(iso)}`))).replace(new RegExp(`\\s*${PAUSE}\\s*`, "g"), ` ${PAUSE} `).trim();
  const keys = [...new Set(parts.flatMap((p) => p.keys ?? []))];
  const pauses = parts.filter((p) => p.pause).length;
  const words = say.replace(new RegExp(PAUSE, "g"), "").split(/\s+/).filter((w) => /[a-z0-9]/i.test(w)).length;
  return { cap, say, keys, pauses, words, seconds: (words / WPM) * 60 + pauses * PAUSE_SECONDS };
}

export const join = (...lines: (Line | null | undefined)[]): Line => {
  const ls = lines.filter(Boolean) as Line[];
  return {
    cap: ls.map((l) => l.cap).join(" "), say: ls.map((l) => l.say).join(" "), keys: [...new Set(ls.flatMap((l) => l.keys))],
    pauses: ls.reduce((s, l) => s + l.pauses, 0), words: ls.reduce((s, l) => s + l.words, 0), seconds: ls.reduce((s, l) => s + l.seconds, 0),
  };
};
