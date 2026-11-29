import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const rootEnvPath = path.resolve(currentDir, '../../../.env');
const localEnvPath = path.resolve(currentDir, '../../.env');

dotenv.config({ path: rootEnvPath });
dotenv.config({ path: localEnvPath });
dotenv.config();

export function normalizeCorsOrigins(value = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000') {
  if (!value) return ['http://localhost:5173', 'http://localhost:3000'];
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function normalizeDbSsl(value = process.env.DB_SSL) {
  if (value === undefined) return true;
  return value.toLowerCase() !== 'false';
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = process.env.JWT_SECRET;

if (nodeEnv === 'production' && (!jwtSecret || jwtSecret.length < 32)) {
  throw new Error('JWT_SECRET must be set to at least 32 characters in production');
}

export const config = {
  nodeEnv,
  port: Number(process.env.PORT || 5000),
  corsOrigin: normalizeCorsOrigins(),
  auth: {
    secret: jwtSecret || 'development-only-change-me'
  },
  database: {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 5432),
    name: process.env.DB_NAME || 'employee_management',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: normalizeDbSsl()
  }
};
