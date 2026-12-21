/**
 * Homepage video v2 voice (Node only): one ElevenLabs line per script line, cached by text in public/homepage-v2/voice/,
 * so a line that repeats across audits ("Get your full audit at odito.com.") is paid for once.
 * Spoken text differs from the caption only by word-local rewrites (domains spelled "x dot y", llms.txt, acronyms),
 * so caption words can be matched to spoken words one by one.
 */
import fs from "node:fs";
import path from "node:path";
import type { Beat } from "../engine/story";
import { applyPronunciation, dictionaryFor } from "../../report/voice/pronunciation";
import { QuotaError, voiceId, voiceLine, type Alignment } from "../../report/voice/tts";
import type { VoiceMap } from "../video/timeline";

const PROJECT = "homepage";
/** A touch quicker than the report video: this one is a short promo-style recap. */
const SETTINGS = { speed: 1.15 };

/** Word-level speech rewrite (applied per caption word, so token counts stay comparable). */
export function speakWord(w: string): string {
  let out = w
    .replace(/llms\.txt/gi, "L L M S dot text")
    .replace(/\bhttps\b/g, "H T T P S")
    .replace(/\b(\d+)–(\d+)\b/g, "$1 to $2")
    // domains and file names: letters.letters -> "letters dot letters"
    .replace(/([a-z0-9-])\.([a-z]{2,})/gi, "$1 dot $2")
    .replace(/([a-z0-9-])\.([a-z]{2,})/gi, "$1 dot $2");
  out = applyPronunciation(out, dictionaryFor(PROJECT));
  return out;
}
export const speakLine = (text: string) => text.split(/\s+/).filter(Boolean).map(speakWord).join(" ");

/** Word start times (seconds) from ElevenLabs character timings. */
function spokenStarts(al: Alignment): number[] {
  const out: number[] = [];
  let inWord = false;
  al.characters.forEach((c, i) => { const sp = /\s/.test(c); if (!sp && !inWord) out.push(al.starts[i]); inWord = !sp; });
  return out;
}

/** Caption word starts (seconds) for a line, or null when the spoken words can't be matched. */
function captionStarts(text: string, al: Alignment): number[] | null {
  const disp = text.split(/\s+/).filter(Boolean);
  const counts = disp.map((w) => speakWord(w).trim().split(/\s+/).filter(Boolean).length);
  const starts = spokenStarts(al);
  if (counts.reduce((a, b) => a + b, 0) !== starts.length) return null;
  let k = 0;
  return disp.map((_, i) => { const t = starts[k]; k += counts[i]; return t; });
}

export interface VoiceOutcome { voice: VoiceMap; voiced: boolean; note: string; billed: number; cached: number; synced: number; lines: number }

/** Voice every line of the story. Out of credits / no key -> no voice (captions + music), never a failed video. */
export async function voiceStory(beats: Beat[], publicDir: string): Promise<VoiceOutcome> {
  const voice: VoiceMap = new Map();
  const all = beats.flatMap((b, si) => b.lines.map((text, li) => ({ si, li, text })));
  const vid = voiceId();
  if (!process.env.ELEVENLABS_API_KEY || !vid) return { voice, voiced: false, note: "no voice: ElevenLabs key or voice id not set", billed: 0, cached: 0, synced: 0, lines: all.length };
  const dir = path.join(publicDir, "homepage-v2", "voice");
  fs.mkdirSync(dir, { recursive: true });
  let billed = 0, cached = 0, synced = 0;
  try {
    for (const [i, l] of all.entries()) {
      const r = await voiceLine({ projectId: PROJECT, voiceId: vid, text: speakLine(l.text), previous: all[i - 1] ? speakLine(all[i - 1].text) : undefined, next: all[i + 1] ? speakLine(all[i + 1].text) : undefined, settings: SETTINGS }, dir);
      billed += r.characters; if (r.cached) cached++;
      const al = JSON.parse(fs.readFileSync(r.alignmentFile, "utf8")) as Alignment;
      const seconds = Math.max(0.5, ...al.ends) + 0.05;
      const words = captionStarts(l.text, al);
      if (words) synced++;
      voice.set(`${l.si}:${l.li}`, { file: path.relative(publicDir, r.file).replace(/\\/g, "/"), seconds, words: words ?? undefined });
    }
  } catch (e) {
    if (!(e instanceof QuotaError)) throw e;
    return { voice: new Map(), voiced: false, note: `no voice: ${e.message}`, billed, cached, synced: 0, lines: all.length };
  }
  return { voice, voiced: true, note: "voiced", billed, cached, synced, lines: all.length };
}
