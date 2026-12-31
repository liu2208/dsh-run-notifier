import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalizeSettings } from './core.mjs';

export function createSettingsStore({ directory, defaults }) {
  const file = join(directory, 'settings.json');

  function load() {
    let stored = {};
    try {
      if (existsSync(file)) stored = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      stored = {};
    }
    return normalizeSettings({ ...(defaults ?? {}), ...(stored && typeof stored === 'object' ? stored : {}) }, defaults);
  }

  function save(next) {
    const normalized = normalizeSettings(next, defaults);
    mkdirSync(directory, { recursive: true });
    const temp = `${file}.${process.pid}.tmp`;
    writeFileSync(temp, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
    renameSync(temp, file);
    return normalized;
  }

  return { file, load, save };
}
