import { randomUUID } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildNotice,
  classifyTurnEnd,
  DEFAULT_SETTINGS,
  isUserFacingSession,
  modeGate,
  modeRows,
  normalizeSettings,
  pickSettingsPatch,
  sessionMode,
  sessionTitle,
} from './lib/core.mjs';
import { PopupManager } from './lib/popup.mjs';
import { createSettingsStore } from './lib/store.mjs';

export const name = 'dsh-run-notifier';
export const inject = ['webServer', 'agentPresets', 'agents'];

const PACKAGE_VERSION = '1.0.0';
const FINISH_SETTLE_MS = 800;
const PAUSE_GRACE_MS = 1200;
const SSE_KEEPALIVE_MS = 15_000;
const PENDING_OPEN_TTL_MS = 30_000;
const RECENT_LIMIT = 40;
const ROUTES = {
  state: '/api/dsh-run-notifier/state',
  settings: '/api/dsh-run-notifier/settings',
  test: '/api/dsh-run-notifier/test',
  events: '/api/dsh-run-notifier/events',
};

function writeJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

async function readJson(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > 64 * 1024) {
      const error = new Error('request body too large');
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('not an object');
    return parsed;
  } catch {
    const error = new Error('invalid JSON body');
    error.status = 400;
    throw error;
  }
}

function isLoopbackRequest(req) {
  const address = String(req.socket?.remoteAddress ?? '').toLowerCase();
  const loopback = address === '::1' || address.startsWith('127.') || address.startsWith('::ffff:127.');
  if (!loopback) return false;
  for (const header of ['cf-connecting-ip', 'x-forwarded-for', 'forwarded', 'x-real-ip', 'true-client-ip']) {
    if (req.headers?.[header] !== undefined) return false;
  }
  const host = String(req.headers?.host ?? '');
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/iu.test(host)) return false;
  if (req.headers?.['sec-fetch-site'] === 'cross-site') return false;
  const origin = String(req.headers?.origin ?? '');
  if (!origin) return true;
  if (origin.startsWith('dsh-app://')) return true;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function apply(ctx, config = {}) {
  const logger = ctx.logger ?? console;
  const desktopAppName = process.env.DSH_RUN_NOTIFIER_APP_NAME?.trim() || 'DeepSeek Harness';
  const defaults = normalizeSettings(config && typeof config === 'object' ? config : {}, DEFAULT_SETTINGS);
  const dshHome = process.env.DSH_HOME?.trim() || join(homedir(), '.dsh');
  const directory = join(dshHome, 'storages', 'dsh-run-notifier');
  const store = createSettingsStore({ directory, defaults });
  let settings = store.load();
  let stopped = false;

  const recent = [];
  const records = new Map();
  const seenPresets = new Set();
  const pendingFinishes = new Map();
  const pendingPauses = new Map();
  const sessionPauseIds = new Map();
  const pauseMeta = new Map();
  const waitingNoticeByPause = new Map();

  const sseClients = new Set();
  let pendingOpen;
  let openSerial = 0;

  const getAgentPresets = () => {
    try { return ctx.get('agentPresets') ?? ctx.agentPresets; } catch { return ctx.agentPresets; }
  };
  const getAgents = () => {
    try { return ctx.get('agents') ?? ctx.agents; } catch { return ctx.agents; }
  };

  function allowedRequest(req) {
    if (isLoopbackRequest(req)) return true;
    try {
      const connection = ctx.get('connection', false) ?? ctx.get('connection');
      if (typeof connection?.admit !== 'function') return false;
      const admission = connection.admit(req);
      return Boolean(admission && !admission.rejection && admission.peer);
    } catch {
      return false;
    }
  }

  function addRecord(fields) {
    const at = Date.now();
    const record = {
      id: randomUUID(),
      at,
      updatedAt: at,
      sessionId: null,
      sessionTitle: '',
      preset: null,
      kind: 'completed',
      title: '',
      detail: '',
      status: 'queued',
      reason: null,
      ...fields,
    };
    recent.unshift(record);
    if (recent.length > RECENT_LIMIT) {
      const removed = recent.pop();
      if (removed) records.delete(removed.id);
    }
    records.set(record.id, record);
    publishEvent({ type: 'records' });
    return record;
  }

  function recordSkip(fields) {
    return addRecord({ ...fields, status: 'skipped' });
  }

  function publicToastItem(item) {
    return {
      id: item.id,
      kind: item.kind,
      kicker: item.kicker,
      title: item.title,
      subtitle: item.subtitle,
      detail: item.detail,
      action: item.action,
      sessionId: item.sessionId ?? null,
      subtype: item.subtype,
      preset: item.preset ?? null,
      toolName: item.toolName ?? '',
      test: Boolean(item.test),
      lang: item.lang ?? 'zh',
      durationMs: settings.durationMs,
    };
  }

  function writeSse(res, payload) {
    try {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
      return true;
    } catch {
      sseClients.delete(res);
      return false;
    }
  }

  function publishEvent(payload) {
    for (const res of [...sseClients]) writeSse(res, payload);
  }

  function publishOpen(sessionId) {
    if (typeof sessionId !== 'string' || !sessionId) return;
    const message = { type: 'open', sessionId, token: ++openSerial, at: Date.now() };
    if (sseClients.size === 0) {
      pendingOpen = message;
      return;
    }
    pendingOpen = undefined;
    for (const res of [...sseClients]) writeSse(res, message);
  }

  function handlePopupEvent(event) {
    const item = event?.item;
    const record = item?.id ? records.get(item.id) : undefined;
    if (record) {
      record.updatedAt = Date.now();
      if (event.type === 'shown') record.status = 'shown';
      else if (event.type === 'clicked') record.status = 'clicked';
      else if (event.type === 'dismissed') record.status = record.status === 'queued' ? 'cancelled' : 'dismissed';
      else if (event.type === 'skipped') {
        record.status = 'skipped';
        record.reason = event.reason ?? 'foreground';
      } else if (event.type === 'fallback') {
        record.status = 'fallback';
        record.reason = event.reason ?? 'unsupported';
      } else if (event.type === 'failed') {
        record.status = 'failed';
        record.reason = event.message ?? 'error';
      }
      if (event.type === 'dismissed' && event.reason) record.reason = event.reason;
    }
    if (event.type === 'clicked' && event.sessionId) publishOpen(event.sessionId);
    if (event.type === 'fallback' && item) publishEvent({ type: 'toast', item: publicToastItem(item) });
    if (event.type === 'failed' && item) publishEvent({ type: 'toast', item: publicToastItem(item) });
    if (record) publishEvent({ type: 'records' });
  }

  const popup = new PopupManager({
    scriptPath: fileURLToPath(new URL('./popup.ps1', import.meta.url)),
    logger,
    appName: desktopAppName,
    supported: process.env.DSH_RUN_NOTIFIER_FORCE_INAPP === '1' ? false : process.platform === 'win32',
    onEvent: handlePopupEvent,
  });

  function triggerEnabled(kind) {
    if (kind === 'completed') return settings.onCompleted;
    if (kind === 'error') return settings.onError;
    return settings.onWaiting;
  }

  function presetOf(session) {
    const preset = sessionMode(session, getAgentPresets());
    if (preset) seenPresets.add(preset);
    return preset;
  }

  function gateOf(session) {
    const preset = presetOf(session);
    return { preset, ...modeGate(preset, settings) };
  }

  function queueNotification(options) {
    const id = randomUUID();
    const notice = buildNotice({ ...options, id, lang: settings.language });
    const record = addRecord({
      id,
      sessionId: notice.sessionId,
      sessionTitle: notice.subtitle,
      preset: notice.preset,
      kind: notice.kind,
      subtype: notice.subtype,
      toolName: notice.toolName,
      test: notice.test,
      lang: notice.lang,
      title: notice.title,
      detail: notice.detail,
      status: 'queued',
      reason: null,
    });
    popup.notify({
      ...notice,
      durationMs: settings.durationMs,
      unlessApp: (!options.test && !options.forceShow && settings.popupPolicy === 'away') ? desktopAppName : '',
      test: Boolean(options.test),
      forceShow: Boolean(options.forceShow),
    }, { forceShow: Boolean(options.forceShow) });
    return record;
  }

  function cancelPendingFinish(sessionId) {
    const pending = pendingFinishes.get(sessionId);
    if (!pending) return;
    clearTimeout(pending.timer);
    pendingFinishes.delete(sessionId);
  }

  function hasActivePause(sessionId) {
    return (sessionPauseIds.get(sessionId)?.size ?? 0) > 0;
  }

  function finishTurnNow(session, kind, subtype) {
    if (stopped) return;
    if (!isUserFacingSession(session)) return;
    const agent = getAgents()?.get?.(session.id);
    if (!agent || agent.status === 'running') return;
    if (agent.inbox?.hasPending) return;
    if (hasActivePause(session.id)) return;
    if (!settings.enabled || !triggerEnabled(kind)) return;
    const gate = gateOf(session);
    if (!gate.allowed) {
      recordSkip({
        sessionId: session.id,
        sessionTitle: sessionTitle(session, settings.language),
        preset: gate.preset,
        kind,
        subtype,
        title: kind === 'completed' ? '本轮已完成' : '本轮异常结束',
        detail: '',
        reason: gate.reason,
      });
      return;
    }
    queueNotification({
      kind,
      subtype,
      session,
      preset: gate.preset,
      detail: '',
    });
  }

  function handleTurnEnd(session, event) {
    if (!session || !event) return;
    const subtype = classifyTurnEnd(event.data?.reason?.kind);
    if (!subtype) return;
    if (!isUserFacingSession(session)) return;
    const kind = subtype === 'completed' ? 'completed' : 'error';
    const gate = gateOf(session);
    if (!gate.allowed) {
      recordSkip({
        sessionId: session.id,
        sessionTitle: sessionTitle(session, settings.language),
        preset: gate.preset,
        kind,
        subtype,
        title: kind === 'completed' ? '本轮已完成' : '本轮异常结束',
        detail: '',
        reason: gate.reason,
      });
      return;
    }
    if (!settings.enabled || !triggerEnabled(kind)) return;
    cancelPendingFinish(session.id);
    const token = Symbol('finish');
    const timer = setTimeout(() => {
      const pending = pendingFinishes.get(session.id);
      if (!pending || pending.token !== token) return;
      pendingFinishes.delete(session.id);
      finishTurnNow(session, kind, subtype);
    }, FINISH_SETTLE_MS);
    timer.unref?.();
    pendingFinishes.set(session.id, { token, timer, turn: event.data?.turn });
  }

  function capturePauseMeta(type, session, extra = {}) {
    if (!session?.id) return;
    const entry = { type, ...extra, at: Date.now() };
    pauseMeta.set(session.id, entry);
    const timer = setTimeout(() => {
      if (pauseMeta.get(session.id) === entry) pauseMeta.delete(session.id);
    }, 10_000);
    timer.unref?.();
  }

  function addPauseId(sessionId, pauseId) {
    let set = sessionPauseIds.get(sessionId);
    if (!set) {
      set = new Set();
      sessionPauseIds.set(sessionId, set);
    }
    set.add(pauseId);
  }

  function removePauseId(sessionId, pauseId) {
    const set = sessionPauseIds.get(sessionId);
    if (!set) return;
    set.delete(pauseId);
    if (set.size === 0) sessionPauseIds.delete(sessionId);
  }

  function firePause(entry) {
    if (stopped) return;
    pendingPauses.delete(entry.pauseId);
    const { session, pauseId, meta } = entry;
    if (!isUserFacingSession(session)) return;
    const subtype = meta?.type ?? 'generic';
    const gate = gateOf(session);
    if (!gate.allowed) {
      recordSkip({
        sessionId: session.id,
        sessionTitle: sessionTitle(session, settings.language),
        preset: gate.preset,
        kind: 'waiting',
        subtype,
        title: '等待你确认',
        detail: '',
        reason: gate.reason,
      });
      return;
    }
    if (!settings.enabled || !settings.onWaiting) return;
    const toolName = subtype === 'approval' ? String(meta?.toolName ?? '') : '';
    const record = queueNotification({
      kind: 'waiting',
      subtype,
      session,
      preset: gate.preset,
      toolName,
    });
    waitingNoticeByPause.set(pauseId, record.id);
  }

  function handlePaused(payload) {
    const agent = payload?.agent;
    const session = agent?.session;
    if (!session?.id) return;
    if (!isUserFacingSession(session)) return;
    const pauseId = String(payload.id ?? randomUUID());
    if (pendingPauses.has(pauseId)) return;
    const meta = pauseMeta.get(session.id);
    if (meta) pauseMeta.delete(session.id);
    addPauseId(session.id, pauseId);
    const entry = { pauseId, session, agent, meta, timer: undefined };
    const timer = setTimeout(() => {
      if (pendingPauses.get(pauseId) !== entry) return;
      firePause(entry);
    }, PAUSE_GRACE_MS);
    timer.unref?.();
    entry.timer = timer;
    pendingPauses.set(pauseId, entry);
  }

  function handleResumed(payload) {
    const pauseId = String(payload?.id ?? '');
    if (!pauseId) return;
    const entry = pendingPauses.get(pauseId);
    if (entry) {
      clearTimeout(entry.timer);
      pendingPauses.delete(pauseId);
      removePauseId(entry.session.id, pauseId);
    }
    const agent = payload?.agent;
    if (agent?.session?.id) removePauseId(agent.session.id, pauseId);
    const noticeId = waitingNoticeByPause.get(pauseId);
    if (noticeId) {
      waitingNoticeByPause.delete(pauseId);
      popup.close(noticeId);
    }
  }

  function cleanupSession(sessionId) {
    if (!sessionId) return;
    cancelPendingFinish(sessionId);
    const set = sessionPauseIds.get(sessionId);
    if (set) {
      for (const pauseId of [...set]) {
        const pending = pendingPauses.get(pauseId);
        if (pending) clearTimeout(pending.timer);
        pendingPauses.delete(pauseId);
        const noticeId = waitingNoticeByPause.get(pauseId);
        if (noticeId) {
          waitingNoticeByPause.delete(pauseId);
          popup.close(noticeId);
        }
      }
      sessionPauseIds.delete(sessionId);
    }
    pauseMeta.delete(sessionId);
    popup.closeSession(sessionId, 'session-closed');
  }

  async function collectModes() {
    let rows = [];
    try {
      const presets = getAgentPresets();
      if (typeof presets?.list === 'function') rows = await presets.list();
    } catch (error) {
      logger.warn?.(`[dsh-run-notifier] could not list presets: ${error?.message ?? error}`);
    }
    for (const id of seenPresets) rows = [...rows, { id }];
    return modeRows(rows, settings);
  }

  async function statePayload() {
    return {
      version: PACKAGE_VERSION,
      settings,
      modes: await collectModes(),
      recent: recent.slice(0, 20).map(record => ({ ...record })),
      diagnostics: {
        platform: process.platform,
        ...popup.diagnostics,
        sseClients: sseClients.size,
        pendingOpen: Boolean(pendingOpen),
        settleMs: FINISH_SETTLE_MS,
        pauseGraceMs: PAUSE_GRACE_MS,
      },
    };
  }

  async function handleState(req, res) {
    if (req.method !== 'GET') return writeJson(res, 405, { error: 'method not allowed' });
    if (!allowedRequest(req)) return writeJson(res, 403, { error: 'forbidden' });
    try {
      return writeJson(res, 200, await statePayload());
    } catch (error) {
      logger.warn?.(`[dsh-run-notifier] state failed: ${error?.message ?? error}`);
      return writeJson(res, 500, { error: 'could not read state' });
    }
  }

  async function handleSettings(req, res) {
    if (req.method !== 'POST') return writeJson(res, 405, { error: 'method not allowed' });
    if (!allowedRequest(req)) return writeJson(res, 403, { error: 'forbidden' });
    try {
      const patch = pickSettingsPatch(await readJson(req));
      const next = normalizeSettings({ ...settings, ...patch }, defaults);
      settings = store.save(next);
      if (!settings.enabled) popup.clear('disabled');
      return writeJson(res, 200, await statePayload());
    } catch (error) {
      const status = Number(error?.status) || 500;
      return writeJson(res, status, { error: status === 500 ? 'could not save settings' : String(error.message) });
    }
  }

  async function handleTest(req, res) {
    if (req.method !== 'POST') return writeJson(res, 405, { error: 'method not allowed' });
    if (!allowedRequest(req)) return writeJson(res, 403, { error: 'forbidden' });
    try {
      const body = await readJson(req);
      const kind = body.kind === 'waiting' || body.kind === 'error' ? body.kind : 'completed';
      const testSession = { id: null, header: { label: settings.language === 'en' ? 'Test session' : '测试会话', origin: 'rewind' } };
      queueNotification({
        kind,
        subtype: kind === 'waiting' ? 'question' : kind,
        session: testSession,
        preset: 'standard',
        detail: '',
        test: true,
        forceShow: true,
      });
      return writeJson(res, 200, { ok: true });
    } catch (error) {
      const status = Number(error?.status) || 500;
      return writeJson(res, status, { error: status === 500 ? 'could not send test notice' : String(error.message) });
    }
  }

  function handleEvents(req, res) {
    if (req.method !== 'GET') return writeJson(res, 405, { error: 'method not allowed' });
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(': dsh-run-notifier connected\n\n');
    sseClients.add(res);
    if (pendingOpen && Date.now() - pendingOpen.at <= PENDING_OPEN_TTL_MS) writeSse(res, pendingOpen);
    pendingOpen = undefined;
    const keepalive = setInterval(() => {
      try { res.write(': keepalive\n\n'); } catch { /* client went away */ }
    }, SSE_KEEPALIVE_MS);
    keepalive.unref?.();
    const done = () => {
      clearInterval(keepalive);
      sseClients.delete(res);
    };
    req.on('close', done);
    res.on('close', done);
    res.on('error', done);
  }

  const offSessionEvent = ctx.on('session/event', (session, event) => {
    if (!session || !event) return;
    if (event.type === 'turn/end') handleTurnEnd(session, event);
    else if (event.type === 'turn/start') cancelPendingFinish(session.id);
    else if (event.type === 'user/message') {
      cancelPendingFinish(session.id);
      popup.closeSession(session.id, 'user-message');
    }
  });
  const offPaused = ctx.on('agent/paused', payload => handlePaused(payload));
  const offResumed = ctx.on('agent/resumed', payload => handleResumed(payload));
  const offSessionDisposed = ctx.on('session/disposed', session => cleanupSession(session?.id));
  const offAgentDisposed = ctx.on('agent/disposed', payload => cleanupSession(payload?.agent?.session?.id));
  const offApproval = ctx.on('approval/request', (request, next) => {
    capturePauseMeta('approval', request?.agent?.session, {
      toolName: String(request?.toolName ?? '').replace(/[\u0000-\u001f]/gu, ' ').trim().slice(0, 80),
    });
    return next();
  }, { prepend: true });
  const offQuestion = ctx.on('user-questions/request', (request, next) => {
    const questions = Array.isArray(request?.questions) ? request.questions : [];
    const plan = questions.some(question => question?.id === 'plan-review' || question?.intent?.kind === 'plan-review');
    capturePauseMeta(plan ? 'plan' : 'question', request?.agent?.session);
    return next();
  }, { prepend: true });

  const disposers = [];
  ctx.effect(() => {
    disposers.push(ctx.webServer.register({ kind: 'exact', path: ROUTES.state, handler: handleState }));
    disposers.push(ctx.webServer.register({ kind: 'exact', path: ROUTES.settings, handler: handleSettings }));
    disposers.push(ctx.webServer.register({ kind: 'exact', path: ROUTES.test, handler: handleTest }));
    disposers.push(ctx.webServer.register({ kind: 'exact', path: ROUTES.events, handler: handleEvents }));
    return () => {
      stopped = true;
      for (const dispose of disposers.splice(0)) {
        try { dispose(); } catch { /* already gone */ }
      }
      offSessionEvent();
      offPaused();
      offResumed();
      offSessionDisposed();
      offAgentDisposed();
      offApproval();
      offQuestion();
      for (const pending of pendingFinishes.values()) clearTimeout(pending.timer);
      pendingFinishes.clear();
      for (const pending of pendingPauses.values()) clearTimeout(pending.timer);
      pendingPauses.clear();
      sessionPauseIds.clear();
      pauseMeta.clear();
      waitingNoticeByPause.clear();
      popup.stop();
      for (const res of [...sseClients]) {
        try { res.end(); } catch { /* already gone */ }
      }
      sseClients.clear();
    };
  }, 'dsh-run-notifier: runtime');
}
