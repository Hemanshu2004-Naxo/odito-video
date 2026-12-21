/**
 * ElevenLabs voice generation for the report video (Node only, never imported by Remotion scenes).
 *  - every line goes through the project's pronunciation dictionary
 *  - ⟨pause⟩ markers become <break> tags
 *  - cached by sha1(voice | model | settings | final text): an unchanged line is never paid for twice
 * Needs ELEVENLABS_API_KEY in video/.env (read, never written).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { PAUSE } from "../script/speak";
import { applyPronunciation, dictionaryFor } from "./pronunciation";

export const MODEL = "eleven_multilingual_v2";
/** The ONE voice setting for every report video. Switch voices by changing ELEVENLABS_VOICE_ID (or REPORT_VOICE_ID
 *  to override for the report only). */
export const voiceId = () => process.env.REPORT_VOICE_ID || process.env.ELEVENLABS_VOICE_ID || "";
/** Calm and clear, a little under normal speed (owner: "not too fast"). */
export const SETTINGS = { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true, speed: 0.95 };
export const PAUSE_SECONDS = 0.7;

export interface VoiceRequest { projectId: string; voiceId: string; text: string; previous?: string; next?: string; settings?: Partial<typeof SETTINGS> }
export interface Alignment { characters: string[]; starts: number[]; ends: number[] }
export interface VoiceResult { file: string; alignmentFile: string; cached: boolean; sentText: string; characters: number }

/** Thrown when the account has no characters left: the caller renders that project without voice. */
export class QuotaError extends Error {}

/** The exact text ElevenLabs receives. */
export function toSpeech(projectId: string, say: string): string {
  return applyPronunciation(say, dictionaryFor(projectId))
    .split(PAUSE).map((x) => x.trim()).filter(Boolean).join(` <break time="${PAUSE_SECONDS}s" /> `)
    .replace(/\s+/g, " ").trim();
}

export function cacheName(req: VoiceRequest): string {
  const sent = toSpeech(req.projectId, req.text);
  return crypto.createHash("sha1").update(`${req.voiceId}|${MODEL}|${JSON.stringify({ ...SETTINGS, ...req.settings })}|${sent}`).digest("hex").slice(0, 16);
}

/** One line → mp3 + character timings (with-timestamps endpoint, same price as plain TTS). Cached by text hash. */
export async function voiceLine(req: VoiceRequest, outDir: string): Promise<VoiceResult> {
  const sentText = toSpeech(req.projectId, req.text);
  const hash = cacheName(req);
  const file = path.join(outDir, `${hash}.mp3`), alignmentFile = path.join(outDir, `${hash}.json`);
  if (fs.existsSync(file) && fs.existsSync(alignmentFile)) return { file, alignmentFile, cached: true, sentText, characters: 0 };
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY is not set in video/.env");
  if (!req.voiceId) throw new Error("ELEVENLABS_VOICE_ID is not set in video/.env");
  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${req.voiceId}/with-timestamps?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: sentText, model_id: MODEL, voice_settings: { ...SETTINGS, ...req.settings },
      previous_text: req.previous ? toSpeech(req.projectId, req.previous) : undefined,
      next_text: req.next ? toSpeech(req.projectId, req.next) : undefined,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    if (/quota_exceeded|insufficient|credits/i.test(body)) throw new QuotaError(`ElevenLabs: out of characters (${res.status})`);
    throw new Error(`ElevenLabs ${res.status} for voice ${req.voiceId}: ${body.slice(0, 300)}`);
  }
  const j = (await res.json()) as { audio_base64: string; alignment?: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] } };
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(file, Buffer.from(j.audio_base64, "base64"));
  const a = j.alignment;
  const al: Alignment = a ? { characters: a.characters, starts: a.character_start_times_seconds, ends: a.character_end_times_seconds } : { characters: [], starts: [], ends: [] };
  fs.writeFileSync(alignmentFile, JSON.stringify(al));
  const billed = Number(res.headers.get("character-cost") ?? res.headers.get("x-character-count") ?? sentText.length);
  return { file, alignmentFile, cached: false, sentText, characters: Number.isFinite(billed) ? billed : sentText.length };
}
