/**
 * File-based settings store — overrides .env without touching code.
 * Saved to config/settings.json (gitignored).
 * Changes to Anthropic key apply immediately.
 * Changes to DB credentials require a server restart.
 */
import fs from 'fs';
import path from 'path';

const SETTINGS_PATH = path.join(__dirname, '../../config/settings.json');

export interface AppSettings {
  anthropic: {
    apiKey: string;
    model: string;
  };
  db: {
    host: string;
    port: number;
    name: string;
    user: string;
    password: string;
  };
}

function readFile(): Partial<AppSettings> {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8')) as Partial<AppSettings>;
    }
  } catch {
    console.warn('[settings] Could not read settings.json, using env defaults');
  }
  return {};
}

function writeFile(data: Partial<AppSettings>): void {
  const dir = path.dirname(SETTINGS_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

export const settingsStore = {
  get(): Partial<AppSettings> {
    return readFile();
  },

  save(updates: Partial<AppSettings>): void {
    const current = readFile();
    const merged: Partial<AppSettings> = {
      ...current,
      anthropic: { ...current.anthropic, ...updates.anthropic } as AppSettings['anthropic'],
      db: { ...current.db, ...updates.db } as AppSettings['db'],
    };
    writeFile(merged);
  },

  getAnthropicKey(fallback: string): string {
    return readFile().anthropic?.apiKey || fallback;
  },
};
