/**
 * Claude Code Activity Dashboard — Express backend
 * Receives hook events, streams them via SSE, syncs counters to Redis.
 * Token usage is parsed from transcript JSONL files (no API key needed).
 */
'use strict';

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { EventEmitter } = require('events');
const redis = require('./redis');

const PORT = process.env.PORT || 4242;
const IS_PROD = process.env.NODE_ENV === 'production';
const MAX_EVENTS = 500;

// ── Run identity (refreshed on /api/reset) ───────────────────────
let runId = crypto.randomUUID();

// ── Event bus ────────────────────────────────────────────────────
const bus = new EventEmitter();
bus.setMaxListeners(200);

// ── Token usage: hardcoded pricing (USD per 1M tokens) ──────────
// No API key needed — prices are public and static.
const MODEL_PRICING = {
  'claude-opus-4-6': { input: 15.00, output: 75.00, cacheWrite: 18.75, cacheRead: 1.50 },
  'claude-opus-4-5': { input: 15.00, output: 75.00, cacheWrite: 18.75, cacheRead: 1.50 },
  'claude-opus-4': { input: 15.00, output: 75.00, cacheWrite: 18.75, cacheRead: 1.50 },
  'claude-sonnet-4-6': { input: 3.00, output: 15.00, cacheWrite: 3.75, cacheRead: 0.30 },
  'claude-sonnet-4-5': { input: 3.00, output: 15.00, cacheWrite: 3.75, cacheRead: 0.30 },
  'claude-sonnet-4': { input: 3.00, output: 15.00, cacheWrite: 3.75, cacheRead: 0.30 },
  'claude-3-5-sonnet': { input: 3.00, output: 15.00, cacheWrite: 3.75, cacheRead: 0.30 },
  'claude-haiku-4-6': { input: 0.80, output: 4.00, cacheWrite: 1.00, cacheRead: 0.08 },
  'claude-haiku-4-5': { input: 0.80, output: 4.00, cacheWrite: 1.00, cacheRead: 0.08 },
  'claude-3-5-haiku': { input: 0.80, output: 4.00, cacheWrite: 1.00, cacheRead: 0.08 },
};
const DEFAULT_PRICING = { input: 3.00, output: 15.00, cacheWrite: 3.75, cacheRead: 0.30 };

function getPricing(model) {
  if (!model) return DEFAULT_PRICING;
  // Try longest prefix match
  const key = Object.keys(MODEL_PRICING).find((k) => model.startsWith(k));
  return MODEL_PRICING[key] ?? DEFAULT_PRICING;
}

function calcCostUSD(usage, model) {
  const p = getPricing(model);
  return (
    (usage.inputTokens / 1_000_000) * p.input +
    (usage.outputTokens / 1_000_000) * p.output +
    (usage.cacheWriteTokens / 1_000_000) * p.cacheWrite +
    (usage.cacheReadTokens / 1_000_000) * p.cacheRead
  );
}

// ── Token state ──────────────────────────────────────────────────
function emptyTokens() {
  return { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, costUSD: 0 };
}

const tokenState = {
  totals: emptyTokens(),
  bySession: {},      // sessionId → { tokens, model, costUSD, thinkingBlocks }
  lastModel: null,    // most recently seen model identifier
  thinkingBlocks: 0,  // total thinking blocks detected across all sessions
  serviceTier: null,  // last seen service_tier ("standard" | "priority" | …)
};

// Throttle transcript reads: max once per session per 3s
const transcriptReadAt = new Map();
const TRANSCRIPT_THROTTLE_MS = 3000;

// ── Read & parse transcript JSONL for usage data ─────────────────
async function readTranscriptUsage(transcriptPath, sessionId) {
  if (!transcriptPath) return;

  const now = Date.now();
  const last = transcriptReadAt.get(sessionId) ?? 0;
  if (now - last < TRANSCRIPT_THROTTLE_MS) return;
  transcriptReadAt.set(sessionId, now);

  let content;
  try {
    content = fs.readFileSync(transcriptPath, 'utf-8');
  } catch {
    return; // file not yet created or not accessible
  }

  const lines = content.split('\n').filter(Boolean);
  const session = { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0 };
  let model = null;
  let serviceTier = null;
  let thinkingBlocksInSession = 0;

  for (const line of lines) {
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    if (entry.type !== 'assistant' || !entry.message?.usage) continue;

    const u = entry.message.usage;
    session.inputTokens += u.input_tokens ?? 0;
    session.outputTokens += u.output_tokens ?? 0;
    session.cacheWriteTokens += u.cache_creation_input_tokens ?? 0;
    session.cacheReadTokens += u.cache_read_input_tokens ?? 0;
    if (entry.message.model) model = entry.message.model;
    if (u.service_tier) serviceTier = u.service_tier;

    // Count thinking blocks — signals extended thinking was active
    for (const block of (entry.message.content ?? [])) {
      if (block?.type === 'thinking') thinkingBlocksInSession++;
    }
  }

  const costUSD = calcCostUSD(session, model);
  const prev = tokenState.bySession[sessionId]?.tokens ?? emptyTokens();

  // Compute delta vs previous snapshot for this session
  const delta = {
    inputTokens: session.inputTokens - prev.inputTokens,
    outputTokens: session.outputTokens - prev.outputTokens,
    cacheWriteTokens: session.cacheWriteTokens - prev.cacheWriteTokens,
    cacheReadTokens: session.cacheReadTokens - prev.cacheReadTokens,
    costUSD: costUSD - (tokenState.bySession[sessionId]?.costUSD ?? 0),
  };

  // Thinking block delta
  const prevThinking = tokenState.bySession[sessionId]?.thinkingBlocks ?? 0;
  tokenState.thinkingBlocks += (thinkingBlocksInSession - prevThinking);

  // Update session record
  tokenState.bySession[sessionId] = { tokens: session, model, costUSD, thinkingBlocks: thinkingBlocksInSession };

  // Update model info from transcript (most recently seen wins)
  if (model) tokenState.lastModel = model;
  if (serviceTier) tokenState.serviceTier = serviceTier;

  // Apply delta to totals
  tokenState.totals.inputTokens += delta.inputTokens;
  tokenState.totals.outputTokens += delta.outputTokens;
  tokenState.totals.cacheWriteTokens += delta.cacheWriteTokens;
  tokenState.totals.cacheReadTokens += delta.cacheReadTokens;
  tokenState.totals.costUSD += delta.costUSD;

  // Persist token totals to Redis (fire-and-forget)
  redis.pipeline((p) => {
    p.set(`dash:${runId}:tok:input`, String(Math.round(tokenState.totals.inputTokens)));
    p.set(`dash:${runId}:tok:output`, String(Math.round(tokenState.totals.outputTokens)));
    p.set(`dash:${runId}:tok:cacheWrite`, String(Math.round(tokenState.totals.cacheWriteTokens)));
    p.set(`dash:${runId}:tok:cacheRead`, String(Math.round(tokenState.totals.cacheReadTokens)));
    p.set(`dash:${runId}:tok:costUSD`, String(tokenState.totals.costUSD.toFixed(6)));
  });

  // Broadcast token update over SSE
  if (delta.inputTokens !== 0 || delta.outputTokens !== 0 || delta.costUSD !== 0) {
    bus.emit('tokens', {
      totals: serializeTokens(),
      session: { sessionId, model, ...session, costUSD },
    });
  }
}

// ── In-memory state ──────────────────────────────────────────────
const state = {
  events: [],
  stats: createEmptyStats(),
};

const seenSessions = new Set();
const agentParentMap = new Map();

function createEmptyStats() {
  return {
    total: 0,
    byType: {},
    byTool: {},
    sessions: 0,
    agents: 0,
    errors: 0,
    startTime: Date.now(),
  };
}

// ── Helpers ──────────────────────────────────────────────────────
const MODE_MAP = {
  plan: 'plan',
  acceptEdits: 'explore',
  default: 'main',
  dontAsk: 'auto',
  bypassPermissions: 'bypass',
};
const modeLabel = (pm) => MODE_MAP[pm] || pm || 'main';
const genId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

// ── Core: emit one enriched event ───────────────────────────────
function emitEvent(event) {
  state.events.unshift(event);
  if (state.events.length > MAX_EVENTS) state.events.length = MAX_EVENTS;

  const type = event.hook_event_name || 'unknown';
  const tool = event.tool_name || null;
  const isError = !!(event.is_error || type === 'PostToolUseFailure');

  state.stats.total++;
  state.stats.byType[type] = (state.stats.byType[type] || 0) + 1;
  if (tool) state.stats.byTool[tool] = (state.stats.byTool[tool] || 0) + 1;
  if (isError) state.stats.errors++;

  redis.pipeline((p) => {
    p.incr(`dash:${runId}:total`);
    p.incr(`dash:${runId}:type:${type}`);
    if (tool) p.incr(`dash:${runId}:tool:${tool}`);
    if (event.session_id) p.sadd(`dash:${runId}:sessions`, event.session_id);
    if (event.agent_id) p.sadd(`dash:${runId}:agents`, event.agent_id);
    if (isError) p.incr(`dash:${runId}:errors`);
  });

  bus.emit('event', event);
}

// ── Core: process incoming hook payload ──────────────────────────
function addEvent(raw) {
  const type = raw.hook_event_name || raw.type || 'unknown';
  const sessionId = raw.session_id;

  raw._mode = modeLabel(raw.permission_mode);

  // SessionStart hook payload carries the model directly — capture it immediately
  // (before transcript parsing has had a chance to run)
  if (type === 'SessionStart' && raw.model) {
    tokenState.lastModel = raw.model;
  }

  // Synthetic SessionStart
  if (sessionId && !seenSessions.has(sessionId)) {
    seenSessions.add(sessionId);
    state.stats.sessions++;
    emitEvent({
      id: genId(),
      receivedAt: new Date().toISOString(),
      hook_event_name: 'SessionStart',
      session_id: sessionId,
      permission_mode: raw.permission_mode,
      _mode: raw._mode,
      _synthetic: true,
    });
  }

  // Track SubagentStart for graph
  if (type === 'SubagentStart' && raw.agent_id) {
    if (!agentParentMap.has(sessionId)) agentParentMap.set(sessionId, new Set());
    agentParentMap.get(sessionId).add(raw.agent_id);
    state.stats.agents++;
  }

  // Parse token usage from transcript (async, fire-and-forget)
  // On Stop: always read (final summary). On PostToolUse: throttled.
  if (raw.transcript_path && sessionId) {
    if (type === 'Stop') {
      transcriptReadAt.delete(sessionId); // force re-read on Stop
    }
    if (type === 'Stop' || type === 'PostToolUse' || type === 'Notification') {
      setImmediate(() => readTranscriptUsage(raw.transcript_path, sessionId));
    }
  }

  const event = { id: genId(), receivedAt: new Date().toISOString(), ...raw };
  emitEvent(event);
  return event;
}

// ── Stats serializers ────────────────────────────────────────────
function serializeTokens() {
  return {
    ...tokenState.totals,
    model: tokenState.lastModel,
    thinkingBlocks: tokenState.thinkingBlocks,
    serviceTier: tokenState.serviceTier,
  };
}

function serializeStats() {
  return {
    total: state.stats.total,
    byType: state.stats.byType,
    byTool: state.stats.byTool,
    sessions: state.stats.sessions,
    agents: state.stats.agents,
    errors: state.stats.errors,
    uptimeMs: Date.now() - state.stats.startTime,
    tokens: serializeTokens(),
  };
}

async function serializeStatsFromRedis() {
  const counters = await redis.getCounters(runId);
  if (!counters) return serializeStats();
  return {
    total: counters.total,
    byType: state.stats.byType,
    byTool: state.stats.byTool,
    sessions: counters.sessions,
    agents: counters.agents,
    errors: counters.errors,
    uptimeMs: Date.now() - counters.startTime,
    tokens: serializeTokens(),
  };
}

// ── Express ──────────────────────────────────────────────────────
const app = express();
app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '4mb' }));

// POST /events
app.post('/events', (req, res) => {
  try {
    const event = addEvent(req.body);
    res.json({ ok: true, id: event.id });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// GET /stream — SSE
app.get('/stream', async (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'X-Accel-Buffering': 'no',
    Connection: 'keep-alive',
  });
  res.flushHeaders();

  const stats = await serializeStatsFromRedis();
  res.write(`data: ${JSON.stringify({ type: 'snapshot', events: state.events, stats })}\n\n`);

  const onEvent = (ev) => res.write(`data: ${JSON.stringify({ type: 'event', event: ev, stats: serializeStats() })}\n\n`);
  const onReset = (st) => res.write(`data: ${JSON.stringify({ type: 'reset', stats: st })}\n\n`);
  const onTokens = (tok) => res.write(`data: ${JSON.stringify({ type: 'tokens', tokens: tok.totals })}\n\n`);

  bus.on('event', onEvent);
  bus.on('reset', onReset);
  bus.on('tokens', onTokens);
  const hb = setInterval(() => res.write(': heartbeat\n\n'), 15000);

  req.on('close', () => {
    bus.off('event', onEvent);
    bus.off('reset', onReset);
    bus.off('tokens', onTokens);
    clearInterval(hb);
  });
});

// GET /api/state
app.get('/api/state', async (req, res) => {
  const stats = await serializeStatsFromRedis();
  res.json({ events: state.events, stats });
});

// POST /api/reset
app.post('/api/reset', async (req, res) => {
  await redis.resetCounters(runId);
  runId = crypto.randomUUID();
  await redis.initRun(runId);

  state.events.length = 0;
  state.stats = createEmptyStats();
  seenSessions.clear();
  agentParentMap.clear();
  transcriptReadAt.clear();
  Object.assign(tokenState, {
    totals: emptyTokens(), bySession: {},
    lastModel: null, thinkingBlocks: 0, serviceTier: null,
  });

  bus.emit('reset', serializeStats());
  res.json({ ok: true });
});


const distPath = path.join(__dirname, '../', 'public');
app.use(express.static(distPath));
app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));


// ── Start ────────────────────────────────────────────────────────
app.listen(PORT, async () => {
  await redis.initRun(runId);
  const pad = ' '.repeat(Math.max(0, 14 - String(PORT).length));
  const mode = IS_PROD ? 'production ' : 'development'

  console.log(`\n  ╔═══════════════════════════════════════╗`);
  console.log(`  ║   Claude Code Activity Dashboard      ║`);
  console.log(`  ║   http://localhost:${PORT}${pad}     ║`);
  console.log(`  ║   Mode: ${mode}                   ║`);
  if (!IS_PROD) {
    console.log(`  ║                                       ║`);
    console.log(`  ║   Note! If frontend dev is running    ║`);
    console.log(`  ║   use: http://localhost:5173          ║`);
    console.log(`  ║                                       ║`);

  }
  console.log(`  ╚═══════════════════════════════════════╝\n`);
  console.log(`  POST /events  →  http://localhost:${PORT}/events`);
  console.log(`  SSE  /stream  →  http://localhost:${PORT}/stream`);

  console.log(`  Tokens: read from transcript_path (no API key)\n`);
});
