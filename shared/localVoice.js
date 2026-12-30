const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const PUBLIC = path.resolve(__dirname, '..', 'public');

/** Stand-in voice, one clip per line, cached by text. Throws unless LOCAL_TTS_FALLBACK=windows (see AudioService.localVoiceOrThrow). */
module.exports = (audioService) => async (text) => {
  const hash = crypto.createHash('sha1').update(`${process.env.LOCAL_TTS_VOICE}|${text}`).digest('hex').slice(0, 16);
  const file = `full-audit-v2/voice/${hash}.local.mp3`;
  const abs = path.join(PUBLIC, file);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  if (!fs.existsSync(abs)) fs.writeFileSync(abs, audioService.localVoiceOrThrow(text, new Error('ElevenLabs unavailable')));
  // Not audioService.getAudioDuration: it only looks in public/cache/audio and guesses otherwise.
  const seconds = Number(execFileSync(audioService.getFfprobePath(), ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', abs], { encoding: 'utf8' }).trim());
  return { file, seconds };
};
