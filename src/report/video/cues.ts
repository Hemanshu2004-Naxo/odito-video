/**
 * Subtitle cues: the caption text (exact app numbers) timed against the voice.
 * With ElevenLabs character timestamps, each caption sentence is pinned to the matching spoken sentence. Without
 * them (or if the sentence counts differ), sentences are timed by word count across the audio. Long sentences are
 * split at a comma/colon near the middle so a cue never runs past ~2 lines.
 */
import type { Cue } from "./timeline";

const SENT = /(?<=[.!?])\s+(?=[A-Z0-9“"‘'])/;
export const MAX_WORDS = 15;

const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

export function splitSentences(text: string): string[] {
  return text.replace(/⟨pause⟩/g, " ").replace(/\s+/g, " ").trim().split(SENT).map((s) => s.trim()).filter(Boolean);
}

/** Splits a long sentence at the comma/colon/semicolon closest to its middle, recursively. */
export function chunk(sentence: string): string[] {
  if (words(sentence) <= MAX_WORDS) return [sentence];
  const mid = sentence.length / 2;
  let best = -1;
  const re = /[,:;](?=\s)/g;
  for (let m = re.exec(sentence); m; m = re.exec(sentence)) {
    const left = sentence.slice(0, m.index + 1), right = sentence.slice(m.index + 1);
    if (words(left) < 4 || words(right) < 4) continue;
    if (best < 0 || Math.abs(m.index - mid) < Math.abs(best - mid)) best = m.index;
  }
  if (best < 0) {
    // No punctuation: split at the word boundary nearest the middle.
    const ws = sentence.split(" "), half = Math.ceil(ws.length / 2);
    return [...chunk(ws.slice(0, half).join(" ")), ...chunk(ws.slice(half).join(" "))];
  }
  return [...chunk(sentence.slice(0, best + 1).trim()), ...chunk(sentence.slice(best + 1).trim())];
}

/** Spreads chunks of one sentence over [start, end] by word count. */
function spread(parts: string[], start: number, end: number): Cue[] {
  const total = parts.reduce((n, p) => n + words(p), 0) || 1;
  let at = start;
  return parts.map((text) => {
    const d = ((end - start) * words(text)) / total;
    const cue = { text, start: at, end: at + d };
    at += d;
    return cue;
  });
}

export interface AlignmentLike { characters: string[]; starts: number[]; ends: number[] }

/** Returns the cues and whether they were synced to real timestamps. */
export function buildCues(caption: string, audioSeconds: number, alignment?: AlignmentLike | null): { cues: Cue[]; synced: boolean } {
  const capS = splitSentences(caption);
  if (alignment && alignment.characters.length) {
    // Rebuild the spoken text (break tags removed) and find each sentence's time span.
    const keep: number[] = [];
    let text = "", inTag = false;
    alignment.characters.forEach((ch, i) => {
      if (ch === "<") inTag = true;
      if (!inTag) { text += ch; keep.push(i); }
      if (ch === ">") inTag = false;
    });
    const spans: { s: number; e: number }[] = [];
    let from = 0;
    const re = /[.!?](?=\s+[A-Z0-9“"‘']|\s*$)/g;
    for (let m = re.exec(text); m; m = re.exec(text)) { spans.push({ s: from, e: m.index }); from = m.index + 1; }
    if (from < text.trim().length) spans.push({ s: from, e: text.length - 1 });
    const real = spans.filter((sp) => text.slice(sp.s, sp.e + 1).trim().length > 0);
    if (real.length === capS.length) {
      const firstChar = (sp: { s: number; e: number }) => { let i = sp.s; while (i < sp.e && /\s/.test(text[i])) i++; return i; };
      const cues: Cue[] = [];
      real.forEach((sp, i) => {
        const s = alignment.starts[keep[firstChar(sp)]], e = alignment.ends[keep[sp.e]];
        cues.push(...spread(chunk(capS[i]), s, Math.max(e, s + 0.4)));
      });
      return { cues, synced: true };
    }
  }
  const all = capS.flatMap(chunk);
  return { cues: spread(all, 0, audioSeconds), synced: false };
}
