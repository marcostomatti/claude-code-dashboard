/**
 * ioredis wrapper — gracefully falls back to in-memory no-ops if Redis is unavailable.
 */
const Redis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

let client = null;
let available = false;

function createClient() {
  const r = new Redis(REDIS_URL, {
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => {
      if (times >= 3) return null; // stop retrying
      return Math.min(times * 500, 2000);
    },
  });

  r.on('ready', () => {
    available = true;
    console.log('  ✓ Redis connected:', REDIS_URL);
  });
  r.on('error', (err) => {
    if (available) console.warn('  ⚠ Redis error:', err.message);
    available = false;
  });
  r.on('close', () => { available = false; });

  r.connect().catch(() => {/* handled by error handler */});
  return r;
}

client = createClient();

/**
 * Fire-and-forget pipeline — never blocks the caller.
 * fn receives the pipeline instance, call .exec() inside fn or return it.
 */
function pipeline(fn) {
  if (!available) return;
  try {
    const p = client.pipeline();
    fn(p);
    p.exec().catch((e) => console.warn('Redis pipeline error:', e.message));
  } catch (e) {
    console.warn('Redis pipeline setup error:', e.message);
  }
}

async function getCounters(runId) {
  if (!available) return null;
  try {
    const p = client.pipeline();
    p.get(`dash:${runId}:total`);
    p.scard(`dash:${runId}:sessions`);
    p.scard(`dash:${runId}:agents`);
    p.get(`dash:${runId}:errors`);
    p.get(`dash:${runId}:startTime`);
    const results = await p.exec();
    return {
      total:     parseInt(results[0][1] || '0', 10),
      sessions:  parseInt(results[1][1] || '0', 10),
      agents:    parseInt(results[2][1] || '0', 10),
      errors:    parseInt(results[3][1] || '0', 10),
      startTime: parseInt(results[4][1] || String(Date.now()), 10),
    };
  } catch (e) {
    console.warn('Redis getCounters error:', e.message);
    return null;
  }
}

async function resetCounters(runId) {
  if (!available) return;
  try {
    const keys = await client.keys(`dash:${runId}:*`);
    if (keys.length) await client.del(...keys);
  } catch (e) {
    console.warn('Redis resetCounters error:', e.message);
  }
}

async function initRun(runId) {
  if (!available) return;
  try {
    await client.set(`dash:${runId}:startTime`, String(Date.now()));
  } catch (e) {
    console.warn('Redis initRun error:', e.message);
  }
}

module.exports = { pipeline, getCounters, resetCounters, initRun };
