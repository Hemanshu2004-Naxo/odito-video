/**
 * Report video props + timeline. Pure (no Node, no browser APIs): used by the CLI to write props and by the
 * Remotion composition (calculateMetadata) to lay the scenes out.
 *
 * Scene length = its voice audio + LEAD + HOLD (owner: "voice audio length + minimum hold"), never shorter than the
 * scene's own minimum (FixList 10 s). Without voice, the audio length is the 145-wpm estimate.
 */
import type { MetricKey, ProjectReportData } from "../data/types";
import type { ChapterId, HookSide } from "../story/engine";
import type { Topic } from "../story/topics";

export const FPS = 30;
/** Frames before the voice starts in each scene (the scene settles first). */
export const LEAD = 8;
/** Minimum hold after the voice ends, in seconds. */
export const HOLD = 0.8;
export const END_CARD_SECONDS = 4.5;
export const SCENE_MIN_SECONDS: Partial<Record<ChapterId, number>> = { quickWins: 10 };

export type Format = "16x9" | "9x16";
export const SIZE: Record<Format, { width: number; height: number }> = { "16x9": { width: 1920, height: 1080 }, "9x16": { width: 1080, height: 1920 } };

/** One subtitle cue, seconds from the start of the scene's voice. */
export interface Cue { text: string; start: number; end: number }

export interface SceneSpec {
  id: ChapterId;
  scene: string;
  /** Seconds of voice (measured), or the 145-wpm estimate when there is no voice. */
  audioSeconds: number;
  /** Path under public/ (staticFile), absent without voice. */
  audio?: string;
  cues: Cue[];
  labels: string[];
  items?: string[];
  hook?: { win: HookSide | null; problem: HookSide | null };
  /** Cue timing came from ElevenLabs character timestamps (true) or was estimated by word count (false). */
  synced: boolean;
}

export interface ReportProps {
  [key: string]: unknown;
  format: Format;
  data: ProjectReportData;
  topics: Topic[];
  scenes: SceneSpec[];
  voiced: boolean;
  /** Path under public/ of the synthesized music bed, absent = silent. */
  music?: string;
  watermark: boolean;
}

export interface Placed extends SceneSpec { from: number; durationInFrames: number; voiceFrom: number; voiceTo: number }

export function timeline(p: Pick<ReportProps, "scenes">): { placed: Placed[]; endFrom: number; total: number } {
  let at = 0;
  const placed: Placed[] = p.scenes.map((s) => {
    const min = Math.ceil((SCENE_MIN_SECONDS[s.id] ?? 0) * FPS);
    const dur = Math.max(min, LEAD + Math.ceil((s.audioSeconds + HOLD) * FPS));
    const pl = { ...s, from: at, durationInFrames: dur, voiceFrom: at + LEAD, voiceTo: at + LEAD + Math.ceil(s.audioSeconds * FPS) };
    at += dur;
    return pl;
  });
  const endFrom = at;
  return { placed, endFrom, total: endFrom + Math.round(END_CARD_SECONDS * FPS) };
}

/** Metric lookup helper for scenes: only "ok" metrics carry a value. */
export const metricOf = (d: ProjectReportData, k: MetricKey | null | undefined) => (k ? d.metrics[k] : undefined);
