// Per-user configuration for Keisha, stored under ~/.keisha/config.json.
import { homedir } from 'node:os';
import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';

export interface ProviderConfig {
  id: string;        // e.g. "openrouter"
  apiKey: string;    // user-supplied key
  enabled: boolean;
}

export interface KeishaConfig {
  version: number;
  user: { username: string; passwordHash: string | null };
  providers: ProviderConfig[];
  searchProvider: string | null; // exactly one
  themesEnabled: boolean;
  theme: string;                  // active theme id
  accent: string;                 // active accent color
  createdAt: string;
  updatedAt: string;
}

const DIR = join(homedir(), '.keisha');
const FILE = join(DIR, 'config.json');

export function defaultConfig(): KeishaConfig {
  const now = new Date().toISOString();
  return {
    version: 1,
    user: { username: '', passwordHash: null },
    providers: [],
    searchProvider: null,
    themesEnabled: true,
    theme: 'galaxy',
    accent: '#c026d3',
    createdAt: now,
    updatedAt: now,
  };
}

export function loadConfig(): KeishaConfig {
  try {
    if (existsSync(FILE)) {
      const raw = JSON.parse(readFileSync(FILE, 'utf8'));
      return { ...defaultConfig(), ...raw };
    }
  } catch {
    // Fall through to defaults on any parse/read error.
  }
  return defaultConfig();
}

export function saveConfig(cfg: KeishaConfig): KeishaConfig {
  mkdirSync(DIR, { recursive: true });
  cfg.updatedAt = new Date().toISOString();
  writeFileSync(FILE, JSON.stringify(cfg, null, 2), 'utf8');
  return cfg;
}

export function isConfigured(cfg: KeishaConfig): boolean {
  return Boolean(cfg.user.username) && cfg.providers.some((p) => p.enabled && p.apiKey);
}

export const CONFIG_PATH = FILE;
