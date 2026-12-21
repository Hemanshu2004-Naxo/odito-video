/**
 * Shared-secret authentication between the Node backend and this worker.
 * WORKER_SHARED_SECRET holds the same value in odito_backend, python_workers and video.
 * Without a usable secret the worker refuses every job (503): there is no "allow when unset" fallback.
 */
const crypto = require('crypto');

const WORKER_SECRET_HEADER = 'x-worker-secret';
const MIN_WORKER_SECRET_LENGTH = 32;

const digest = (value) => crypto.createHash('sha256').update(value, 'utf8').digest();

function getWorkerSecret() {
  const secret = (process.env.WORKER_SHARED_SECRET || '').trim();
  return secret.length >= MIN_WORKER_SECRET_LENGTH ? secret : null;
}

/** Headers for callbacks to the backend. Never send these to any other host. */
function workerAuthHeaders() {
  const secret = getWorkerSecret();
  return secret ? { [WORKER_SECRET_HEADER]: secret } : {};
}

function requireWorkerAuth(req, res, next) {
  const expected = getWorkerSecret();
  if (!expected) {
    console.error(`[WORKER_AUTH] WORKER_SHARED_SECRET is missing or shorter than ${MIN_WORKER_SECRET_LENGTH} characters; request refused.`);
    return res.status(503).json({ success: false, message: 'Worker authentication is not configured' });
  }
  const presented = req.get(WORKER_SECRET_HEADER);
  if (!presented || !crypto.timingSafeEqual(digest(presented), digest(expected))) {
    return res.status(401).json({ success: false, message: 'Worker authentication failed' });
  }
  return next();
}

module.exports = { WORKER_SECRET_HEADER, MIN_WORKER_SECRET_LENGTH, getWorkerSecret, workerAuthHeaders, requireWorkerAuth };
