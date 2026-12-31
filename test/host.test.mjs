import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { apply } from '../index.mjs';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

function makeHarness() {
  const listeners = new Map();
  const routes = new Map();
  const agents = new Map();
  const cleanups = [];
  const presets = {
    presetForSession: session => session.header.agentPreset ?? 'standard',
    list: async () => [
      { id: 'standard', name: 'Standard' },
      { id: 'deep-ptc', name: 'Deep PTC' },
      { id: 'custom', name: 'Custom' },
    ],
  };
  const ctx = {
    logger: { warn: () => {} },
    webServer: {
      register(route) {
        routes.set(route.path, route.handler);
        return () => routes.delete(route.path);
      },
    },
    on(name, fn) {
      const list = listeners.get(name) ?? [];
      list.push(fn);
      listeners.set(name, list);
      return () => {
        const current = listeners.get(name) ?? [];
        listeners.set(name, current.filter(item => item !== fn));
      };
    },
    effect(fn) {
      const cleanup = fn();
      if (typeof cleanup === 'function') cleanups.push(cleanup);
      return cleanup;
    },
    get(name) {
      if (name === 'agentPresets') return presets;
      if (name === 'agents') return { get: id => agents.get(id) };
      if (name === 'webServer') return ctx.webServer;
      return undefined;
    },
  };
  apply(ctx, { enabled: true, popupPolicy: 'always' });
  const cleanup = () => { for (const fn of cleanups.splice(0)) fn(); };
  return {
    ctx, listeners, routes, agents, presets, cleanup,
    emit(name, ...args) { for (const fn of [...(listeners.get(name) ?? [])]) fn(...args); },
  };
}

function makeReq(method, body) {
  const base = {
    method,
    headers: { host: 'localhost' },
    socket: { remoteAddress: '127.0.0.1' },
  };
  if (body === undefined) return { ...base, on() {} };
  const stream = Readable.from([Buffer.from(JSON.stringify(body))]);
  stream.method = base.method;
  stream.headers = base.headers;
  stream.socket = base.socket;
  return stream;
}

function makeRes() {
  return {
    status: 0, headers: {}, chunks: [], ended: false,
    writeHead(status, headers) { this.status = status; this.headers = headers; },
    write(chunk) { this.chunks.push(String(chunk)); return true; },
    end(chunk) { if (chunk) this.chunks.push(String(chunk)); this.ended = true; },
    on() {},
  };
}

test('host notifies standard sessions, skips deep-ptc, and handles waiting confirmations', async () => {
  const home = mkdtempSync(join(tmpdir(), 'drn-host-'));
  const previousHome = process.env.DSH_HOME;
  const previousForce = process.env.DSH_RUN_NOTIFIER_FORCE_INAPP;
  process.env.DSH_HOME = home;
  process.env.DSH_RUN_NOTIFIER_FORCE_INAPP = '1';
  const harness = makeHarness();
  try {
    const events = harness.routes.get('/api/dsh-run-notifier/events');
    const stream = makeRes();
    events(makeReq('GET'), stream);
    assert.match(stream.chunks[0], /dsh-run-notifier connected/);

    const standard = { id: 's-standard', header: { label: 'Standard chat', agentPreset: 'standard', origin: 'rewind' } };
    harness.agents.set(standard.id, { status: 'idle', inbox: { hasPending: false } });
    harness.emit('session/event', standard, { type: 'turn/end', seq: 10, data: { turn: 1, reason: { kind: 'completed' } } });
    await delay(950);
    assert.ok(stream.chunks.some(chunk => chunk.includes('"type":"toast"') && chunk.includes('本轮已完成')));

    const deep = { id: 's-deep', header: { label: 'Deep chat', agentPreset: 'deep-ptc', origin: 'rewind' } };
    harness.agents.set(deep.id, { status: 'idle', inbox: { hasPending: false } });
    const toastsBefore = stream.chunks.filter(chunk => chunk.includes('"type":"toast"')).length;
    harness.emit('session/event', deep, { type: 'turn/end', seq: 11, data: { turn: 1, reason: { kind: 'completed' } } });
    await delay(950);
    assert.equal(stream.chunks.filter(chunk => chunk.includes('"type":"toast"')).length, toastsBefore);
    assert.ok(stream.chunks.some(chunk => chunk.includes('"type":"records"')));

    const waiting = { id: 's-wait', header: { label: 'Waiting chat', agentPreset: 'ptc', origin: 'rewind' } };
    const waitingAgent = { status: 'idle', inbox: { hasPending: false }, session: waiting };
    harness.agents.set(waiting.id, waitingAgent);
    let nextCalled = false;
    for (const listener of harness.listeners.get('approval/request') ?? []) {
      await listener({ agent: waitingAgent, toolName: 'pwsh' }, async () => { nextCalled = true; return {}; });
    }
    assert.equal(nextCalled, true);
    harness.emit('agent/paused', { agent: waitingAgent, id: 'pause-1' });
    await delay(1350);
    assert.ok(stream.chunks.some(chunk => chunk.includes('等待你批准') && chunk.includes('pwsh')));
    harness.emit('agent/resumed', { agent: waitingAgent, id: 'pause-1' });

    const stateRes = makeRes();
    await harness.routes.get('/api/dsh-run-notifier/state')(makeReq('GET'), stateRes);
    const state = JSON.parse(stateRes.chunks.join(''));
    assert.equal(stateRes.status, 200);
    assert.equal(state.modes.find(mode => mode.id === 'deep-ptc').locked, true);
    assert.ok(state.recent.some(record => record.reason === 'deep-ptc' && record.preset === 'deep-ptc'));
    assert.ok(state.recent.some(record => record.title === '等待你批准' && record.preset === 'ptc'));

    const settingsRes = makeRes();
    await harness.routes.get('/api/dsh-run-notifier/settings')(
      makeReq('POST', { exemptPresets: ['deep-ptc', 'custom'], durationMs: 5000 }),
      settingsRes,
    );
    const updated = JSON.parse(settingsRes.chunks.join(''));
    assert.deepEqual(updated.settings.exemptPresets, ['custom']);
    assert.equal(updated.settings.durationMs, 5000);
  } finally {
    if (typeof harness.cleanup === 'function') harness.cleanup();
    if (previousHome === undefined) delete process.env.DSH_HOME; else process.env.DSH_HOME = previousHome;
    if (previousForce === undefined) delete process.env.DSH_RUN_NOTIFIER_FORCE_INAPP; else process.env.DSH_RUN_NOTIFIER_FORCE_INAPP = previousForce;
    rmSync(home, { recursive: true, force: true });
  }
});
