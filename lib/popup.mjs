import { spawn } from 'node:child_process';

const IDLE_MS = 180_000;
const COOLDOWN_MS = 60_000;
const MAX_FAILURES = 3;

export class PopupManager {
  constructor(options = {}) {
    this.scriptPath = options.scriptPath;
    this.logger = options.logger ?? console;
    this.onEvent = options.onEvent ?? (() => {});
    this.spawnImpl = options.spawnImpl ?? spawn;
    this.platform = options.platform ?? process.platform;
    this.supported = options.supported ?? (this.platform === 'win32');
    this.appName = options.appName ?? 'DeepSeek Harness';
    this.now = options.now ?? Date.now;
    this.idleMs = options.idleMs ?? IDLE_MS;
    this.cooldownMs = options.cooldownMs ?? COOLDOWN_MS;
    this.failures = 0;
    this.cooldownUntil = 0;
    this.queue = [];
    this.current = undefined;
    this.child = undefined;
    this.ready = false;
    this.showSent = false;
    this.stdoutBuf = '';
    this.idleTimer = undefined;
    this.stopped = false;
  }

  get diagnostics() {
    return {
      supported: this.supported,
      running: Boolean(this.child),
      ready: this.ready,
      failures: this.failures,
      queued: this.queue.length,
      currentId: this.current?.id ?? null,
    };
  }

  notify(item, options = {}) {
    if (this.stopped) return;
    const entry = { ...item, forceShow: options.forceShow === true || item.forceShow === true };
    if (!this.supported) {
      this.onEvent({ type: 'fallback', item: entry, reason: 'unsupported' });
      return;
    }
    this.queue.push(entry);
    this.pump();
  }

  pump() {
    if (this.stopped || this.current) return;
    this.clearIdle();
    if (this.queue.length === 0) {
      this.scheduleIdle();
      return;
    }
    if (this.now() < this.cooldownUntil) {
      const item = this.queue.shift();
      this.onEvent({ type: 'fallback', item, reason: 'cooldown' });
      this.pump();
      return;
    }
    if (!this.ensureHelper()) {
      const item = this.queue.shift();
      this.onEvent({ type: 'fallback', item, reason: 'spawn-failed' });
      this.pump();
      return;
    }
    this.current = this.queue.shift();
    this.showSent = false;
    if (this.ready) this.sendShow();
  }

  ensureHelper() {
    if (this.child) return true;
    if (this.now() < this.cooldownUntil) return false;
    let child;
    try {
      child = this.spawnImpl('powershell.exe', [
        '-NoLogo', '-NoProfile', '-NonInteractive', '-STA', '-WindowStyle', 'Hidden',
        '-ExecutionPolicy', 'Bypass', '-File', this.scriptPath,
      ], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    } catch (error) {
      this.helperFailed(error);
      return false;
    }
    this.child = child;
    this.ready = false;
    this.stdoutBuf = '';
    try {
      child.stdout?.setEncoding?.('utf8');
      child.stderr?.setEncoding?.('utf8');
      child.stdout?.on?.('data', chunk => this.onStdout(chunk));
      child.stderr?.on?.('data', chunk => {
        const text = String(chunk).trim().slice(0, 300);
        if (text) this.logger.warn?.(`[dsh-run-notifier] popup helper: ${text}`);
      });
      child.stdin?.on?.('error', () => {});
      child.on?.('error', error => {
        if (this.child === child) this.helperFailed(error);
      });
      child.on?.('exit', (code, signal) => {
        if (this.child !== child) return;
        this.helperFailed(new Error(`popup helper exited (${code ?? signal ?? 'unknown'})`));
      });
    } catch (error) {
      this.helperFailed(error);
      return false;
    }
    return true;
  }

  write(message, child = this.child) {
    if (!child?.stdin) return false;
    try {
      child.stdin.write(`${JSON.stringify(message)}\n`);
      return true;
    } catch (error) {
      this.logger.warn?.(`[dsh-run-notifier] popup write failed: ${error?.message ?? error}`);
      return false;
    }
  }

  sendShow() {
    const item = this.current;
    if (!item || this.showSent || !this.ready || !this.child) return;
    this.showSent = true;
    const moreCount = this.queue.length;
    const moreLabel = moreCount > 0
      ? (item.lang === 'en'
        ? `${moreCount} more notice${moreCount === 1 ? '' : 's'}`
        : `另有 ${moreCount} 条提醒`)
      : '';
    const ok = this.write({
      op: 'show',
      id: item.id,
      sessionId: item.sessionId ?? null,
      kind: item.kind,
      kicker: item.kicker,
      title: item.title,
      subtitle: item.subtitle ?? '',
      detail: item.detail ?? '',
      action: item.action ?? '去 DSH 处理',
      durationMs: item.durationMs ?? 8000,
      moreCount,
      moreLabel,
      lang: item.lang ?? 'zh',
      app: this.appName,
      unlessApp: item.unlessApp ?? '',
    });
    if (!ok) this.helperFailed(new Error('could not write to popup helper'));
  }

  onStdout(chunk) {
    this.stdoutBuf += String(chunk);
    let index;
    while ((index = this.stdoutBuf.indexOf('\n')) >= 0) {
      const line = this.stdoutBuf.slice(0, index).trim();
      this.stdoutBuf = this.stdoutBuf.slice(index + 1);
      if (!line) continue;
      let message;
      try { message = JSON.parse(line); } catch { continue; }
      this.handleMessage(message);
    }
  }

  handleMessage(message) {
    if (!message || typeof message !== 'object') return;
    if (message.event === 'ready') {
      if (!this.child) return;
      this.ready = true;
      this.failures = 0;
      this.sendShow();
      return;
    }
    const item = this.current;
    if (!item || message.id !== item.id) return;
    if (message.event === 'shown') {
      this.onEvent({ type: 'shown', item });
    } else if (message.event === 'click') {
      this.onEvent({ type: 'clicked', item, sessionId: message.sessionId ?? item.sessionId });
      this.finishCurrent();
    } else if (message.event === 'dismiss') {
      this.onEvent({ type: 'dismissed', item, reason: message.reason ?? 'timeout' });
      this.finishCurrent();
    } else if (message.event === 'skipped') {
      this.onEvent({ type: 'skipped', item, reason: message.reason ?? 'foreground' });
      this.finishCurrent();
    } else if (message.event === 'error') {
      this.onEvent({ type: 'failed', item, message: message.message ?? 'popup error' });
      this.finishCurrent();
    }
  }

  finishCurrent() {
    this.current = undefined;
    this.showSent = false;
    this.pump();
  }

  close(id) {
    if (this.current?.id === id) {
      if (this.child && this.ready) {
        this.write({ op: 'close', id });
      } else {
        const item = this.current;
        this.current = undefined;
        this.showSent = false;
        this.onEvent({ type: 'dismissed', item, reason: 'closed' });
        this.pump();
      }
      return;
    }
    const index = this.queue.findIndex(item => item.id === id);
    if (index >= 0) {
      const [item] = this.queue.splice(index, 1);
      this.onEvent({ type: 'dismissed', item, reason: 'closed' });
    }
  }

  closeSession(sessionId, reason = 'closed') {
    if (!sessionId) return;
    if (this.current?.sessionId === sessionId) {
      if (this.child && this.ready) this.write({ op: 'close', id: this.current.id });
      else {
        const item = this.current;
        this.current = undefined;
        this.showSent = false;
        this.onEvent({ type: 'dismissed', item, reason });
        this.pump();
      }
    }
    const remaining = [];
    for (const item of this.queue) {
      if (item.sessionId === sessionId) this.onEvent({ type: 'dismissed', item, reason });
      else remaining.push(item);
    }
    this.queue = remaining;
  }

  clear(reason = 'cleared') {
    const current = this.current;
    this.current = undefined;
    this.showSent = false;
    if (current) {
      if (this.child && this.ready) this.write({ op: 'close', id: current.id });
      else this.onEvent({ type: 'dismissed', item: current, reason });
    }
    for (const item of this.queue.splice(0)) this.onEvent({ type: 'dismissed', item, reason });
  }

  helperFailed(error) {
    const child = this.child;
    this.child = undefined;
    this.ready = false;
    this.showSent = false;
    this.failures += 1;
    if (this.failures >= MAX_FAILURES) this.cooldownUntil = this.now() + this.cooldownMs;
    this.logger.warn?.(`[dsh-run-notifier] popup helper failed: ${error?.message ?? error}`);
    if (child) {
      try { child.kill?.(); } catch { /* already gone */ }
    }
    if (this.current) {
      const item = this.current;
      this.current = undefined;
      this.onEvent({ type: 'failed', item, message: String(error?.message ?? error) });
    }
    this.pump();
  }

  stopHelper() {
    this.clearIdle();
    const child = this.child;
    this.child = undefined;
    this.ready = false;
    this.showSent = false;
    if (!child) return;
    try { this.write({ op: 'exit' }, child); } catch { /* already gone */ }
    try { child.stdin?.end?.(); } catch { /* already gone */ }
    try { child.kill?.(); } catch { /* already gone */ }
  }

  scheduleIdle() {
    if (this.idleTimer || !this.child) return;
    this.idleTimer = setTimeout(() => {
      this.idleTimer = undefined;
      if (!this.current && this.queue.length === 0) this.stopHelper();
    }, this.idleMs);
    this.idleTimer.unref?.();
  }

  clearIdle() {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = undefined;
    }
  }

  stop() {
    this.stopped = true;
    this.clearIdle();
    this.queue = [];
    this.current = undefined;
    this.stopHelper();
  }
}
