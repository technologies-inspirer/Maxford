import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const backendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const projectRoot = resolve(backendRoot, '..');

const number = (name, fallback, min = 1) => {
  const value = process.env[name] === undefined || process.env[name] === '' ? fallback : Number(process.env[name]);
  if (!Number.isFinite(value) || value < min) throw new Error(`${name} must be a number of at least ${min}.`);
  return value;
};
const flag = name => /^(1|true|yes)$/i.test(process.env[name] || '');

// The book key opens the locked pages (books/<id>/pNNN.jpg.enc, made by tools/lock_books.py). It is optional:
// without it the server serves only the pages that exist unlocked on this machine.
function bookKey() {
  let text = process.env.BOOK_KEY || '';
  if (!text && process.env.BOOK_KEY_FILE) text = readFileSync(resolve(backendRoot, process.env.BOOK_KEY_FILE), 'utf8');
  text = text.trim();
  if (!text) return null;
  const key = Buffer.from(text, 'base64');
  if (key.length !== 32) throw new Error('BOOK_KEY must be a base64 encoded 32-byte key.');
  return key;
}

export function loadConfig(overrides = {}) {
  const config = {
    databaseUrl: process.env.DATABASE_URL || '',
    port: number('PORT', 4000),
    origins: (process.env.APP_ORIGINS || 'http://127.0.0.1:5175,http://localhost:5175').split(',').map(item => item.trim()).filter(Boolean),
    cookieSecure: flag('COOKIE_SECURE'),
    trustProxy: flag('TRUST_PROXY'),
    sessionTtlMs: number('SESSION_TTL_HOURS', 168) * 3600 * 1000,
    booksDir: resolve(backendRoot, process.env.BOOKS_DIR || '../books'),
    bookKey: bookKey(),
    maxImageBytes: number('MAX_IMAGE_MB', 25) * 1024 * 1024,
    maxAudioBytes: number('MAX_AUDIO_MB', 25) * 1024 * 1024,
    serveFrontend: flag('SERVE_FRONTEND'),
    distDir: resolve(projectRoot, 'dist'),
    ...overrides
  };
  if (!config.databaseUrl) throw new Error('DATABASE_URL is not set. Copy backend/.env.example to backend/.env.');
  return config;
}
