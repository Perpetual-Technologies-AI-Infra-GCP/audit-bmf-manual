import dotenv from 'dotenv';
dotenv.config();

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

function optional(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

export const env = {
  port: parseInt(optional('PORT', '3101'), 10),
  nodeEnv: optional('NODE_ENV', 'development'),

  db: {
    host: optional('DB_HOST', 'localhost'),
    port: parseInt(optional('DB_PORT', '5432'), 10),
    name: optional('DB_NAME', 'dec_audit_manual'),
    user: optional('DB_USER', 'postgres'),
    password: optional('DB_PASSWORD', ''),
  },

  jwt: {
    secret: optional('JWT_SECRET', 'dev-secret-change-in-production-32chars!!'),
    expiresIn: optional('JWT_EXPIRES_IN', '7d'),
  },

  anthropic: {
    apiKey: optional('ANTHROPIC_API_KEY', ''),
    model: optional('ANTHROPIC_MODEL', 'claude-sonnet-4-20250514'),
  },

  upload: {
    dir: optional('UPLOAD_DIR', './uploads'),
    maxSizeMb: parseInt(optional('MAX_FILE_SIZE_MB', '50'), 10),
  },

  corsOrigin: optional('CORS_ORIGIN', 'http://localhost:5173'),
} as const;
