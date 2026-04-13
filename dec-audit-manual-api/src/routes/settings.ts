import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { settingsStore } from '../config/settings';
import { env } from '../config/env';

const router = Router();
router.use(authenticate);

// GET /api/settings — read current settings (masks secrets)
router.get('/', (_req: Request, res: Response) => {
  const saved = settingsStore.get();

  res.json({
    anthropic: {
      apiKey: maskSecret(saved.anthropic?.apiKey || env.anthropic.apiKey),
      apiKeySet: !!(saved.anthropic?.apiKey || env.anthropic.apiKey),
      model: saved.anthropic?.model || env.anthropic.model,
      source: saved.anthropic?.apiKey ? 'settings' : (env.anthropic.apiKey ? 'env' : 'none'),
    },
    db: {
      host: saved.db?.host || env.db.host,
      port: saved.db?.port || env.db.port,
      name: saved.db?.name || env.db.name,
      user: saved.db?.user || env.db.user,
      password: maskSecret(saved.db?.password || env.db.password),
      passwordSet: !!(saved.db?.password || env.db.password),
      source: saved.db?.host ? 'settings' : 'env',
    },
  });
});

// PUT /api/settings/anthropic — update Anthropic settings
router.put('/anthropic', (req: Request, res: Response) => {
  const { apiKey, model } = req.body as { apiKey?: string; model?: string };

  const current = settingsStore.get();
  settingsStore.save({
    ...current,
    anthropic: {
      apiKey: apiKey ?? current.anthropic?.apiKey ?? '',
      model: model ?? current.anthropic?.model ?? env.anthropic.model,
    },
  });

  res.json({ message: 'Configuración de Anthropic guardada. La nueva API key se usará en la próxima llamada.' });
});

// PUT /api/settings/db — update PostgreSQL settings
router.put('/db', (req: Request, res: Response) => {
  const { host, port, name, user, password } = req.body as {
    host?: string; port?: number; name?: string; user?: string; password?: string;
  };

  const current = settingsStore.get();
  settingsStore.save({
    ...current,
    db: {
      host:     host     ?? current.db?.host     ?? env.db.host,
      port:     port     ?? current.db?.port     ?? env.db.port,
      name:     name     ?? current.db?.name     ?? env.db.name,
      user:     user     ?? current.db?.user     ?? env.db.user,
      password: password ?? current.db?.password ?? env.db.password,
    },
  });

  res.json({ message: 'Credenciales de PostgreSQL guardadas. Reinicia el servidor para aplicar los cambios.', requiresRestart: true });
});

// ─── Helper ───────────────────────────────────────────────────────────────────

function maskSecret(value: string | undefined): string {
  if (!value) return '';
  if (value.length <= 8) return '••••••••';
  return value.slice(0, 4) + '••••••••' + value.slice(-4);
}

export default router;
