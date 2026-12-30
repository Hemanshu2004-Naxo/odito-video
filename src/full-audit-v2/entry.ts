/** Node entry: slides -> story -> voice -> render props for the HomepageAuditV2 composition (same steps as weekly-v2/entry.ts). */
import fs from "node:fs";
import path from "node:path";
import { synthPromoMusic, synthSfx } from "../report/promo/audio";
import { buildTimeline, FPS, type HomepageVideoProps, type VoiceMap } from "../homepage-v2/video/timeline";
import { speakLine, voiceStory } from "../homepage-v2/voice/voice";
import { buildFullAuditStory, type Slide } from "./story";

/** localVoice: stand-in when ElevenLabs is unavailable; returns a path inside publicDir and its length. */
export async function prepareFullAuditRender(opts: { slides: Slide[]; publicDir: string; localVoice?: (text: string) => Promise<{ file: string; seconds: number }> }) {
  const { slides, publicDir } = opts;
  synthSfx(path.join(publicDir, "report/sfx"));
  const story = buildFullAuditStory(slides);
  let voice: VoiceMap = new Map(), note: string;
  try { const vo = await voiceStory(story.beats, publicDir); voice = vo.voice; note = vo.note; }
  catch (e) { note = `no voice: ${(e as Error).message}`; }
  if (!voice.size && opts.localVoice) {
    try {
      const local: VoiceMap = new Map();
      for (const [si, b] of story.beats.entries()) for (const [li, text] of b.lines.entries()) local.set(`${si}:${li}`, await opts.localVoice(speakLine(text)));
      voice = local; note = `local voice (${note})`;
    } catch { /* no stand-in voice either: captions + music, never a failed video */ }
  }
  const { scenes, total, sfx } = buildTimeline(story.beats, voice);
  const music = `report/music/homepage-120bpm-${Math.ceil(total / FPS)}s.wav`;
  const musicFile = path.join(publicDir, music);
  fs.mkdirSync(path.dirname(musicFile), { recursive: true });
  if (!fs.existsSync(musicFile)) synthPromoMusic(total / FPS, musicFile);
  const props: HomepageVideoProps = { scenes, total, sfx, domain: story.domain, music };
  return { props, summary: { seconds: +(total / FPS).toFixed(1), voice: note, scenes: scenes.map((s) => ({ kind: s.beat.kind, start: s.start, dur: s.dur, lines: s.beat.lines })) } };
}
