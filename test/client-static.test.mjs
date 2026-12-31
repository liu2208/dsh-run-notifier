import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../client.js', import.meta.url), 'utf8');

test('client translation keys exist in both languages', () => {
  const zhStart = source.indexOf('      zh: {');
  const enStart = source.indexOf('      en: {');
  const dictEnd = source.indexOf('    const PRESET_NAMES');
  assert.ok(zhStart > 0 && enStart > zhStart && dictEnd > enStart);
  const zh = source.slice(zhStart, enStart);
  const en = source.slice(enStart, dictEnd);
  const keys = block => new Set([...block.matchAll(/'([^']+)':/g)].map(match => match[1]));
  const zhKeys = keys(zh);
  const enKeys = keys(en);
  const used = new Set([...source.matchAll(/\bt\('([^']+)'/g)].map(match => match[1]));
  for (const status of ['queued', 'shown', 'dismissed', 'clicked', 'skipped', 'fallback', 'failed', 'cancelled']) {
    used.add(`statusLabel.${status}`);
  }
  for (const reason of ['deep-ptc', 'mode-excluded', 'foreground', 'timeout', 'close', 'closed', 'resumed', 'user-message', 'new-turn', 'disabled', 'session-closed', 'cooldown', 'unsupported', 'spawn-failed', 'error']) {
    used.add(`reason.${reason}`);
  }
  for (const duration of [5000, 8000, 12000]) used.add(`popup.duration${duration}`);
  const missingZh = [...used].filter(key => !zhKeys.has(key));
  const missingEn = [...used].filter(key => !enKeys.has(key));
  assert.deepEqual(missingZh, []);
  assert.deepEqual(missingEn, []);
});

test('client uses only theme tokens for page colors', () => {
  const cssStart = source.indexOf('const PAGE_CSS = `');
  const cssEnd = source.indexOf('return {', cssStart);
  const css = source.slice(cssStart, cssEnd);
  const colors = [...css.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(/g)].map(match => match[0]);
  assert.deepEqual(colors, []);
});
