const fs = require('fs');
const path = require('path');
const jobService = require('../shared/jobService');
const renderService = require('../shared/renderService');

/**
 * Weekly Tasks Video Processor (v2) — WEEKLY_TASKS jobs (backend job type WEEKLY_VIDEO_GENERATION).
 *
 * Source of truth: job.weeklySnapshot, built by the backend from the board the user sees (every task: to do, carried over,
 * done, skipped/snoozed). Never fetches live data.
 * snapshot -> story (src/weekly-v2) -> timed scenes -> HomepageAuditV2 composition, so the weekly video has the same look and
 * sound as the homepage audit video: scenes, transitions, music, sound effects, word captions, one voice line per caption line.
 * Voice: ElevenLabs, cached by text (WEEKLY_VIDEO_VOICE=off to skip). Out of credits -> the video still renders, captions + music.
 */

const COMPOSITION_ID = 'HomepageAuditV2';
const MAX_RETRIES = 1;
const VIDEO_ROOT = path.resolve(__dirname, '..');

/** The story engine is TypeScript: bundle it once per worker process into CommonJS and load it. */
let engine = null;
function loadEngine() {
  if (engine) return engine;
  const out = path.join(VIDEO_ROOT, 'node_modules', '.cache', 'weekly-v2', 'worker.cjs');
  require('esbuild').buildSync({
    entryPoints: [path.join(VIDEO_ROOT, 'src', 'weekly-v2', 'entry.ts')],
    outfile: out, bundle: true, format: 'cjs', platform: 'node', packages: 'external', logLevel: 'warning', loader: { '.json': 'json' },
  });
  delete require.cache[require.resolve(out)];
  engine = require(out);
  return engine;
}

async function process(job, services) {
  const { jobId, planId, weeklySnapshot } = job;
  const { config } = services;
  console.log(`[WEEKLY_TASKS_PROCESSOR] Job received | jobId=${jobId} | planId=${planId}`);

  if (!planId || typeof planId !== 'string' || !planId.trim()) {
    await jobService.updateJobStatus(config.backendUrl, jobId, 'failed', { error: { message: 'Valid planId is required for WEEKLY_TASKS jobs' } });
    return;
  }
  if (!weeklySnapshot || typeof weeklySnapshot !== 'object' || !Array.isArray(weeklySnapshot.tasks)) {
    await jobService.updateJobStatus(config.backendUrl, jobId, 'failed', { error: { message: 'weeklySnapshot with tasks[] is required for WEEKLY_TASKS jobs' } });
    return;
  }

  const safeJobId = jobId.toString().replace(/[^a-zA-Z0-9-_]/g, '');
  const safePlanId = planId.toString().replace(/[^a-zA-Z0-9-_]/g, '');
  await processWithRetry(safeJobId, safePlanId, weeklySnapshot, config);
}

async function processWithRetry(jobId, planId, snapshot, config) {
  const update = (status, data) => jobService.updateJobStatus(config.backendUrl, jobId, status, data);
  let retryCount = 0;
  while (retryCount <= MAX_RETRIES) {
    try {
      await update('processing', { progress: 10, currentStep: 'Writing the script', retryCount, timestamp: new Date() });
      await update('processing', { progress: 15, currentStep: 'Recording the voice-over' });
      const voice = (globalThis.process.env.WEEKLY_VIDEO_VOICE || 'on').toLowerCase() !== 'off';
      const { props, summary } = await loadEngine().prepareWeeklyRender({ snapshot, publicDir: path.join(VIDEO_ROOT, 'public'), voice });
      console.log(`[WEEKLY_TASKS_PROCESSOR] Story | ${summary.domain} | ${summary.tasks} tasks | ${summary.seconds}s | ${summary.beats.join(' > ')} | ${summary.voice}`);

      await update('processing', { progress: 30, currentStep: 'Rendering video' });
      let sent = 30, sending = false;
      const onProgress = ({ rendered, total, fraction }) => {
        const pct = Math.min(94, 30 + Math.floor(fraction * 64));
        if (pct < sent + 3 || sending) return;
        sending = true; sent = pct;
        update('processing', { progress: pct, currentStep: `Rendering video (${rendered}/${total} frames)` })
          .catch(() => {}).finally(() => { sending = false; });
      };
      const videoPath = await renderService.renderProps(`weekly-${planId}`, jobId, props, COMPOSITION_ID, config, onProgress);
      const videoFileName = path.basename(videoPath);

      await update('processing', { progress: 95, currentStep: 'Finalizing video' });
      const resultData = {
        videoUrl: `${config.backendUrl}/videos/${videoFileName}`,
        videoFileName,
        planId,
        weekKey: snapshot.weekKey || null,
        tasksCovered: summary.tasks,
        durationSeconds: Math.round(summary.seconds),
        voiced: !/^no voice/.test(summary.voice),
        scenes: summary.beats,
        compositionId: COMPOSITION_ID,
        processingTime: Date.now(),
      };
      await update('completed', { progress: 100, currentStep: 'Completed', result_data: resultData });
      console.log(`[WEEKLY_TASKS_PROCESSOR] Job completed | jobId=${jobId} | ${fs.statSync(videoPath).size} bytes`);
      return;
    } catch (error) {
      console.error(`[WEEKLY_TASKS_PROCESSOR] Attempt ${retryCount + 1} failed | jobId=${jobId}:`, error);
      retryCount++;
      if (jobService.shouldRetryJob(error, retryCount, MAX_RETRIES) && retryCount <= MAX_RETRIES) {
        await update('retrying', { error: error.message, retryCount, maxRetries: MAX_RETRIES });
        await jobService.sleep(5000 * retryCount);
      } else {
        await update('failed', { error: { message: error.message, timestamp: new Date(), retryCount, finalAttempt: true } });
        return;
      }
    }
  }
}

module.exports = { process };
