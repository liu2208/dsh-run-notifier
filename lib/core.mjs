import { basename } from 'node:path';

export const BASE_PRESETS = ['standard', 'ptc', 'cordis', 'minimal', 'chat', 'deep-ptc'];

export const PRESET_LABELS = {
  standard: { zh: '标准模式', en: 'Standard' },
  ptc: { zh: 'PTC 模式', en: 'PTC' },
  cordis: { zh: 'Cordis 模式', en: 'Cordis' },
  minimal: { zh: '精简模式', en: 'Minimal' },
  chat: { zh: '聊天模式', en: 'Chat' },
  'deep-ptc': { zh: '深度 PTC 模式', en: 'Deep PTC' },
};

export const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  onCompleted: true,
  onError: true,
  onWaiting: true,
  popupPolicy: 'always',
  durationMs: 8000,
  language: 'zh',
  exemptPresets: [],
});

const TEXT = {
  zh: {
    unnamed: '未命名会话',
    completed: '本轮已完成',
    error: '本轮异常结束',
    test: '测试提醒',
    testSession: '测试会话',
    kicker: '运行提醒',
    testKicker: '运行提醒 · 测试',
    action: '去 DSH 处理',
    tool: '工具：',
    approval: '等待你批准',
    question: '等待你回答',
    plan: '计划等待你确认',
    generic: '等待你处理',
    errorDetail: '模型或工具执行出错',
    maxTokens: '输出达到长度上限',
    blocked: '本轮被阻止',
    abnormal: '本轮异常结束',
    testOk: '弹窗位置与样式正常',
    testWaiting: '等待你确认时的弹窗样式',
  },
  en: {
    unnamed: 'Untitled session',
    completed: 'Turn finished',
    error: 'Turn ended with an error',
    test: 'Test notice',
    testSession: 'Test session',
    kicker: 'Run notifier',
    testKicker: 'Run notifier · Test',
    action: 'Open in DSH',
    tool: 'Tool: ',
    approval: 'Waiting for your approval',
    question: 'Waiting for your answer',
    plan: 'Plan waiting for review',
    generic: 'Waiting for you',
    errorDetail: 'The model or a tool failed',
    maxTokens: 'Output reached its limit',
    blocked: 'The turn was blocked',
    abnormal: 'The turn ended abnormally',
    testOk: 'Popup position and styling are working',
    testWaiting: 'How a waiting notice looks',
  },
};

export function clampInt(value, fallback, min, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, Math.round(number)));
}

export function normalizeSettings(raw, base = DEFAULT_SETTINGS) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const fallback = { ...DEFAULT_SETTINGS, ...(base && typeof base === 'object' ? base : {}) };
  const bool = (value, fallbackValue) => typeof value === 'boolean' ? value : Boolean(fallbackValue);
  const exempt = Array.isArray(input.exemptPresets) ? input.exemptPresets : fallback.exemptPresets;
  const exemptPresets = [];
  if (Array.isArray(exempt)) {
    for (const item of exempt) {
      if (typeof item !== 'string') continue;
      const id = item.trim();
      if (!id || id === 'deep-ptc' || exemptPresets.includes(id)) continue;
      exemptPresets.push(id);
    }
  }
  return {
    enabled: bool(input.enabled, fallback.enabled),
    onCompleted: bool(input.onCompleted, fallback.onCompleted),
    onError: bool(input.onError, fallback.onError),
    onWaiting: bool(input.onWaiting, fallback.onWaiting),
    popupPolicy: input.popupPolicy === 'away' ? 'away' : (input.popupPolicy === 'always' ? 'always' : (fallback.popupPolicy === 'away' ? 'away' : 'always')),
    durationMs: clampInt(input.durationMs, clampInt(fallback.durationMs, DEFAULT_SETTINGS.durationMs, 3000, 20000), 3000, 20000),
    language: input.language === 'en' ? 'en' : (input.language === 'zh' ? 'zh' : (fallback.language === 'en' ? 'en' : 'zh')),
    exemptPresets,
  };
}

export function pickSettingsPatch(raw) {
  const input = raw && typeof raw === 'object' ? raw : {};
  const patch = {};
  for (const key of ['enabled', 'onCompleted', 'onError', 'onWaiting', 'popupPolicy', 'durationMs', 'language', 'exemptPresets']) {
    if (Object.prototype.hasOwnProperty.call(input, key)) patch[key] = input[key];
  }
  return patch;
}

export function modeGate(preset, settings) {
  if (preset === 'deep-ptc') return { allowed: false, reason: 'deep-ptc' };
  if (preset && Array.isArray(settings?.exemptPresets) && settings.exemptPresets.includes(preset)) {
    return { allowed: false, reason: 'mode-excluded' };
  }
  return { allowed: true, reason: null };
}

export function classifyTurnEnd(reasonKind) {
  if (reasonKind === 'completed') return 'completed';
  if (reasonKind === 'error' || reasonKind === 'max-tokens' || reasonKind === 'blocked') return 'error';
  return null;
}

export function isUserFacingSession(session) {
  const origin = session?.header?.origin;
  return origin !== 'subagent' && origin !== 'side';
}

export function sessionTitle(session, lang = 'zh') {
  const header = session?.header ?? {};
  const direct = header.label || header.title;
  if (typeof direct === 'string' && direct.trim()) return direct.trim().slice(0, 120);
  const cwd = String(header.cwd ?? session?.cwd ?? '').replace(/[\\/]+$/u, '');
  const folder = cwd ? basename(cwd.replaceAll('\\', '/')) : '';
  return folder || (TEXT[lang] ?? TEXT.zh).unnamed;
}

export function sessionMode(session, agentPresets) {
  let preset = null;
  try {
    if (typeof agentPresets?.presetForSession === 'function') {
      preset = agentPresets.presetForSession(session) ?? null;
    }
  } catch {
    preset = null;
  }
  if (!preset) preset = session?.header?.agentPreset ?? null;
  return typeof preset === 'string' && preset.trim() ? preset.trim() : null;
}

export function modeLabel(preset, lang = 'zh') {
  if (!preset) return lang === 'zh' ? '未知模式' : 'Unknown mode';
  const known = PRESET_LABELS[preset];
  if (known) return known[lang] ?? known.zh;
  return preset;
}

export function reasonDetail(reasonKind, lang = 'zh') {
  const words = TEXT[lang] ?? TEXT.zh;
  if (reasonKind === 'error') return words.errorDetail;
  if (reasonKind === 'max-tokens') return words.maxTokens;
  if (reasonKind === 'blocked') return words.blocked;
  return words.abnormal;
}

export function waitingMetaTitle(subtype, lang = 'zh') {
  const words = TEXT[lang] ?? TEXT.zh;
  if (subtype === 'approval') return words.approval;
  if (subtype === 'question') return words.question;
  if (subtype === 'plan') return words.plan;
  return words.generic;
}

export function buildNotice({ id, kind, subtype, session, preset, detail = '', toolName = '', test = false, lang = 'zh' }) {
  const words = TEXT[lang] ?? TEXT.zh;
  const title = test
    ? words.test
    : kind === 'completed'
      ? words.completed
      : kind === 'error'
        ? words.error
        : waitingMetaTitle(subtype, lang);
  const finalDetail = test
    ? (kind === 'waiting' ? words.testWaiting : words.testOk)
    : (detail || (kind === 'error' ? reasonDetail(subtype, lang) : (kind === 'waiting' && subtype === 'approval' && toolName ? `${words.tool}${toolName}` : '')));
  const kicker = test ? words.testKicker : `${words.kicker} · ${modeLabel(preset, lang)}`;
  return {
    id,
    kind,
    subtype: subtype ?? kind,
    sessionId: session?.id ?? null,
    sessionTitle: test ? words.testSession : sessionTitle(session, lang),
    preset: preset ?? null,
    toolName: toolName || '',
    lang: lang === 'en' ? 'en' : 'zh',
    kicker,
    title,
    subtitle: test ? words.testSession : sessionTitle(session, lang),
    detail: finalDetail,
    action: words.action,
    test,
  };
}

export function recentStatusLabel(status) {
  switch (status) {
    case 'queued': return '排队中';
    case 'shown': return '已弹出';
    case 'dismissed': return '已收起';
    case 'clicked': return '已打开';
    case 'skipped': return '已跳过';
    case 'fallback': return '页内提示';
    case 'failed': return '弹出失败';
    case 'cancelled': return '已取消';
    default: return status ?? '';
  }
}

export function modeRows(rows, settings) {
  const map = new Map();
  const add = (id, row) => {
    if (!id) return;
    const known = PRESET_LABELS[id];
    const fallbackName = known?.zh ?? id;
    map.set(id, {
      id,
      name: row?.name ?? fallbackName,
      labelZh: known?.zh ?? row?.name ?? id,
      labelEn: known?.en ?? row?.name ?? id,
      broken: typeof row?.broken === 'string' ? row.broken : null,
    });
  };
  for (const id of BASE_PRESETS) add(id);
  for (const row of Array.isArray(rows) ? rows : []) add(row?.id, row);
  const order = new Map(BASE_PRESETS.map((id, index) => [id, index]));
  return [...map.values()]
    .sort((a, b) => (order.get(a.id) ?? 100) - (order.get(b.id) ?? 100) || a.id.localeCompare(b.id))
    .map(row => ({
      ...row,
      locked: row.id === 'deep-ptc',
      excluded: row.id === 'deep-ptc' || settings.exemptPresets.includes(row.id),
    }));
}
