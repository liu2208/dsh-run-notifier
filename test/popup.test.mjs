import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { PopupManager } from '../lib/popup.mjs';

class FakeChild extends EventEmitter {
  constructor() {
    super();
    this.stdout = new PassThrough();
    this.stderr = new PassThrough();
    this.stdin = { chunks: [], write: chunk => { this.stdin.chunks.push(JSON.parse(String(chunk).trim())); return true; }, end: () => {}, on: () => {} };
    this.killed = false;
  }
  kill() { this.killed = true; }
  emitLine(object) { this.stdout.write(`${JSON.stringify(object)}\n`); }
  sent() { return this.stdin.chunks; }
}

const flush = () => new Promise(resolve => setImmediate(resolve));

function makeItem(id, extra = {}) {
  return {
    id, sessionId: `session-${id}`, kind: 'completed', kicker: '运行提醒 · 标准模式',
    title: '本轮已完成', subtitle: 'Demo', detail: '', action: '去 DSH 处理', durationMs: 8000, ...extra,
  };
}

function setup() {
  const children = [];
  const events = [];
  const logger = { warn: () => {} };
  const manager = new PopupManager({
    scriptPath: 'fake-popup.ps1',
    logger,
    onEvent: event => events.push(event),
    spawnImpl: () => { const child = new FakeChild(); children.push(child); return child; },
    platform: 'win32',
    supported: true,
    idleMs: 100000,
  });
  return { manager, children, events };
}

test('queues notices, shows one at a time, and reports shown/dismissed/clicked', async () => {
  const { manager, children, events } = setup();
  manager.notify(makeItem('a'));
  manager.notify(makeItem('b'));
  assert.equal(children.length, 1);
  const child = children[0];
  child.emitLine({ event: 'ready' });
  await flush();
  assert.equal(child.sent()[0].op, 'show');
  assert.equal(child.sent()[0].id, 'a');
  assert.equal(child.sent()[0].moreCount, 1);
  assert.equal(child.sent()[0].moreLabel, '另有 1 条提醒');
  child.emitLine({ event: 'shown', id: 'a' });
  child.emitLine({ event: 'dismiss', id: 'a', reason: 'timeout' });
  await flush();
  assert.equal(child.sent()[1].id, 'b');
  assert.equal(child.sent()[1].moreCount, 0);
  child.emitLine({ event: 'shown', id: 'b' });
  child.emitLine({ event: 'click', id: 'b', sessionId: 'session-b' });
  await flush();
  assert.deepEqual(events.map(event => event.type), ['shown', 'dismissed', 'shown', 'clicked']);
  assert.equal(events.at(-1).sessionId, 'session-b');
  assert.equal(manager.diagnostics.currentId, null);
  manager.stop();
});

test('close removes queued notices and closes the active one through the helper', async () => {
  const { manager, children, events } = setup();
  manager.notify(makeItem('a'));
  manager.notify(makeItem('b'));
  const child = children[0];
  child.emitLine({ event: 'ready' });
  child.emitLine({ event: 'shown', id: 'a' });
  manager.close('b');
  assert.equal(events.at(-1).type, 'dismissed');
  assert.equal(events.at(-1).reason, 'closed');
  manager.close('a');
  assert.equal(child.sent().at(-1).op, 'close');
  child.emitLine({ event: 'dismiss', id: 'a', reason: 'closed' });
  await flush();
  assert.equal(manager.diagnostics.currentId, null);
  manager.stop();
});

test('foreground skip advances the queue and unsupported platforms fall back', async () => {
  const { manager, children, events } = setup();
  manager.notify(makeItem('a', { unlessApp: 'DeepSeek Harness' }));
  manager.notify(makeItem('b'));
  const child = children[0];
  child.emitLine({ event: 'ready' });
  child.emitLine({ event: 'skipped', id: 'a', reason: 'foreground' });
  await flush();
  assert.equal(child.sent().at(-1).id, 'b');
  assert.equal(events[0].type, 'skipped');
  manager.stop();

  const fallbackEvents = [];
  const fallback = new PopupManager({ supported: false, onEvent: event => fallbackEvents.push(event) });
  fallback.notify(makeItem('x'));
  assert.equal(fallbackEvents[0].type, 'fallback');
  assert.equal(fallbackEvents[0].reason, 'unsupported');
});

test('helper exit fails the current notice and restarts on the next pump', async () => {
  const { manager, children, events } = setup();
  manager.notify(makeItem('a'));
  manager.notify(makeItem('b'));
  const first = children[0];
  first.emitLine({ event: 'ready' });
  first.emitLine({ event: 'shown', id: 'a' });
  first.emit('exit', 1, null);
  await flush();
  assert.equal(events.at(-1).type, 'failed');
  assert.equal(children.length, 2);
  manager.stop();
});
