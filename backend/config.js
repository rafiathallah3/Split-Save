import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const initialNodeEnv = process.env.NODE_ENV || 'development';

// Precedence (highest to lowest):
// 1. Process / shell environment variables (never overwritten)
// 2. .env.local (gitignored developer overrides)
// 3. .env (gitignored local config)
// 4. .env.<NODE_ENV> (e.g., .env.development committed non-secret defaults)
const envFiles = [
  path.join(__dirname, '.env.local'),
  path.join(__dirname, '.env'),
  path.join(__dirname, `.env.${initialNodeEnv}`),
];

for (const envPath of envFiles) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

const VALID_ENVS = new Set(['development', 'staging', 'production', 'test']);
const VALID_LOG_LEVELS = new Set(['debug', 'info', 'warn', 'error']);

function parsePort(raw, fallback) {
  const value = raw === undefined || raw === '' ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new Error(`Invalid PORT "${raw}". Must be an integer between 1 and 65535.`);
  }
  return value;
}

function parsePositiveNumber(name, raw, fallback) {
  const value = raw === undefined || raw === '' ? fallback : Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid ${name} "${raw}". Must be a positive number.`);
  }
  return value;
}

function parseBoolean(name, raw, fallback) {
  if (raw === undefined || raw === '') return fallback;
  const normalized = String(raw).trim().toLowerCase();
  if (normalized === 'true' || normalized === '1') return true;
  if (normalized === 'false' || normalized === '0') return false;
  throw new Error(`Invalid ${name} "${raw}". Must be true, false, 1, or 0.`);
}

function parseCorsOrigin(raw) {
  const value = (raw || '*').trim();
  if (value === '*') return '*';
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function resolveDatabasePath(raw) {
  const target = (raw || './data/splitsave.dev.db').trim();
  if (target === ':memory:') return ':memory:';
  return path.isAbsolute(target) ? target : path.resolve(__dirname, target);
}

const nodeEnv = (process.env.NODE_ENV || 'development').trim().toLowerCase();
if (!VALID_ENVS.has(nodeEnv)) {
  throw new Error(`Invalid NODE_ENV "${nodeEnv}". Expected one of: ${[...VALID_ENVS].join(', ')}.`);
}

const logLevel = (process.env.LOG_LEVEL || (nodeEnv === 'development' ? 'debug' : 'info'))
  .trim()
  .toLowerCase();
if (!VALID_LOG_LEVELS.has(logLevel)) {
  throw new Error(
    `Invalid LOG_LEVEL "${logLevel}". Expected one of: ${[...VALID_LOG_LEVELS].join(', ')}.`
  );
}

const uploadMaxSizeMb = parsePositiveNumber(
  'UPLOAD_MAX_SIZE_MB',
  process.env.UPLOAD_MAX_SIZE_MB,
  5
);

export const config = Object.freeze({
  nodeEnv,
  appName: (process.env.APP_NAME || 'splitsave-backend').trim(),
  host: (process.env.HOST || '127.0.0.1').trim(),
  port: parsePort(process.env.PORT, 4000),
  databasePath: resolveDatabasePath(process.env.DATABASE_PATH),
  seedDemoData: parseBoolean(
    'SEED_DEMO_DATA',
    process.env.SEED_DEMO_DATA,
    nodeEnv === 'development'
  ),
  corsOrigin: parseCorsOrigin(process.env.CORS_ORIGIN || 'http://localhost:5173'),
  uploadMaxSizeMb,
  uploadMaxSizeBytes: Math.round(uploadMaxSizeMb * 1024 * 1024),
  logLevel,
});
