import test from 'node:test';
import assert from 'node:assert/strict';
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
} from '../lib/core.mjs';

test('normalizeSettings clamps values and protects deep-ptc', () => {
  const settings = normalizeSettings({
    enabled: false,
    popupPolicy: 'away',
    durationMs: 99_999,
    exemptPresets: ['deep-ptc', 'custom', 'custom', '', 3],
  });
  assert.equal(settings.enabled, false);
  assert.equal(settings.popupPolicy, 'away');
  assert.equal(settings.durationMs, 20000);
  assert.deepEqual(settings.exemptPresets, ['custom']);
  assert.equal(normalizeSettings({ popupPolicy: 'weird' }, DEFAULT_SETTINGS).popupPolicy, 'always');
  assert.equal(normalizeSettings({ durationMs: 1 }, DEFAULT_SETTINGS).durationMs, 3000);
});

test('pickSettingsPatch only accepts owned fields', () => {
  assert.deepEqual(pickSettingsPatch({ enabled: false, evil: true, durationMs: 5000 }), { enabled: false, durationMs: 5000 });
});

test('modeGate always excludes deep-ptc and respects configured exemptions', () => {
  const settings = normalizeSettings({ exemptPresets: ['custom'] });
  assert.deepEqual(modeGate('deep-ptc', settings), { allowed: false, reason: 'deep-ptc' });
  assert.deepEqual(modeGate('custom', settings), { allowed: false, reason: 'mode-excluded' });
  assert.deepEqual(modeGate('standard', settings), { allowed: true, reason: null });
  assert.deepEqual(modeGate(null, settings), { allowed: true, reason: null });
});

test('turn endings classify completed and abnormal, but not user aborts', () => {
  assert.equal(classifyTurnEnd('completed'), 'completed');
  assert.equal(classifyTurnEnd('error'), 'error');
  assert.equal(classifyTurnEnd('max-tokens'), 'error');
  assert.equal(classifyTurnEnd('blocked'), 'error');
  assert.equal(classifyTurnEnd('aborted'), null);
  assert.equal(classifyTurnEnd('interrupted'), null);
});

test('only primary sessions are user-facing', () => {
  assert.equal(isUserFacingSession({ header: {} }), true);
  assert.equal(isUserFacingSession({ header: { origin: 'rewind' } }), true);
  assert.equal(isUserFacingSession({ header: { origin: 'subagent' } }), false);
  assert.equal(isUserFacingSession({ header: { origin: 'side' } }), false);
});

test('preset lookup prefers the registry projection and falls back to the header', () => {
  const session = { header: { agentPreset: 'standard' } };
  assert.equal(sessionMode(session, { presetForSession: () => 'deep-ptc' }), 'deep-ptc');
  assert.equal(sessionMode(session, { presetForSession: () => null }), 'standard');
  assert.equal(sessionMode({ header: {} }, undefined), null);
});

test('session title uses label, title, then workspace folder', () => {
  assert.equal(sessionTitle({ header: { label: '  Debug session  ' } }), 'Debug session');
  assert.equal(sessionTitle({ header: { title: 'Second choice', label: '' } }), 'Second choice');
  assert.equal(sessionTitle({ header: { cwd: '/work/demo/' } }), 'demo');
  assert.equal(sessionTitle({ header: {} }), '未命名会话');
});

test('buildNotice produces the expected titles and details', () => {
  const session = { id: 's1', header: { label: 'My session' } };
  const done = buildNotice({ id: 'n1', kind: 'completed', subtype: 'completed', session, preset: 'standard' });
  assert.equal(done.title, '本轮已完成');
  assert.equal(done.subtitle, 'My session');
  assert.equal(done.kicker, '运行提醒 · 标准模式');
  const approval = buildNotice({ id: 'n2', kind: 'waiting', subtype: 'approval', session, preset: 'ptc', detail: '工具：pwsh' });
  assert.equal(approval.title, '等待你批准');
  assert.equal(approval.detail, '工具：pwsh');
  const plan = buildNotice({ id: 'n3', kind: 'waiting', subtype: 'plan', session, preset: 'cordis' });
  assert.equal(plan.title, '计划等待你确认');
  const testNotice = buildNotice({ id: 'n4', kind: 'completed', subtype: 'completed', session, preset: 'standard', test: true });
  assert.equal(testNotice.title, '测试提醒');
  assert.equal(testNotice.kicker, '运行提醒 · 测试');
  const english = buildNotice({ id: 'n5', kind: 'waiting', subtype: 'approval', session, preset: 'standard', toolName: 'pwsh', lang: 'en' });
  assert.equal(english.title, 'Waiting for your approval');
  assert.equal(english.detail, 'Tool: pwsh');
  assert.equal(english.kicker, 'Run notifier · Standard');
  assert.equal(english.action, 'Open in DSH');
});

test('modeRows always lists deep-ptc as locked and excluded', () => {
  const rows = modeRows([{ id: 'custom', name: 'Custom mode' }, { id: 'deep-ptc', name: 'Deep PTC' }], normalizeSettings({ exemptPresets: ['custom'] }));
  const deep = rows.find(row => row.id === 'deep-ptc');
  const custom = rows.find(row => row.id === 'custom');
  const standard = rows.find(row => row.id === 'standard');
  assert.equal(deep.locked, true);
  assert.equal(deep.excluded, true);
  assert.equal(custom.excluded, true);
  assert.equal(standard.excluded, false);
  assert.equal(standard.labelZh, '标准模式');
});
