/**
 * Pronunciation dictionary, applied to EVERY voice generation (voice/tts.ts) after the script is built.
 *
 * Alias rules (whole word, case-sensitive): the text sent to ElevenLabs is rewritten, the subtitles are not.
 * This is the same thing an ElevenLabs "alias" dictionary does, kept in code because the API key has no
 * pronunciation-dictionary permission, and because it works with every model and is part of the cache hash.
 *
 * GLOBAL holds odito's own terms; PROJECT adds brand names and domains per project id. The project's own name and
 * domain are already spoken via meta.pronunciation; list them here too only if the script writes them elsewhere.
 */

export type Dictionary = Record<string, string>;

export const GLOBAL: Dictionary = {
  odito: "oh-DEE-toh",
  Odito: "oh-DEE-toh",
  AEO: "A E O",
  AISO: "A I S O",
  GEO: "G E O",
  SEO: "S E O",
};

/** Per project id: brand names, competitor domains, local place names. */
export const PROJECT: Record<string, Dictionary> = {
  // ASG Eye Hospital
  "6aead30617ce00c7ebf6c954": { ASG: "A S G", "dragarwal dot com": "Doctor Agarwal's", "dragarwal.com": "Doctor Agarwal's", dragarwal: "Doctor Agarwal's" },
  // Sapphire Digital Agency
  "6aa3a38adb695a5c7765ca61": { seoservices: "S E O services" },
};

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function dictionaryFor(projectId: string): Dictionary {
  return { ...GLOBAL, ...(PROJECT[projectId] ?? {}) };
}

/** Rewrites spoken text with the dictionary; longest terms first so "AISO" wins over a shorter overlap. */
export function applyPronunciation(text: string, dict: Dictionary): string {
  let out = text;
  for (const term of Object.keys(dict).sort((a, b) => b.length - a.length)) {
    out = out.replace(new RegExp(`(?<![\\w-])${esc(term)}(?![\\w-])`, "g"), dict[term]);
  }
  return out;
}
