import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { env } from './config/env';
import { pool } from './db/pool';
import authRouter from './routes/auth';
import auditsRouter from './routes/audits';
import filesRouter from './routes/files';
import scorecardRouter from './routes/scorecard';
import agentRouter from './routes/agent';
import settingsRouter from './routes/settings';

const app = express();

// ─── Uploads directory ────────────────────────────────────────────────────────
const uploadDir = path.resolve(env.upload.dir);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors({ origin: env.corsOrigin, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/audits', auditsRouter);
app.use('/api/files', filesRouter);
app.use('/api/scorecard', scorecardRouter);
app.use('/api/agent', agentRouter);
app.use('/api/settings', settingsRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() });
});

// ─── Error handler ────────────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[Error]', err.message);
  res.status(500).json({ error: err.message ?? 'Internal server error' });
});

// ─── Start ────────────────────────────────────────────────────────────────────
async function start() {
  try {
    await pool.query('SELECT 1');
    console.log('[DB] Connected to dec_audit_manual');
  } catch (err) {
    console.warn('[DB] Could not connect to database:', (err as Error).message);
    console.warn('[DB] Server will start but DB operations will fail until connection is available');
  }

  app.listen(env.port, () => {
    console.log(`[Server] DEC Manual Audit API running on http://localhost:${env.port}`);
    console.log(`[Server] Environment: ${env.nodeEnv}`);
  });
}

start().catch((err) => {
  console.error('[Fatal]', err);
  process.exit(1);
});
