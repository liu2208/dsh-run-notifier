window.__ModuleLoader__.load({
  id: 'dsh-run-notifier',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'dsh-run-notifier';
    const PANEL_ID = 'dsh-run-notifier';
    const API = 'api/dsh-run-notifier';

    const DICTS = {
      zh: {
        'entry.label': '运行提醒',
        'page.title': '运行提醒',
        'page.subtitle': '在其他模式跑完一轮或等待你确认时，于屏幕右下角提醒；深度 PTC 由它自己的弹窗处理，不会重复提醒。',
        'page.loading': '正在读取运行提醒设置…',
        'page.retry': '重试',
        'page.refresh': '刷新',
        'page.saved': '设置已保存。',
        'page.testSent': '测试提醒已发送。',
        'page.footnote': '弹窗只显示提醒类型、会话名和模式，不显示问题正文、工具参数或文件内容。点击弹窗只会把 DSH 带到前台并打开对应会话，不会代替你批准或回答。',
        'master.on': '已开启',
        'master.off': '已关闭',
        'master.label': '启用运行提醒',
        'status.ready': '桌面弹窗就绪',
        'status.idle': '桌面弹窗待启动',
        'status.fallback': '页内提示模式',
        'status.error': '辅助进程异常，已降级',
        'status.disabled': '提醒已关闭',
        'status.queue': '排队',
        'status.helper': '辅助进程',
        'status.version': '版本',
        'section.triggers': '提醒时机',
        'section.triggersDesc': '只对主会话生效；子代理、侧聊和用户主动中止的轮次不会弹出。',
        'triggers.completed': '本轮完成',
        'triggers.completedDesc': '一轮正常结束后，静置约 0.8 秒确认没有紧接着的新一轮，再弹出提醒。',
        'triggers.error': '异常结束',
        'triggers.errorDesc': '模型或工具出错、达到输出上限或被阻止时，弹出“本轮异常结束”。',
        'triggers.waiting': '等待用户确认',
        'triggers.waitingDesc': '工具审批、ask_user_question、计划审阅或其他阻塞等待持续约 1.2 秒后弹出；自动审批不会打扰。',
        'section.popup': '弹窗方式',
        'section.popupDesc': 'Windows 桌面版显示系统级右下角弹窗；网页版或其他平台退化为 DSH 页面内右下角提示。',
        'popup.policy': '弹出策略',
        'popup.always': '总是弹出',
        'popup.away': '仅 DSH 在后台时',
        'popup.duration': '停留时间',
        'popup.duration5000': '5 秒',
        'popup.duration8000': '8 秒',
        'popup.duration12000': '12 秒',
        'popup.note': 'Windows 桌面弹窗位于主屏工作区右下角，不抢键盘焦点；悬停暂停自动收起；同时来多条时逐条显示，并注明还有几条提醒。网页版或其他平台改为页内右下角提示，最多同时显示 3 条，不暂停倒计时。第一版不播放提示音。',
        'section.modes': '模式覆盖',
        'modes.desc': '深度 PTC 固定跳过。其他模式默认由本插件接管；如果某个模式以后装了别的弹窗提醒，可在这里把它设为“跳过”。',
        'modes.locked': '已有弹窗 · 跳过',
        'modes.lockedDesc': '深度 PTC 自带右下角弹窗和提示音，本插件不会重复弹出，也不会读取或修改它的状态。',
        'modes.takeover': '接管提醒',
        'modes.takeoverDesc': '当前没有发现该模式自带桌面弹窗，由本插件负责提醒。',
        'modes.skipped': '跳过',
        'modes.skippedDesc': '已标记为“已有弹窗”，本插件不会为该模式弹出提醒。',
        'modes.broken': '加载异常',
        'section.recent': '最近提醒',
        'recent.desc': '显示最近 20 条记录和跳过原因，方便确认有没有重复弹窗或漏弹。',
        'recent.empty': '还没有提醒记录。跑完一轮、触发确认，或点“测试完成提醒”试试。',
        'recent.testDone': '测试完成提醒',
        'recent.testWaiting': '测试待确认提醒',
        'recent.unknownSession': '未命名会话',
        'recent.testSession': '测试会话',
        'kind.test': '测试提醒',
        'kind.completed': '本轮已完成',
        'kind.error': '本轮异常结束',
        'kind.waiting': '等待用户确认',
        'kind.approval': '等待你批准',
        'kind.question': '等待你回答',
        'kind.plan': '计划等待你确认',
        'kind.generic': '等待你处理',
        'detail.error': '模型或工具执行出错',
        'detail.maxTokens': '输出达到长度上限',
        'detail.blocked': '本轮被阻止',
        'detail.abnormal': '本轮异常结束',
        'detail.tool': '工具：',
        'detail.testWaiting': '等待你确认时的弹窗样式',
        'detail.testOk': '弹窗位置与样式正常',
        'statusLabel.queued': '排队中',
        'statusLabel.shown': '已弹出',
        'statusLabel.dismissed': '已收起',
        'statusLabel.clicked': '已打开',
        'statusLabel.skipped': '已跳过',
        'statusLabel.fallback': '页内提示',
        'statusLabel.failed': '弹出失败',
        'statusLabel.cancelled': '已取消',
        'reason.deep-ptc': '深度 PTC 自带弹窗',
        'reason.mode-excluded': '该模式已设为跳过',
        'reason.foreground': 'DSH 在前台',
        'reason.timeout': '停留超时',
        'reason.close': '点了关闭',
        'reason.closed': '已关闭',
        'reason.resumed': '你已处理',
        'reason.user-message': '你发了新消息',
        'reason.new-turn': '已开始新一轮',
        'reason.disabled': '总开关已关闭',
        'reason.session-closed': '会话已关闭',
        'reason.cooldown': '辅助进程冷却中',
        'reason.unsupported': '当前平台不支持系统弹窗',
        'reason.spawn-failed': '辅助进程启动失败',
        'reason.error': '辅助进程出错',
        'toast.region': '运行提醒',
        'toast.close': '关闭提醒',
        'toast.open': '去 DSH 处理',
        'toast.testKicker': '运行提醒 · 测试',
      },
      en: {
        'entry.label': 'Run notifier',
        'page.title': 'Run notifier',
        'page.subtitle': 'Shows a bottom-right notice when other modes finish a turn or wait for your confirmation. Deep PTC keeps its own popups and is never duplicated.',
        'page.loading': 'Reading Run notifier settings…',
        'page.retry': 'Retry',
        'page.refresh': 'Refresh',
        'page.saved': 'Settings saved.',
        'page.testSent': 'Test notice sent.',
        'page.footnote': 'Notices show only the reminder type, session title, and mode. They never include question text, tool arguments, or file contents. Clicking a notice only brings DSH forward and opens the session; it never approves or answers for you.',
        'master.on': 'On',
        'master.off': 'Off',
        'master.label': 'Enable Run notifier',
        'status.ready': 'Desktop popup ready',
        'status.idle': 'Desktop popup idle',
        'status.fallback': 'In-page notices',
        'status.error': 'Helper failed, fallback active',
        'status.disabled': 'Notifications off',
        'status.queue': 'Queued',
        'status.helper': 'Helper',
        'status.version': 'Version',
        'section.triggers': 'When to notify',
        'section.triggersDesc': 'Only primary sessions are considered. Subagents, side chats, and turns you stop yourself are ignored.',
        'triggers.completed': 'Turn finished',
        'triggers.completedDesc': 'After a turn completes, wait about 0.8 s to confirm no next turn starts immediately, then notify.',
        'triggers.error': 'Turn ended with an error',
        'triggers.errorDesc': 'Notify when the model or a tool fails, output reaches its limit, or the turn is blocked.',
        'triggers.waiting': 'Waiting for confirmation',
        'triggers.waitingDesc': 'Tool approval, ask_user_question, plan review, or another blocking wait lasting about 1.2 s. Auto-approved requests stay quiet.',
        'section.popup': 'Popup behavior',
        'section.popupDesc': 'Windows Desktop shows a system-level bottom-right popup. Web and other platforms fall back to an in-page notice at the bottom-right of DSH.',
        'popup.policy': 'Popup policy',
        'popup.always': 'Always',
        'popup.away': 'Only when DSH is in the background',
        'popup.duration': 'Stay visible',
        'popup.duration5000': '5 seconds',
        'popup.duration8000': '8 seconds',
        'popup.duration12000': '12 seconds',
        'popup.note': 'The Windows desktop popup sits at the bottom-right of the primary work area and does not take keyboard focus. Hover pauses auto-dismiss, and multiple notices are shown one at a time with a remaining count. Web and other platforms show up to 3 in-page notices at the bottom-right without pausing the timer. No sound in this version.',
        'section.modes': 'Mode coverage',
        'modes.desc': 'Deep PTC is always skipped. Other modes are handled by this plugin by default; if another popup plugin covers a mode later, mark it as skipped here.',
        'modes.locked': 'Has popups · skipped',
        'modes.lockedDesc': 'Deep PTC already provides bottom-right popups and sounds. This plugin never duplicates them or reads their state.',
        'modes.takeover': 'Handled here',
        'modes.takeoverDesc': 'No built-in desktop popup was found for this mode; Run notifier handles it.',
        'modes.skipped': 'Skipped',
        'modes.skippedDesc': 'Marked as already covered by another popup; Run notifier stays quiet for this mode.',
        'modes.broken': 'Load error',
        'section.recent': 'Recent notices',
        'recent.desc': 'The latest 20 records and skip reasons, useful for checking duplicates or missed notices.',
        'recent.empty': 'No notices yet. Finish a turn, trigger a confirmation, or send a test notice.',
        'recent.testDone': 'Test finished notice',
        'recent.testWaiting': 'Test waiting notice',
        'recent.unknownSession': 'Untitled session',
        'recent.testSession': 'Test session',
        'kind.test': 'Test notice',
        'kind.completed': 'Turn finished',
        'kind.error': 'Turn ended with an error',
        'kind.waiting': 'Waiting for confirmation',
        'kind.approval': 'Waiting for your approval',
        'kind.question': 'Waiting for your answer',
        'kind.plan': 'Plan waiting for review',
        'kind.generic': 'Waiting for you',
        'detail.error': 'The model or a tool failed',
        'detail.maxTokens': 'Output reached its limit',
        'detail.blocked': 'The turn was blocked',
        'detail.abnormal': 'The turn ended abnormally',
        'detail.tool': 'Tool: ',
        'detail.testWaiting': 'How a waiting notice looks',
        'detail.testOk': 'Popup position and styling are working',
        'statusLabel.queued': 'Queued',
        'statusLabel.shown': 'Shown',
        'statusLabel.dismissed': 'Dismissed',
        'statusLabel.clicked': 'Opened',
        'statusLabel.skipped': 'Skipped',
        'statusLabel.fallback': 'In-page',
        'statusLabel.failed': 'Failed',
        'statusLabel.cancelled': 'Cancelled',
        'reason.deep-ptc': 'Deep PTC has its own popups',
        'reason.mode-excluded': 'This mode is marked as skipped',
        'reason.foreground': 'DSH is in the foreground',
        'reason.timeout': 'Timed out',
        'reason.close': 'Closed by user',
        'reason.closed': 'Closed',
        'reason.resumed': 'Handled by you',
        'reason.user-message': 'You sent a new message',
        'reason.new-turn': 'A new turn started',
        'reason.disabled': 'Master switch is off',
        'reason.session-closed': 'Session closed',
        'reason.cooldown': 'Popup helper cooling down',
        'reason.unsupported': 'System popups unavailable on this platform',
        'reason.spawn-failed': 'Could not start popup helper',
        'reason.error': 'Popup helper error',
        'toast.region': 'Run notifier',
        'toast.close': 'Close notice',
        'toast.open': 'Open in DSH',
        'toast.testKicker': 'Run notifier · Test',
      },
    };

    const PRESET_NAMES = {
      standard: { zh: '标准模式', en: 'Standard' },
      ptc: { zh: 'PTC 模式', en: 'PTC' },
      cordis: { zh: 'Cordis 模式', en: 'Cordis' },
      minimal: { zh: '精简模式', en: 'Minimal' },
      chat: { zh: '聊天模式', en: 'Chat' },
      'deep-ptc': { zh: '深度 PTC 模式', en: 'Deep PTC' },
    };

    function useLocale(ctx) {
      const [, force] = React.useState(0);
      React.useEffect(() => {
        if (typeof ctx.locale?.subscribe !== 'function') return undefined;
        return ctx.locale.subscribe(() => force(value => value + 1));
      }, [ctx]);
      const raw = ctx.locale?.getLocale?.();
      const id = typeof raw === 'string' ? raw : String(raw?.active ?? raw?.id ?? raw?.locale ?? 'zh');
      const lang = id.toLowerCase().startsWith('zh') ? 'zh' : 'en';
      const t = (key, vars) => {
        let text = DICTS[lang][key] ?? DICTS.zh[key] ?? key;
        if (vars) {
          for (const name of Object.keys(vars)) text = text.split(`{${name}}`).join(String(vars[name]));
        }
        return text;
      };
      return { lang, t };
    }

    function RunNotifierIcon({ size = 16 }) {
      return h('svg', {
        viewBox: '0 0 16 16',
        width: size,
        height: size,
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        style: { display: 'block' },
      },
      h('path', { d: 'M8 2.2c-2.1 0-3.5 1.5-3.5 3.8v2.1L3.3 10c-.3.5.1 1.1.7 1.1h8c.6 0 1-.6.7-1.1L11.5 8.1V6c0-2.3-1.4-3.8-3.5-3.8Z' }),
      h('path', { d: 'M6.4 11.5c.2.8.8 1.3 1.6 1.3s1.4-.5 1.6-1.3' }),
      h('circle', { cx: 11.7, cy: 3.4, r: 1.25, fill: 'currentColor', stroke: 'none' }));
    }

    function Switch({ checked, onChange, disabled, label, describedBy }) {
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        'aria-describedby': describedBy,
        disabled,
        className: 'drn-switch',
        onClick: () => { if (!disabled) onChange(!checked); },
      }, h('span', { className: 'drn-switchTrack' }, h('span', { className: 'drn-switchThumb' })));
    }

    function Row({ title, desc, control }) {
      const descId = React.useId();
      const renderedControl = typeof control === 'function' ? control(descId) : control;
      return h('div', { className: 'drn-row' },
        h('div', { className: 'drn-rowText' },
          h('div', { className: 'drn-rowTitle' }, title),
          desc ? h('div', { className: 'drn-rowDesc', id: descId }, desc) : null),
        h('div', { className: 'drn-rowControl' }, renderedControl));
    }

    function Card({ title, desc, actions, children }) {
      const titleId = React.useId();
      return h('section', { className: 'drn-card', 'aria-labelledby': titleId },
        h('div', { className: 'drn-cardHead' },
          h('div', { className: 'drn-cardHeadText' },
            h('h2', { className: 'drn-cardTitle', id: titleId }, title),
            desc ? h('p', { className: 'drn-cardDesc' }, desc) : null),
          actions ? h('div', { className: 'drn-cardActions' }, actions) : null),
        h('div', { className: 'drn-cardBody' }, children));
    }

    function Badge({ tone = 'neutral', children }) {
      return h('span', { className: `drn-badge drn-badge-${tone}` },
        h('span', { className: 'drn-badgeDot', 'aria-hidden': 'true' }),
        children);
    }

    async function apiRequest(path, options = {}) {
      const headers = options.body === undefined ? undefined : { 'content-type': 'application/json' };
      const response = await fetch(`${API}/${path}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body),
        cache: 'no-store',
      });
      let body;
      try { body = await response.json(); } catch { body = undefined; }
      if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`);
      return body;
    }

    function modeName(mode, lang) {
      if (!mode) return lang === 'zh' ? '未知模式' : 'Unknown mode';
      const known = PRESET_NAMES[mode.id];
      if (known) return known[lang] ?? known.zh;
      return lang === 'zh' ? (mode.labelZh || mode.name || mode.id) : (mode.labelEn || mode.name || mode.id);
    }

    function statusTone(status) {
      if (status === 'shown' || status === 'clicked') return 'success';
      if (status === 'failed') return 'danger';
      if (status === 'skipped' || status === 'fallback') return 'warn';
      return 'neutral';
    }

    function noticeTitle(item, t) {
      if (item.test || item.title === '测试提醒' || item.title === 'Test notice') return t('kind.test');
      if (item.kind === 'completed') return t('kind.completed');
      if (item.kind === 'error') return t('kind.error');
      const map = { approval: 'kind.approval', question: 'kind.question', plan: 'kind.plan', generic: 'kind.generic' };
      return t(map[item.subtype] ?? 'kind.waiting');
    }

    function noticeDetail(item, t) {
      if (item.test || item.title === '测试提醒' || item.title === 'Test notice') {
        return item.kind === 'waiting' ? t('detail.testWaiting') : t('detail.testOk');
      }
      if (item.kind === 'error') {
        if (item.subtype === 'max-tokens') return t('detail.maxTokens');
        if (item.subtype === 'blocked') return t('detail.blocked');
        return t('detail.error');
      }
      if (item.kind === 'waiting' && item.subtype === 'approval' && item.toolName) {
        return `${t('detail.tool')}${item.toolName}`;
      }
      if (item.detail === '等待你确认时的弹窗样式') return t('detail.testWaiting');
      if (item.detail === '弹窗位置与样式正常') return t('detail.testOk');
      if (item.detail && item.detail.startsWith('工具：')) return `${t('detail.tool')}${item.detail.slice(3)}`;
      return item.detail || '';
    }

    function noticeKicker(item, t, lang) {
      if (item.test || item.title === '测试提醒' || item.title === 'Test notice') return t('toast.testKicker');
      return `${t('toast.region')} · ${modeName({ id: item.preset ?? 'unknown' }, lang)}`;
    }

    function displaySessionTitle(item, t) {
      const title = item.sessionTitle || item.subtitle || '';
      if (!title || title === '未命名会话' || title === 'Untitled session') return t('recent.unknownSession');
      if (title === '测试会话' || title === 'Test session') return t('recent.testSession');
      return title;
    }

    function formatRecordTime(at, lang) {
      const date = new Date(at);
      const now = new Date();
      const time = date.toLocaleTimeString(lang === 'zh' ? 'zh-CN' : 'en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      if (date.toDateString() === now.toDateString()) return time;
      const day = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      return `${day} ${time}`;
    }

    function RunNotifierPage({ ctx, refreshHub }) {
      const { lang, t } = useLocale(ctx);
      const [data, setData] = React.useState(null);
      const [loading, setLoading] = React.useState(true);
      const [error, setError] = React.useState('');
      const [busy, setBusy] = React.useState('');
      const [feedback, setFeedback] = React.useState('');
      const languageSynced = React.useRef('');

      const load = React.useCallback(async () => {
        setLoading(true);
        try {
          const next = await apiRequest('state');
          setData(next);
          setError('');
        } catch (cause) {
          setError(String(cause?.message ?? cause));
        } finally {
          setLoading(false);
        }
      }, []);

      React.useEffect(() => { load(); }, [load]);

      React.useEffect(() => {
        if (!refreshHub) return undefined;
        let timer;
        const unsubscribe = refreshHub.subscribe(() => {
          window.clearTimeout(timer);
          timer = window.setTimeout(() => { load(); }, 140);
        });
        return () => {
          window.clearTimeout(timer);
          unsubscribe();
        };
      }, [refreshHub, load]);

      React.useEffect(() => {
        if (!data) return;
        if (data.settings.language === lang) {
          languageSynced.current = lang;
          return;
        }
        if (languageSynced.current === lang) return;
        languageSynced.current = lang;
        let cancelled = false;
        apiRequest('settings', { method: 'POST', body: { language: lang } })
          .then(next => { if (!cancelled) setData(next); })
          .catch(() => { if (!cancelled) languageSynced.current = ''; });
        return () => { cancelled = true; };
      }, [lang, data]);

      const update = async (patch) => {
        if (busy) return;
        setBusy('settings');
        setFeedback('');
        try {
          const next = await apiRequest('settings', { method: 'POST', body: patch });
          setData(next);
          setError('');
          setFeedback(t('page.saved'));
        } catch (cause) {
          setError(String(cause?.message ?? cause));
        } finally {
          setBusy('');
        }
      };

      const sendTest = async (kind) => {
        if (busy) return;
        setBusy('test');
        setFeedback('');
        try {
          await apiRequest('test', { method: 'POST', body: { kind } });
          setFeedback(t('page.testSent'));
          window.setTimeout(() => { load(); }, 250);
        } catch (cause) {
          setError(String(cause?.message ?? cause));
        } finally {
          setBusy('');
        }
      };

      const style = h('style', { key: 'drn-page-style' }, PAGE_CSS);
      if (!data) {
        return h('div', { className: 'drn-page' }, style,
          h('div', { className: 'drn-shell' },
            h('div', { className: 'drn-hero' },
              h('div', { className: 'drn-heroMain' },
                h('div', { className: 'drn-heroIcon' }, h(RunNotifierIcon, { size: 24 })),
                h('div', { className: 'drn-heroText' },
                  h('h1', { className: 'drn-title' }, t('page.title')),
                  h('p', { className: 'drn-subtitle' }, t('page.subtitle'))))),
            error
              ? h('div', { className: 'drn-error', role: 'alert' },
                h('span', null, error),
                h('button', { type: 'button', className: 'drn-btn', onClick: load }, t('page.retry')))
              : h('div', { className: 'drn-loading', role: 'status' }, t('page.loading'))));
      }

      const settings = data.settings;
      const modes = data.modes ?? [];
      const recent = data.recent ?? [];
      const diag = data.diagnostics ?? {};
      const pending = Boolean(busy);
      const disabled = pending;

      let statusText = t('status.idle');
      let status = 'neutral';
      if (!settings.enabled) {
        statusText = t('status.disabled');
        status = 'neutral';
      } else if (diag.supported === false) {
        statusText = t('status.fallback');
        status = 'warn';
      } else if (diag.running && diag.ready) {
        statusText = t('status.ready');
        status = 'success';
      } else if ((diag.failures ?? 0) >= 3) {
        statusText = t('status.error');
        status = 'danger';
      }

      const toggleMode = (mode, handled) => {
        const current = Array.isArray(settings.exemptPresets) ? settings.exemptPresets : [];
        const next = handled ? current.filter(id => id !== mode.id) : [...current, mode.id];
        update({ exemptPresets: next });
      };

      const triggerRows = [
        ['onCompleted', 'triggers.completed', 'triggers.completedDesc'],
        ['onError', 'triggers.error', 'triggers.errorDesc'],
        ['onWaiting', 'triggers.waiting', 'triggers.waitingDesc'],
      ];
      const durations = [5000, 8000, 12000];
      if (!durations.includes(settings.durationMs)) durations.push(settings.durationMs);
      durations.sort((a, b) => a - b);

      return h('div', { className: 'drn-page' }, style,
        h('div', { className: 'drn-shell' },
          h('div', { className: 'drn-hero' },
            h('div', { className: 'drn-heroMain' },
              h('div', { className: 'drn-heroIcon' }, h(RunNotifierIcon, { size: 24 })),
              h('div', { className: 'drn-heroText' },
                h('h1', { className: 'drn-title' }, t('page.title')),
                h('p', { className: 'drn-subtitle' }, t('page.subtitle')))),
            h('div', { className: 'drn-heroControl' },
              h('span', { className: 'drn-heroSwitchLabel' }, settings.enabled ? t('master.on') : t('master.off')),
              h(Switch, {
                checked: settings.enabled,
                onChange: value => update({ enabled: value }),
                disabled,
                label: t('master.label'),
              }))),

          h('div', { className: 'drn-statusBar' },
            h(Badge, { tone: status }, statusText),
            h('span', { className: 'drn-statusItem' }, `${t('status.queue')} ${diag.queued ?? 0}`),
            h('span', { className: 'drn-statusItem' }, `${t('status.version')} ${data.version}`),
            h('span', { className: 'drn-spacer' }),
            h('button', { type: 'button', className: 'drn-btn', onClick: load, disabled: loading || pending }, t('page.refresh'))),

          error ? h('div', { className: 'drn-error', role: 'alert' },
            h('span', null, error),
            h('button', { type: 'button', className: 'drn-btn', onClick: load }, t('page.retry'))) : null,
          feedback ? h('div', { className: 'drn-feedback', role: 'status' }, feedback) : null,

          h(Card, { title: t('section.triggers'), desc: t('section.triggersDesc') },
            triggerRows.map(([key, titleKey, descKey]) => h(Row, {
              key,
              title: t(titleKey),
              desc: t(descKey),
              control: descId => h(Switch, {
                checked: Boolean(settings[key]),
                onChange: value => update({ [key]: value }),
                disabled: disabled || !settings.enabled,
                label: t(titleKey),
                describedBy: descId,
              }),
            }))),

          h(Card, { title: t('section.popup'), desc: t('section.popupDesc') },
            h(Row, {
              title: t('popup.policy'),
              control: h('div', { className: 'drn-seg', role: 'group', 'aria-label': t('popup.policy') },
                h('button', {
                  type: 'button',
                  className: 'drn-segBtn',
                  'aria-pressed': settings.popupPolicy === 'always',
                  disabled,
                  onClick: () => update({ popupPolicy: 'always' }),
                }, t('popup.always')),
                h('button', {
                  type: 'button',
                  className: 'drn-segBtn',
                  'aria-pressed': settings.popupPolicy === 'away',
                  disabled,
                  onClick: () => update({ popupPolicy: 'away' }),
                }, t('popup.away'))),
            }),
            h(Row, {
              title: t('popup.duration'),
              control: h('select', {
                className: 'drn-select',
                value: String(settings.durationMs),
                disabled,
                'aria-label': t('popup.duration'),
                onChange: event => update({ durationMs: Number(event.target.value) }),
              }, durations.map(value => h('option', { key: value, value: String(value) }, t(`popup.duration${value}`) === `popup.duration${value}` ? `${Math.round(value / 1000)} s` : t(`popup.duration${value}`)))),
            }),
            h('p', { className: 'drn-note' }, t('popup.note'))),

          h(Card, { title: t('section.modes'), desc: t('modes.desc') },
            h('div', { className: 'drn-modes' }, modes.map(mode => h('div', { key: mode.id, className: 'drn-modeRow' },
              h('div', { className: 'drn-modeInfo' },
                h('div', { className: 'drn-modeTitle' },
                  h('span', null, modeName(mode, lang)),
                  h('code', { className: 'drn-modeId' }, mode.id),
                  mode.broken ? h(Badge, { tone: 'danger' }, t('modes.broken')) : null),
                h('div', { className: 'drn-rowDesc' }, mode.locked ? t('modes.lockedDesc') : (mode.excluded ? t('modes.skippedDesc') : t('modes.takeoverDesc')))),
              mode.locked
                ? h(Badge, { tone: 'warn' }, t('modes.locked'))
                : h('div', { className: 'drn-modeControl' },
                  h('span', { className: 'drn-modeState' }, mode.excluded ? t('modes.skipped') : t('modes.takeover')),
                  h(Switch, {
                    checked: !mode.excluded,
                    onChange: value => toggleMode(mode, value),
                    disabled,
                    label: modeName(mode, lang),
                  })))))),

          h(Card, {
            title: t('section.recent'),
            desc: t('recent.desc'),
            actions: h(React.Fragment, null,
              h('button', { type: 'button', className: 'drn-btn', disabled: pending, onClick: () => sendTest('completed') }, t('recent.testDone')),
              h('button', { type: 'button', className: 'drn-btn', disabled: pending, onClick: () => sendTest('waiting') }, t('recent.testWaiting'))),
          },
          recent.length === 0
            ? h('div', { className: 'drn-empty' }, t('recent.empty'))
            : h('div', { className: 'drn-recent' }, recent.map(rec => {
              const mode = modes.find(row => row.id === rec.preset);
              const detail = noticeDetail(rec, t);
              const title = noticeTitle(rec, t);
              const sessionLabel = displaySessionTitle(rec, t);
              const reasonKey = rec.reason ? `reason.${rec.reason}` : '';
              const reason = rec.reason
                ? (reasonKey && (DICTS[lang][reasonKey] || DICTS.zh[reasonKey]) ? t(reasonKey) : rec.reason)
                : '';
              const time = formatRecordTime(rec.at, lang);
              return h('div', { key: rec.id, className: 'drn-recentItem' },
                h('div', { className: 'drn-recentTime' }, time),
                h('div', { className: 'drn-recentMain' },
                  h('div', { className: 'drn-recentTop' },
                    h('span', { className: 'drn-recentTitle' }, title),
                    rec.preset ? h('span', { className: 'drn-recentMeta' }, modeName(mode ?? { id: rec.preset }, lang)) : null,
                    h('span', { className: 'drn-recentMeta drn-recentSession', title: sessionLabel }, sessionLabel)),
                  detail ? h('div', { className: 'drn-rowDesc' }, detail) : null,
                  reason ? h('div', { className: 'drn-recentReason' }, reason) : null),
                h('div', { className: 'drn-recentSide' },
                  h(Badge, { tone: statusTone(rec.status) }, t(`statusLabel.${rec.status}`) || rec.status)));
            }))),

          h('div', { className: 'drn-foot' },
            h('p', { className: 'drn-note' }, t('page.footnote')))));
    }

    function createToastStore() {
      let toasts = [];
      const listeners = new Set();
      const emit = () => { for (const listener of [...listeners]) listener(); };
      return {
        get() { return toasts; },
        subscribe(listener) {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        push(item) {
          toasts = [...toasts.filter(row => row.id !== item.id), item].slice(-3);
          emit();
        },
        remove(id) {
          toasts = toasts.filter(row => row.id !== id);
          emit();
        },
      };
    }

    function ToastStack({ ctx, store, openSession }) {
      const { lang, t } = useLocale(ctx);
      const [toasts, setToasts] = React.useState(() => store.get());
      const timers = React.useRef(new Map());

      React.useEffect(() => store.subscribe(() => setToasts(store.get())), [store]);
      React.useEffect(() => {
        for (const item of toasts) {
          if (timers.current.has(item.id)) continue;
          const timer = window.setTimeout(() => {
            timers.current.delete(item.id);
            store.remove(item.id);
          }, item.durationMs ?? 8000);
          timers.current.set(item.id, timer);
        }
        for (const [id, timer] of [...timers.current.entries()]) {
          if (!toasts.some(item => item.id === id)) {
            window.clearTimeout(timer);
            timers.current.delete(id);
          }
        }
      }, [toasts, store]);
      React.useEffect(() => () => {
        for (const timer of timers.current.values()) window.clearTimeout(timer);
        timers.current.clear();
      }, []);

      if (toasts.length === 0) return null;
      return h(React.Fragment, null,
        h('style', { key: 'drn-toast-style' }, TOAST_CSS),
        h('div', { className: 'drn-toasts', role: 'region', 'aria-label': t('toast.region') },
          toasts.map(item => {
            const title = noticeTitle(item, t);
            const subtitle = displaySessionTitle(item, t);
            const detail = noticeDetail(item, t);
            const kicker = noticeKicker(item, t, lang);
            return h('div', {
              key: item.id,
              className: `drn-toast drn-toast-${item.kind}`,
              role: 'status',
            },
            h('button', {
              type: 'button',
              className: 'drn-toastMain',
              onClick: () => {
                if (item.sessionId) openSession(item.sessionId);
                store.remove(item.id);
              },
            },
            h('span', { className: 'drn-toastAccent', 'aria-hidden': 'true' }),
            h('span', { className: 'drn-toastBody' },
              h('span', { className: 'drn-toastTitle' }, title),
              subtitle ? h('span', { className: 'drn-toastSub' }, subtitle) : null,
              detail ? h('span', { className: 'drn-toastDetail' }, detail) : null,
              h('span', { className: 'drn-toastFoot' }, item.sessionId ? `${kicker} · ${t('toast.open')} →` : kicker))),
            h('button', {
              type: 'button',
              className: 'drn-toastClose',
              'aria-label': t('toast.close'),
              onClick: () => store.remove(item.id),
            }, '×'));
          })));
    }

    const PAGE_CSS = `
      .drn-page { height: 100%; min-height: 0; overflow: auto; container-type: inline-size; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-family: var(--dsw-font-family, inherit); box-sizing: border-box; }
      .drn-page * { box-sizing: border-box; }
      .drn-shell { max-width: 960px; margin: 0 auto; padding: clamp(24px, 4vw, 48px); }
      .drn-hero { display: flex; align-items: flex-start; justify-content: space-between; gap: 20px; padding: 2px 0 0; }
      .drn-heroMain { display: flex; gap: 12px; min-width: 0; align-items: flex-start; }
      .drn-heroIcon { flex: none; width: 40px; height: 40px; border-radius: 10px; border: 0.5px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-brand-primary); display: flex; align-items: center; justify-content: center; }
      .drn-heroText { min-width: 0; }
      .drn-title { margin: 0; font-size: 20px; line-height: 28px; font-weight: 500; letter-spacing: -0.1px; }
      .drn-subtitle { margin: 4px 0 0; max-width: 62em; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 20px; }
      .drn-heroControl { flex: none; display: inline-flex; align-items: center; gap: 8px; padding-top: 4px; }
      .drn-heroSwitchLabel { color: var(--dsw-alias-label-secondary); font-size: 12.5px; white-space: nowrap; }
      .drn-statusBar { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin: 14px 0 0; min-height: 32px; }
      .drn-statusItem { color: var(--dsw-alias-label-tertiary); font-size: 12px; white-space: nowrap; }
      .drn-spacer { flex: 1; }
      .drn-error, .drn-feedback { position: sticky; top: 8px; z-index: 3; display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-top: 12px; padding: 10px 12px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: 10px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 12.5px; line-height: 18px; }
      .drn-feedback { border-color: var(--dsw-alias-state-success-primary); }
      .drn-loading { margin-top: 18px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
      .drn-card { margin-top: 16px; padding: 18px 20px 16px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-xl, 16px); background: var(--dsw-alias-bg-layer-1); }
      .drn-cardHead { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
      .drn-cardHeadText { min-width: 220px; flex: 1; }
      .drn-cardTitle { margin: 0; font-size: 14px; line-height: 22px; font-weight: 600; }
      .drn-cardDesc { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 19px; }
      .drn-cardActions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
      .drn-cardBody { margin-top: 10px; }
      .drn-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 12px 0; }
      .drn-row + .drn-row { border-top: 0.5px solid var(--dsw-alias-border-l1); }
      .drn-rowText { min-width: 0; flex: 1; }
      .drn-rowTitle { font-size: 13.5px; line-height: 20px; font-weight: 600; }
      .drn-rowDesc { margin-top: 2px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 19px; }
      .drn-rowControl { flex: none; display: flex; align-items: center; justify-content: flex-end; max-width: 100%; }
      .drn-note { margin: 10px 0 0; color: var(--dsw-alias-label-tertiary); font-size: 12px; line-height: 19px; }
      .drn-switch { box-sizing: border-box; width: 36px; height: 20px; padding: 2px; margin: 0; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3); cursor: pointer; display: inline-flex; align-items: center; flex: none; }
      .drn-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); }
      .drn-switch:disabled { opacity: 0.5; cursor: default; }
      .drn-switchTrack { position: relative; display: block; width: 100%; height: 100%; }
      .drn-switchThumb { position: absolute; left: 0; top: 0; width: 16px; height: 16px; border-radius: 50%; background: var(--dsw-alias-switch-thumb); transition: transform 120ms ease, background 120ms ease; }
      .drn-switch[aria-checked="true"] .drn-switchThumb { background: var(--dsw-alias-label-primary-foreground); transform: translateX(16px); }
      .drn-switch:focus-visible, .drn-btn:focus-visible, .drn-segBtn:focus-visible, .drn-select:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 2px; }
      .drn-seg { display: inline-flex; align-items: center; gap: 2px; padding: 2px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 9px; background: var(--dsw-alias-bg-layer-2); }
      .drn-segBtn { appearance: none; border: 0; background: transparent; color: var(--dsw-alias-label-secondary); border-radius: 7px; padding: 5px 11px; font: inherit; font-size: 12.5px; line-height: 18px; cursor: pointer; white-space: nowrap; }
      .drn-segBtn[aria-pressed="true"] { background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-weight: 600; }
      .drn-segBtn:disabled { opacity: 0.5; cursor: default; }
      .drn-select { height: 32px; padding: 0 10px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font: inherit; font-size: 12.5px; }
      .drn-btn { appearance: none; min-height: 32px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 8px; background: transparent; color: var(--dsw-alias-label-primary); padding: 0 12px; font: inherit; font-size: 12.5px; line-height: 18px; cursor: pointer; white-space: nowrap; }
      .drn-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      .drn-btn:disabled { opacity: 0.5; cursor: default; }
      .drn-badge { display: inline-flex; align-items: center; gap: 5px; padding: 1px 8px; border: 0.5px solid var(--dsw-alias-border-l2); border-radius: 999px; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 18px; white-space: nowrap; flex: none; }
      .drn-badgeDot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-label-tertiary); flex: none; }
      .drn-badge-success .drn-badgeDot { background: var(--dsw-alias-state-success-primary); }
      .drn-badge-warn .drn-badgeDot { background: var(--dsw-alias-state-warn-primary); }
      .drn-badge-danger .drn-badgeDot { background: var(--dsw-alias-state-error-primary); }
      .drn-modes { display: flex; flex-direction: column; }
      .drn-modeRow { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 11px 0; }
      .drn-modeRow + .drn-modeRow { border-top: 0.5px solid var(--dsw-alias-border-l1); }
      .drn-modeInfo { min-width: 0; flex: 1; }
      .drn-modeTitle { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; font-size: 13.5px; line-height: 20px; font-weight: 600; }
      .drn-modeId { padding: 0 5px; border-radius: 5px; background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-tertiary); font-family: var(--ds-font-family-code, ui-monospace, monospace); font-size: 11px; line-height: 18px; font-weight: 400; }
      .drn-modeControl { display: flex; align-items: center; gap: 8px; flex: none; }
      .drn-modeState { color: var(--dsw-alias-label-secondary); font-size: 12px; white-space: nowrap; }
      .drn-empty { padding: 18px 0 8px; color: var(--dsw-alias-label-tertiary); font-size: 12.5px; line-height: 20px; }
      .drn-recent { display: flex; flex-direction: column; }
      .drn-recentItem { display: grid; grid-template-columns: 66px minmax(0, 1fr) auto; align-items: start; gap: 12px; padding: 11px 0; }
      .drn-recentItem + .drn-recentItem { border-top: 0.5px solid var(--dsw-alias-border-l1); }
      .drn-recentTime { color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 20px; font-variant-numeric: tabular-nums; white-space: nowrap; }
      .drn-recentMain { min-width: 0; }
      .drn-recentTop { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; }
      .drn-recentTitle { font-size: 13px; line-height: 20px; font-weight: 600; }
      .drn-recentMeta { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 20px; }
      .drn-recentSession { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 240px; }
      .drn-recentReason { margin-top: 3px; color: var(--dsw-alias-label-tertiary); font-size: 11.5px; line-height: 17px; }
      .drn-recentSide { padding-top: 1px; }
      .drn-foot { margin-top: 16px; padding: 0 2px; }
      @container (max-width: 640px) {
        .drn-shell { padding: 18px 14px 36px; }
        .drn-hero { flex-direction: column; gap: 12px; }
        .drn-heroControl { padding-top: 0; }
        .drn-card { padding: 16px 14px 14px; }
        .drn-row { flex-wrap: wrap; align-items: flex-start; gap: 10px 12px; }
        .drn-rowControl { max-width: 100%; }
        .drn-seg { flex-wrap: wrap; }
        .drn-modeRow { flex-wrap: wrap; align-items: flex-start; }
        .drn-recentItem { grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; }
        .drn-recentTime { grid-column: 1 / -1; line-height: 16px; }
      }
    `;

    const TOAST_CSS = `
      .drn-toasts { position: fixed; right: 18px; bottom: 18px; z-index: 2000; display: flex; flex-direction: column; gap: 10px; width: min(380px, calc(100vw - 28px)); pointer-events: none; }
      .drn-toast { pointer-events: auto; display: flex; align-items: flex-start; border: 0; border-radius: var(--dsw-radius-lg, 12px); background: var(--dsw-alias-toast-bg); color: var(--dsw-alias-toast-label); box-shadow: var(--dsw-shadow-lv3); overflow: hidden; }
      .drn-toastMain { flex: 1; min-width: 0; display: flex; align-items: stretch; gap: 11px; padding: 12px 4px 11px 0; border: 0; background: transparent; color: inherit; text-align: left; cursor: pointer; font: inherit; }
      .drn-toastMain:focus-visible, .drn-toastClose:focus-visible { outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-alias-toast-action); outline-offset: -2px; }
      .drn-toastAccent { flex: none; width: 4px; border-radius: 0 3px 3px 0; background: var(--dsw-alias-toast-action); }
      .drn-toast-completed .drn-toastAccent { background: var(--dsw-alias-state-success-primary); }
      .drn-toast-error .drn-toastAccent { background: var(--dsw-alias-state-error-primary); }
      .drn-toast-waiting .drn-toastAccent { background: var(--dsw-alias-state-warn-primary); }
      .drn-toastBody { flex: 1; min-width: 0; display: block; }
      .drn-toastTitle { display: block; font-size: 13.5px; line-height: 19px; font-weight: 650; }
      .drn-toastSub { display: block; margin-top: 3px; font-size: 12.5px; line-height: 18px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .drn-toastDetail { display: block; margin-top: 2px; font-size: 12px; line-height: 18px; opacity: 0.82; }
      .drn-toastFoot { display: block; margin-top: 7px; color: var(--dsw-alias-toast-action); font-size: 11.5px; line-height: 17px; }
      .drn-toastClose { appearance: none; flex: none; width: 28px; height: 28px; margin: 8px 8px 0 0; border: 0; border-radius: 7px; background: transparent; color: var(--dsw-alias-toast-label); opacity: 0.72; font-size: 18px; line-height: 24px; cursor: pointer; }
      .drn-toastClose:hover { opacity: 1; }
    `;

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS), 'run-notifier: locale');
        const store = createToastStore();
        const refreshHub = {
          listeners: new Set(),
          subscribe(listener) {
            this.listeners.add(listener);
            return () => this.listeners.delete(listener);
          },
          notify() {
            for (const listener of [...this.listeners]) listener();
          },
        };
        const openSession = (sessionId) => {
          if (!sessionId) return;
          try {
            const workspace = ctx.get?.('uiWorkspace');
            if (typeof workspace?.openSession === 'function') workspace.openSession(sessionId);
          } catch (error) {
            console.warn('[dsh-run-notifier] could not open the session', error);
          }
        };

        ctx.effect(() => {
          if (typeof EventSource !== 'function') return () => {};
          let source;
          try {
            const url = new URL(`${API}/events`, document.baseURI).href;
            source = new EventSource(url);
          } catch {
            return () => {};
          }
          source.onmessage = event => {
            let message;
            try { message = JSON.parse(event.data); } catch { return; }
            if (message?.type === 'open' && typeof message.sessionId === 'string') {
              openSession(message.sessionId);
            } else if (message?.type === 'toast' && message.item) {
              store.push(message.item);
            } else if (message?.type === 'records') {
              refreshHub.notify();
            }
          };
          return () => { try { source.close(); } catch { /* already closed */ } };
        }, 'run-notifier: event bridge');

        ctx.effect(() => {
          if (typeof ctx.locale?.subscribe !== 'function') return undefined;
          let last = '';
          const sync = () => {
            const raw = ctx.locale.getLocale?.();
            const id = typeof raw === 'string' ? raw : String(raw?.active ?? raw?.id ?? 'zh');
            const language = id.toLowerCase().startsWith('zh') ? 'zh' : 'en';
            if (language === last) return;
            last = language;
            fetch(`${API}/settings`, {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ language }),
              cache: 'no-store',
            }).catch(() => { last = ''; });
          };
          const unsubscribe = ctx.locale.subscribe(sync);
          sync();
          return () => { try { unsubscribe?.(); } catch { /* already gone */ } };
        }, 'run-notifier: language sync');

        const Icon = ({ size }) => h(RunNotifierIcon, { size: size ?? 16 });
        const Page = () => h(RunNotifierPage, { ctx, refreshHub });
        const Overlay = () => h(ToastStack, { ctx, store, openSession });

        ctx.effect(() => {
          const disposers = [
            ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
              name: 'sidebar.panellist',
              id: PANEL_ID,
              order: 40,
              label: () => ctx.locale.bind(NS)('entry.label'),
            }, Icon)),
            ctx.slots.inject('main', () => ctx.slots.register({
              name: 'main',
              key: PANEL_ID,
            }, Page)),
            ctx.slots.inject('shell.overlay', () => ctx.slots.register({
              name: 'shell.overlay',
              id: 'dsh-run-notifier.toasts',
              order: 90,
            }, Overlay)),
          ];
          return () => {
            for (const dispose of disposers) {
              try { dispose(); } catch { /* already gone */ }
            }
          };
        }, 'run-notifier: ui mounts');
      },
    };
  },
});
