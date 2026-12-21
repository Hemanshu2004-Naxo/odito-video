/**
 * Numbers → words for the voice. The caption keeps the exact app text; the voice says it naturally.
 * Rules (never change a number's meaning):
 *  - estimates: rounded to 2 significant figures with "about"  (81,233 → "about eighty-one thousand")
 *  - exact counts: said in full below 1,000; above that rounded DOWN to 2 figures with "over"  (1,274 → "over one thousand two hundred")
 *  - decimals keep one place (8.7 s → "eight point seven seconds")
 *  - ratios: < 2 one decimal, 2–3 halves, ≥ 3 whole ("about four times")
 */
import type { Metric } from "../data/types";

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function under1000(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? `-${ONES[r % 10]}` : ""}`;
  if (!h) return rest;
  return r ? `${ONES[h]} hundred and ${rest}` : `${ONES[h]} hundred`;
}

/** 1274 → "one thousand two hundred and seventy-four". */
export function spellInt(n: number): string {
  n = Math.round(n);
  if (n < 0) return `minus ${spellInt(-n)}`;
  if (n < 1000) return under1000(n);
  const parts: string[] = [];
  for (const [size, word] of [[1_000_000_000, "billion"], [1_000_000, "million"], [1000, "thousand"]] as const) {
    if (n >= size) { parts.push(`${spellInt(Math.floor(n / size))} ${word}`); n %= size; }
  }
  if (n) parts.push(n < 100 ? `and ${under1000(n)}` : under1000(n));
  return parts.join(" ");
}

/** 8.7 → "eight point seven"; 2 → "two". */
export function spellDecimal(v: number, places = 1): string {
  const r = Number(v.toFixed(places));
  const [i, d] = String(r).split(".");
  return d ? `${spellInt(Number(i))} point ${d.split("").map((c) => ONES[Number(c)]).join(" ")}` : spellInt(Number(i));
}

const sig2 = (v: number) => { if (v < 100) return Math.round(v); const p = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
const floor2 = (v: number) => { if (v < 100) return Math.floor(v); const p = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.floor(v / p) * p; };

/** A count. estimate → "about …"; exact ≥ 10,000 → "over …". */
export function speakCount(v: number, isEstimate: boolean): string {
  const a = Math.abs(v);
  if (isEstimate) return a < 10 ? spellInt(a) : `about ${spellInt(sig2(a))}`;
  if (a < 1000) return spellInt(a);
  const f = floor2(a);
  return f === a ? spellInt(a) : `over ${spellInt(f)}`;
}

export function speakPercent(v: number): string {
  const a = Math.abs(v);
  if (a < 10 && Math.round(a * 10) % 10 !== 0) return `${spellDecimal(a)} percent`;
  const r = Math.round(a);
  return `${Math.abs(r - a) >= 0.05 ? "about " : ""}${spellInt(r)} percent`;
}

export function speakRatio(v: number): string {
  if (v < 2) return `${spellDecimal(v)} times`;
  if (v < 3) { const h = Math.round(v * 2) / 2; return `${h === v ? "" : "about "}${h % 1 ? `${spellInt(Math.floor(h))} and a half` : spellInt(h)} times`; }
  const r = Math.round(v);
  return `${r === v ? "" : "about "}${spellInt(r)} times`;
}

export function speakSeconds(v: number): string {
  const r = Number(v.toFixed(1));
  return `${spellDecimal(r)} second${r === 1 ? "" : "s"}`;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ORD: Record<number, string> = { 1: "first", 2: "second", 3: "third", 5: "fifth", 8: "eighth", 9: "ninth", 12: "twelfth", 20: "twentieth", 30: "thirtieth" };
function ordinal(n: number): string {
  if (ORD[n]) return ORD[n];
  if (n > 20 && n % 10 !== 0) return `${TENS[Math.floor(n / 10)]}-${ordinal(n % 10)}`;
  return `${spellInt(n)}th`;
}
/** "2026-10-16" → caption "16 October", voice "the sixteenth of October". */
export const captionDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const speakDate = (iso: string) => `the ${ordinal(Number(iso.slice(8, 10)))} of ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;
export const captionMonth = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}`;
export const speakMonth = (ym: string) => `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${spellYear(Number(ym.slice(0, 4)))}`;
const spellYear = (y: number) => (y >= 2010 && y < 2100 ? `twenty ${spellInt(y - 2000)}` : spellInt(y));

/** How the voice says a metric's value (no direction words: the line says "down" / "up"). */
export function speakMetric(m: Metric): string {
  const v = Math.abs(Number(m.value));
  const of = /^([\d,]+) of ([\d,]+)$/.exec(m.displayText); // "6 of 165", "5 of 10"
  if (of) return `${spellInt(Number(of[1].replace(/,/g, "")))} of ${spellInt(Number(of[2].replace(/,/g, "")))}`;
  switch (m.unit) {
    case "/100": return `${spellInt(v)} out of a hundred`;
    case "/1000": return `${spellInt(v)} out of a thousand`;
    case "s": return m.key === "perf.ttfbMobile" ? `${spellInt(Math.round(v * 1000))} milliseconds` : speakSeconds(v);
    case "ms": return v >= 1000 ? speakSeconds(v / 1000) : `${spellInt(v)} milliseconds`;
    case "%": return speakPercent(v);
    case "USD/month": return `${m.isEstimate ? "an estimated " : ""}${spellInt(sig2(v))} dollars a month`;
    default: break;
  }
  if (m.displayText.endsWith("×")) return speakRatio(v);
  if (m.displayText.endsWith("★")) return `${spellDecimal(v)} stars`;
  if (m.isEstimate) return speakCount(v, true);
  if (!Number.isInteger(v)) return spellDecimal(v);
  return speakCount(v, false);
}

/** Pause token in voice text; step 3 turns it into an ElevenLabs <break>. */
export const PAUSE = "⟨pause⟩";
