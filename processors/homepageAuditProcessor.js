const fs = require('fs');
const path = require('path');
const jobService = require('../shared/jobService');
const renderService = require('../shared/renderService');

/**
 * Homepage Audit Video Processor (v2) — HOMEPAGE_AUDIT jobs.
 *
 * Source of truth: job.auditSnapshot (HomepageAudit.snapshot, sent by the backend). Never fetches live data.
 * snapshot -> story (src/homepage-v2/engine) -> timed scenes -> HomepageAuditV2 composition.
 * Script rules: video/HOMEPAGE_VIDEO_V2_SCRIPT.md (every area is NO DATA / POOR / OKAY / GOOD; missing data is said, never shown as 0).
 * Sound: ElevenLabs voice per script line (cached by text in public/homepage-v2/voice; HOMEPAGE_VIDEO_VOICE=off to skip),
 * synthesized music ducked under the voice, sound effects, word captions synced to the voice.
 * Out of ElevenLabs characters -> the video still renders, with captions + music only.
 *
 * Result shape is unchanged from v1 (videoUrl = <backendUrl>/videos/<auditId>-<jobId>.mp4), so backend and frontend need no change.
 */

const COMPOSITION_ID = 'HomepageAuditV2';
const MAX_RETRIES = 2;
const VIDEO_ROOT = path.resolve(__dirname, '..');

/** The story engine is TypeScript: bundle it once per worker process into CommonJS and load it. */
let engine = null;
function loadEngine() {
  if (engine) return engine;
  const out = path.join(VIDEO_ROOT, 'node_modules', '.cache', 'homepage-v2', 'worker.cjs');
  require('esbuild').buildSync({
    entryPoints: [path.join(VIDEO_ROOT, 'src', 'homepage-v2', 'worker', 'entry.ts')],
    outfile: out, bundle: true, format: 'cjs', platform: 'node', packages: 'external', logLevel: 'warning', loader: { '.json': 'json' },
  });
  delete require.cache[require.resolve(out)];
  engine = require(out);
  return engine;
}

/**
 * Entry point — called by worker.js router.
 * @param {Object} job - { jobId, auditId, auditSnapshot }
 * @param {Object} services - { config: { backendUrl, backendPublicPath } }
 */
async function process(job, services) {
  const { jobId, auditId, auditSnapshot } = job;
  const { config } = services;
  console.log(`[HOMEPAGE_AUDIT_PROCESSOR] Job received | jobId=${jobId} | auditId=${auditId}`);

  if (!auditId || typeof auditId !== 'string' || auditId.trim().length === 0) {
    await jobService.updateJobStatus(config.backendUrl, jobId, 'failed', { error: { message: 'Valid auditId is required for HOMEPAGE_AUDIT jobs' } });
    return;
  }
  if (!auditSnapshot || typeof auditSnapshot !== 'object') {
    await jobService.updateJobStatus(config.backendUrl, jobId, 'failed', { error: { message: 'auditSnapshot is required for HOMEPAGE_AUDIT jobs' } });
    return;
  }

  const safeJobId = jobId.toString().replace(/[^a-zA-Z0-9-_]/g, '');
  const safeAuditId = auditId.toString().replace(/[^a-zA-Z0-9-_]/g, '');
  await processWithRetry(safeJobId, safeAuditId, auditSnapshot, config);
}

async function processWithRetry(jobId, auditId, snapshot, config) {
  const startedAt = Date.now();
  let retryCount = 0;
  while (retryCount <= MAX_RETRIES) {
    try {
      await jobService.updateJobStatus(config.backendUrl, jobId, 'processing', { progress: 10, currentStep: 'Writing the video script', retryCount, timestamp: new Date() });

      await jobService.updateJobStatus(config.backendUrl, jobId, 'processing', { progress: 15, currentStep: 'Recording the voice-over' });
      const voice = (globalThis.process.env.HOMEPAGE_VIDEO_VOICE || 'on').toLowerCase() !== 'off';
      const { props, summary } = await loadEngine().prepareHomepageRender({ snapshot, auditId, publicDir: path.join(VIDEO_ROOT, 'public'), voice });
      console.log(`[HOMEPAGE_AUDIT_PROCESSOR] Story | ${summary.domain} | score=${summary.score} | ${summary.seconds}s | ${summary.beats.join(' > ')} | ${summary.voice.note} | billed=${summary.voice.billed} cached=${summary.voice.cached}/${summary.voice.lines}`);

      await jobService.updateJobStatus(config.backendUrl, jobId, 'processing', { progress: 30, currentStep: 'Rendering video' });
      // Live progress: 30% -> 94% as Remotion renders and encodes frames. Sent at most every 3 points so the backend is not flooded,
      // one update at a time (a slow backend never piles up requests).
      let sent = 30, sending = false;
      const onProgress = ({ rendered, total, fraction }) => {
        const pct = Math.min(94, 30 + Math.floor(fraction * 64));
        if (pct < sent + 3 || sending) return;
        sending = true; sent = pct;
        jobService.updateJobStatus(config.backendUrl, jobId, 'processing', { progress: pct, currentStep: `Rendering video (${rendered}/${total} frames)` })
          .catch(() => {}).finally(() => { sending = false; });
      };
      const videoPath = await renderService.renderProps(auditId, jobId, props, COMPOSITION_ID, config, onProgress);
      const videoFileName = path.basename(videoPath);

      await jobService.updateJobStatus(config.backendUrl, jobId, 'processing', { progress: 95, currentStep: 'Finalizing video' });
      const resultData = {
        videoUrl: `${config.backendUrl}/videos/${videoFileName}`,
        videoFileName,
        processingTime: Date.now() - startedAt, // ms, retries included
        durationSeconds: summary.seconds,
        voiced: summary.voice.voiced,
        scenes: summary.beats,
        auditId,
        compositionId: COMPOSITION_ID,
      };
      await jobService.updateJobStatus(config.backendUrl, jobId, 'completed', { progress: 100, currentStep: 'Completed', result_data: resultData });
      console.log(`[HOMEPAGE_AUDIT_PROCESSOR] Job completed | jobId=${jobId} | ${fs.statSync(videoPath).size} bytes`);
      return;
    } catch (error) {
      console.error(`[HOMEPAGE_AUDIT_PROCESSOR] Attempt ${retryCount + 1} failed | jobId=${jobId}:`, error);
      retryCount++;
      if (jobService.shouldRetryJob(error, retryCount, MAX_RETRIES) && retryCount <= MAX_RETRIES) {
        const delay = Math.min(5000 * Math.pow(2, retryCount - 1), 30000);
        await jobService.updateJobStatus(config.backendUrl, jobId, 'retrying', { error: error.message, retryCount, maxRetries: MAX_RETRIES });
        await jobService.sleep(delay);
      } else {
        await jobService.updateJobStatus(config.backendUrl, jobId, 'failed', { error: { message: error.message, timestamp: new Date(), retryCount, finalAttempt: true } });
        return;
      }
    }
  }
}

module.exports = { process };
