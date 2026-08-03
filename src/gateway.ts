// The Keisha gateway: a tiny dependency-free HTTP server that hosts the web GUI,
// serves catalog data, persists setup, and proxies chat to the active provider.
import { createServer, IncomingMessage, ServerResponse } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { spawn } from 'node:child_process';

import { loadConfig, saveConfig, isConfigured, type KeishaConfig } from './config.js';
import { MODEL_PROVIDERS, SEARCH_PROVIDERS, THEMES, ACCENT_COLORS, SKILLS, INTEGRATIONS } from './catalog.js';
import { chat, type ChatMessage } from './providers.js';

const here = dirname(fileURLToPath(import.meta.url));
const WEB_ROOT = join(here, '..', 'web');

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, 32).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [scheme, salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const derived = scryptSync(password, salt, 32);
  const expected = Buffer.from(hash, 'hex');
  return derived.length === expected.length && timingSafeEqual(derived, expected);
}

function json(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(payload);
}

function readBody(req: IncomingMessage): Promise<any> {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 5_000_000) reject(new Error('payload too large'));
    });
    req.on('end', () => {
      if (!data) return resolve({});
      try {
        resolve(JSON.parse(data));
      } catch {
        reject(new Error('invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

// Client-safe view of config: never ship raw API keys to the browser.
function publicState(cfg: KeishaConfig) {
  return {
    configured: isConfigured(cfg),
    user: { username: cfg.user.username },
    providers: cfg.providers.map((p) => ({ id: p.id, enabled: p.enabled, hasKey: Boolean(p.apiKey) })),
    searchProvider: cfg.searchProvider,
    themesEnabled: cfg.themesEnabled,
    theme: cfg.theme,
    accent: cfg.accent,
  };
}

function catalog() {
  return {
    modelProviders: MODEL_PROVIDERS.map(({ id, label }) => ({ id, label })),
    searchProviders: SEARCH_PROVIDERS.map(({ id, label }) => ({ id, label })),
    themes: THEMES,
    accents: ACCENT_COLORS,
    skills: SKILLS,
    integrations: INTEGRATIONS,
  };
}

async function serveStatic(req: IncomingMessage, res: ServerResponse): Promise<void> {
  let urlPath = decodeURIComponent((req.url ?? '/').split('?')[0]);
  if (urlPath === '/') urlPath = '/index.html';
  if (urlPath === '/setup') urlPath = '/setup.html';

  // Prevent path traversal outside the web root.
  const filePath = normalize(join(WEB_ROOT, urlPath));
  if (!filePath.startsWith(WEB_ROOT)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (!existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
    return;
  }
  try {
    const buf = await readFile(filePath);
    const ext = extname(filePath);
    const headers: Record<string, string> = { 'Content-Type': MIME[ext] ?? 'application/octet-stream' };
    // Never cache HTML so edits always show on a plain refresh (avoids stale pages).
    if (ext === '.html') headers['Cache-Control'] = 'no-store, must-revalidate';
    res.writeHead(200, headers);
    res.end(buf);
  } catch {
    res.writeHead(500).end('Server error');
  }
}

async function handleApi(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
  const method = req.method ?? 'GET';

  if (path === '/api/state' && method === 'GET') {
    return json(res, 200, publicState(loadConfig()));
  }

  if (path === '/api/catalog' && method === 'GET') {
    return json(res, 200, catalog());
  }

  if (path === '/api/setup' && method === 'POST') {
    const body = await readBody(req);
    const cfg = loadConfig();
    if (typeof body.username === 'string' && body.username.trim()) {
      cfg.user.username = body.username.trim();
    }
    if (typeof body.password === 'string' && body.password) {
      cfg.user.passwordHash = hashPassword(body.password);
    }
    if (Array.isArray(body.providers)) {
      cfg.providers = body.providers
        .filter((p: any) => p && typeof p.id === 'string')
        .map((p: any) => ({ id: p.id, apiKey: String(p.apiKey ?? ''), enabled: p.enabled !== false }));
    }
    if (typeof body.searchProvider === 'string') cfg.searchProvider = body.searchProvider;
    if (typeof body.themesEnabled === 'boolean') cfg.themesEnabled = body.themesEnabled;
    if (typeof body.theme === 'string') cfg.theme = body.theme;
    if (typeof body.accent === 'string') cfg.accent = body.accent;
    saveConfig(cfg);
    return json(res, 200, { ok: true, state: publicState(cfg) });
  }

  if (path === '/api/prefs' && method === 'POST') {
    const body = await readBody(req);
    const cfg = loadConfig();
    if (typeof body.theme === 'string') cfg.theme = body.theme;
    if (typeof body.accent === 'string') cfg.accent = body.accent;
    if (typeof body.themesEnabled === 'boolean') cfg.themesEnabled = body.themesEnabled;
    saveConfig(cfg);
    return json(res, 200, { ok: true, state: publicState(cfg) });
  }

  if (path === '/api/chat' && method === 'POST') {
    const body = await readBody(req);
    const messages: ChatMessage[] = Array.isArray(body.messages) ? body.messages : [];
    if (!messages.length && typeof body.text === 'string') {
      messages.push({ role: 'user', content: body.text });
    }
    const result = await chat(loadConfig(), messages);
    return json(res, 200, result);
  }

  json(res, 404, { ok: false, error: 'unknown endpoint' });
}

export function openBrowser(url: string): void {
  const platform = process.platform;
  try {
    if (platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else if (platform === 'darwin') {
      spawn('open', [url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      spawn('xdg-open', [url], { detached: true, stdio: 'ignore' }).unref();
    }
  } catch {
    // Non-fatal: the URL is printed to the console as a fallback.
  }
}

export interface StartOptions {
  port?: number;
  open?: boolean;
  page?: 'index' | 'setup';
}

export function startGateway(opts: StartOptions = {}): Promise<{ url: string; port: number }> {
  const port = opts.port ?? 8770;
  return new Promise((resolve) => {
    const server = createServer(async (req, res) => {
      const path = (req.url ?? '/').split('?')[0];
      try {
        if (path.startsWith('/api/')) {
          await handleApi(req, res, path);
        } else {
          await serveStatic(req, res);
        }
      } catch (err) {
        json(res, 400, { ok: false, error: (err as Error).message });
      }
    });

    server.listen(port, '127.0.0.1', () => {
      const base = `http://127.0.0.1:${port}`;
      const url = opts.page === 'setup' ? `${base}/setup` : base;
      if (opts.open) openBrowser(url);
      resolve({ url, port });
    });
  });
}
