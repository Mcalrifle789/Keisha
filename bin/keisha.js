#!/usr/bin/env node
// Thin launcher for the Keisha CLI. Delegates to the compiled TypeScript entry.
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const entry = resolve(here, '..', 'dist', 'cli.js');

if (!existsSync(entry)) {
  console.error('\n  Keisha is not built yet. Run:  npm install && npm run build\n');
  process.exit(1);
}

// On Windows, dynamic import() requires a file:// URL, not a raw drive path.
await import(pathToFileURL(entry).href);
