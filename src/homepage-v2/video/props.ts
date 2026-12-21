/** Snapshot -> render props for HomepageAuditV2 (pure; the worker adds music and voice paths). */
import { buildStory } from "../engine/story";
import { buildTimeline, type HomepageVideoProps, type VoiceMap } from "./timeline";

export function homepageVideoProps(snapshot: unknown, auditId: string, opts: { music?: string; voice?: VoiceMap; watermark?: string } = {}): HomepageVideoProps {
  const story = buildStory(snapshot, auditId);
  const { scenes, total, sfx } = buildTimeline(story.beats, opts.voice);
  return { scenes, total, sfx, domain: story.domain, music: opts.music, watermark: opts.watermark };
}
