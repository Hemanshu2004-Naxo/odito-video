/**
 * Node entry for the weekly tasks video v2 (processors/weeklyTasksProcessor.js bundles it to CommonJS with esbuild).
 * snapshot -> story -> voice per line (ElevenLabs, cached by text; out of credits -> captions + music only) -> render props for
 * the HomepageAuditV2 composition, with the synthesized music bed and sound effects written into public/.
 */
import fs from "node:fs";
import path from "node:path";
import { synthPromoMusic, synthSfx } from "../report/promo/audio";
import { buildTimeline, FPS, type HomepageVideoProps, type VoiceMap } from "../homepage-v2/video/timeline";
import { voiceStory } from "../homepage-v2/voice/voice";
import { buildWeeklyStory, type WeeklySnapshot } from "./story";

export { buildWeeklyStory } from "./story";

export interface PreparedWeeklyRender {
  props: HomepageVideoProps;
  summary: { domain: string; tasks: number; seconds: number; beats: string[]; voice: string; lines: { scene: number; line: number; text: string }[] };
}

/**
 * @param voiceMap optional ready-made voice (`${scene}:${line}` -> public path + seconds); skips ElevenLabs.
 */
export async function prepareWeeklyRender(opts: { snapshot: WeeklySnapshot; publicDir: string; voice?: boolean; voiceMap?: VoiceMap }): Promise<PreparedWeeklyRender> {
  const { snapshot, publicDir } = opts;
  synthSfx(path.join(publicDir, "report/sfx")); // only writes missing files
  const story = buildWeeklyStory(snapshot);
  let voice: VoiceMap = new Map();
  let note = "no voice: turned off";
  if (opts.voiceMap) { voice = opts.voiceMap; note = "voiced (supplied)"; }
  else if (opts.voice !== false) { const vo = await voiceStory(story.beats, publicDir); voice = vo.voice; note = vo.note; }

  const { scenes, total, sfx } = buildTimeline(story.beats, voice);
  const secs = Math.ceil(total / FPS);
  const musicName = `homepage-120bpm-${secs}s.wav`;
  const musicFile = path.join(publicDir, "report/music", musicName);
  fs.mkdirSync(path.dirname(musicFile), { recursive: true });
  if (!fs.existsSync(musicFile)) synthPromoMusic(total / FPS, musicFile);

  const props: HomepageVideoProps = { scenes, total, sfx, domain: story.domain, music: `report/music/${musicName}` };
  return {
    props,
    summary: {
      domain: story.domain, tasks: story.tasks.length, seconds: +(total / FPS).toFixed(1), beats: story.beats.map((b) => b.kind), voice: note,
      lines: story.beats.flatMap((b, si) => b.lines.map((text, li) => ({ scene: si, line: li, text }))),
    },
  };
}
