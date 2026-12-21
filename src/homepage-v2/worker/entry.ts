/**
 * Node entry used by the video worker (processors/homepageAuditProcessor.js bundles this to CommonJS with esbuild),
 * and by the preview CLI. snapshot -> story -> ElevenLabs voice (cached, optional) -> render props,
 * with the synthesized music bed and sound effects written into public/.
 */
import fs from "node:fs";
import path from "node:path";
import { synthPromoMusic, synthSfx } from "../../report/promo/audio";
import { buildStory } from "../engine/story";
import { homepageVideoProps } from "../video/props";
import { FPS, type HomepageVideoProps } from "../video/timeline";
import { voiceStory, type VoiceOutcome } from "../voice/voice";

export interface PreparedRender {
  props: HomepageVideoProps;
  summary: { domain: string; score: number; seconds: number; beats: string[]; voice: Omit<VoiceOutcome, "voice"> };
}

export async function prepareHomepageRender(opts: { snapshot: unknown; auditId: string; publicDir: string; voice?: boolean; watermark?: string }): Promise<PreparedRender> {
  const { snapshot, auditId, publicDir } = opts;
  synthSfx(path.join(publicDir, "report/sfx")); // only writes missing files
  const story = buildStory(snapshot, auditId);
  const vo: VoiceOutcome = opts.voice === false
    ? { voice: new Map(), voiced: false, note: "no voice: turned off", billed: 0, cached: 0, synced: 0, lines: 0 }
    : await voiceStory(story.beats, publicDir);
  const draft = homepageVideoProps(snapshot, auditId, { voice: vo.voice });
  const secs = Math.ceil(draft.total / FPS);
  const musicName = `homepage-120bpm-${secs}s.wav`;
  const musicFile = path.join(publicDir, "report/music", musicName);
  fs.mkdirSync(path.dirname(musicFile), { recursive: true });
  if (!fs.existsSync(musicFile)) synthPromoMusic(draft.total / FPS, musicFile);
  const props: HomepageVideoProps = { ...draft, music: `report/music/${musicName}`, ...(opts.watermark ? { watermark: opts.watermark } : {}) };
  const { voice: _v, ...voiceInfo } = vo;
  return { props, summary: { domain: story.domain, score: story.score, seconds: +(props.total / FPS).toFixed(1), beats: story.beats.map((b) => b.kind), voice: voiceInfo } };
}
