import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { query, queryOne } from '../db/pool';
import { authenticate } from '../middleware/auth';
import { agentService } from '../services/agent.service';

const router = Router();
router.use(authenticate);

const PROMPTS_DIR = path.join(__dirname, '../prompts');

// ─── Default analyzer configs per workstream ─────────────────────────────────
const DEFAULT_CONFIGS: Record<string, Record<string, unknown>> = {
  ws01: { fragmented_threshold: 30, budget_concentration_warning_pct: 60, micro_campaign_spend_threshold: 100 },
  ws02: { budget_limited_lost_is_threshold: 15, concentration_threshold: 60, underfunded_pct: 5, overfunded_pct: 20 },
  ws03: { max_ad_groups_per_campaign: 20, no_impressions_warning: true },
  ws04: { min_conversions_for_smart_bidding: 30, smart_bidding_warning_pct: 50 },
  ws05: { min_audience_types: 3, require_rlsa: true, require_in_market: true, observation_mode_warning: true },
  ws06: { broad_dominant_threshold: 60, exact_missing_threshold: 5, imbalanced_threshold: 80, include_spend_by_match: true, include_conversions_by_match: true, brand_keywords_pattern: '' },
  ws07: { wasteful_min_cost: 5, wasted_spend_warning_pct: 20, low_intent_patterns: 'qué es|gratis|becas completas|cómo|cuánto cuesta|requisitos' },
  ws08: { low_qs_threshold: 5, low_qs_min_cost: 10, critical_qs_threshold: 3 },
  ws09: { required_extension_types: ['Sitelink', 'Callout', 'Call', 'Structured snippet', 'Price', 'Lead form', 'Image'], disapproved_warning_pct: 10 },
  ws10: { weak_ad_strength_threshold: 50, min_rsa_pct: 80, disapproved_warning_pct: 5, min_ads_per_group: 2 },
  ws11: { below_avg_lp_warning_pct: 30, multiple_domains_flag: true },
  ws12: { last_click_warning_pct: 80, require_data_driven: true, require_value_tracking: false, max_conversion_actions: 20 },
  ws13: { min_conversions_for_top: 2, min_cost_for_top: 10, opportunity_min_ctr: 5, opportunity_min_clicks: 5, long_tail_min_words: 4, head_term_max_words: 2 },
  ws14: { high_lost_is_threshold: 30, min_cost_for_is_analysis: 0, cpa_variance_warning_pct: 50 },
};

// ─── Workstream metadata (for seeding / display) ──────────────────────────────
const WORKSTREAMS = [
  { id: 'ws01', name: 'Channel Roles & Campaign Objetivos' },
  { id: 'ws02', name: 'Budget Distribution & Eficiencia' },
  { id: 'ws03', name: 'Estructura de Campañas & Ad Groups' },
  { id: 'ws04', name: 'Estrategia de Pujas & Smart Bidding' },
  { id: 'ws05', name: 'Audience Strategy & Segmentación' },
  { id: 'ws06', name: 'Match Types & Cobertura de Keywords' },
  { id: 'ws07', name: 'Negative Keywords & Filtrado' },
  { id: 'ws08', name: 'Quality Score & Relevancia' },
  { id: 'ws09', name: 'Ad Extensions & Assets' },
  { id: 'ws10', name: 'Ad Copy & Creative Quality' },
  { id: 'ws11', name: 'Landing Page Experience' },
  { id: 'ws12', name: 'Conversion Tracking & Attribution' },
  { id: 'ws13', name: 'Search Terms & Intent Coverage' },
  { id: 'ws14', name: 'Performance Trends & KPIs Globales' },
];

// ─────────────────────────────────────────────────────────────────────────────
// LOGS
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/agent/logs/:auditId — list all logs for an audit
router.get('/logs/:auditId', async (req: Request, res: Response) => {
  const { auditId } = req.params;
  const rows = await query(
    `SELECT id, workstream_id, workstream_name, workstream_number,
            tokens_input, tokens_output, tokens_total, duration_ms,
            model, status, error_message, created_at
     FROM agent_logs
     WHERE audit_id = $1
     ORDER BY workstream_number ASC NULLS LAST, created_at ASC`,
    [auditId],
  );
  res.json(rows);
});

// GET /api/agent/logs/:auditId/:workstreamId — full detail for one workstream
router.get('/logs/:auditId/:workstreamId', async (req: Request, res: Response) => {
  const { auditId, workstreamId } = req.params;
  const row = await queryOne(
    `SELECT * FROM agent_logs
     WHERE audit_id = $1 AND workstream_id = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [auditId, workstreamId],
  );
  if (!row) {
    res.status(404).json({ error: 'Log not found' });
    return;
  }
  res.json(row);
});

// ─────────────────────────────────────────────────────────────────────────────
// PROMPT TEMPLATES
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/agent/prompts — list all prompts (DB or file fallback)
router.get('/prompts', async (_req: Request, res: Response) => {
  const dbRows = await query<{ workstream_id: string; system_prompt: string; version: number; is_custom: boolean; updated_at: string }>(
    'SELECT workstream_id, system_prompt, version, is_custom, updated_at FROM prompt_templates',
  );
  const dbMap = new Map(dbRows.map((r) => [r.workstream_id, r]));

  const result = WORKSTREAMS.map((ws) => {
    const db = dbMap.get(ws.id);
    if (db) {
      return {
        workstreamId: ws.id,
        workstreamName: ws.name,
        systemPrompt: db.system_prompt,
        version: db.version,
        isCustom: db.is_custom,
        updatedAt: db.updated_at,
        source: 'db' as const,
      };
    }
    // fallback to .md file
    const mdPath = path.join(PROMPTS_DIR, `${ws.id}.md`);
    const systemPrompt = fs.existsSync(mdPath)
      ? fs.readFileSync(mdPath, 'utf-8')
      : agentService.getDefaultSystemPrompt();
    return {
      workstreamId: ws.id,
      workstreamName: ws.name,
      systemPrompt,
      version: 1,
      isCustom: false,
      updatedAt: null,
      source: fs.existsSync(mdPath) ? ('file' as const) : ('default' as const),
    };
  });

  res.json(result);
});

// GET /api/agent/prompts/:workstreamId — single prompt
router.get('/prompts/:workstreamId', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  const ws = WORKSTREAMS.find((w) => w.id === workstreamId);
  if (!ws) {
    res.status(404).json({ error: 'Workstream not found' });
    return;
  }

  const db = await queryOne<{ system_prompt: string; version: number; is_custom: boolean; updated_at: string }>(
    'SELECT system_prompt, version, is_custom, updated_at FROM prompt_templates WHERE workstream_id = $1',
    [workstreamId],
  );

  if (db) {
    res.json({ workstreamId, workstreamName: ws.name, systemPrompt: db.system_prompt, version: db.version, isCustom: db.is_custom, updatedAt: db.updated_at, source: 'db' });
    return;
  }

  const mdPath = path.join(PROMPTS_DIR, `${workstreamId}.md`);
  const systemPrompt = fs.existsSync(mdPath) ? fs.readFileSync(mdPath, 'utf-8') : agentService.getDefaultSystemPrompt();
  res.json({ workstreamId, workstreamName: ws.name, systemPrompt, version: 1, isCustom: false, updatedAt: null, source: fs.existsSync(mdPath) ? 'file' : 'default' });
});

// PUT /api/agent/prompts/:workstreamId — save/update custom prompt
router.put('/prompts/:workstreamId', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  const { systemPrompt, changeNotes } = req.body as { systemPrompt: string; changeNotes?: string };

  if (!systemPrompt?.trim()) {
    res.status(400).json({ error: 'systemPrompt is required' });
    return;
  }

  const ws = WORKSTREAMS.find((w) => w.id === workstreamId);
  if (!ws) {
    res.status(404).json({ error: 'Workstream not found' });
    return;
  }

  // Save current version to history before updating
  const existing = await queryOne<{ system_prompt: string; version: number }>(
    'SELECT system_prompt, version FROM prompt_templates WHERE workstream_id = $1',
    [workstreamId],
  );

  if (existing) {
    await query(
      'INSERT INTO prompt_template_history (workstream_id, system_prompt, version, change_notes) VALUES ($1, $2, $3, $4)',
      [workstreamId, existing.system_prompt, existing.version, changeNotes ?? null],
    );
  }

  const newVersion = existing ? existing.version + 1 : 1;

  await query(
    `INSERT INTO prompt_templates (workstream_id, workstream_name, system_prompt, version, is_custom)
     VALUES ($1, $2, $3, $4, true)
     ON CONFLICT (workstream_id) DO UPDATE
       SET system_prompt = $3, version = $4, is_custom = true, updated_at = NOW()`,
    [workstreamId, ws.name, systemPrompt.trim(), newVersion],
  );

  res.json({ workstreamId, version: newVersion, message: 'Prompt guardado' });
});

// POST /api/agent/prompts/:workstreamId/restore — restore to file/default
router.post('/prompts/:workstreamId/restore', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  await query('DELETE FROM prompt_templates WHERE workstream_id = $1', [workstreamId]);
  res.json({ workstreamId, message: 'Prompt restaurado al original' });
});

// GET /api/agent/prompts/:workstreamId/history — version history
router.get('/prompts/:workstreamId/history', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  const rows = await query(
    `SELECT id, version, LEFT(system_prompt, 200) AS preview, change_notes, changed_at
     FROM prompt_template_history
     WHERE workstream_id = $1
     ORDER BY version DESC`,
    [workstreamId],
  );
  res.json(rows);
});

// ─────────────────────────────────────────────────────────────────────────────
// GLOBAL PROMPT (central por plataforma/capa)
// ─────────────────────────────────────────────────────────────────────────────

const GLOBAL_PROMPTS_DIR = path.join(__dirname, '../prompts');

function globalPromptFilename(platform: string, layer: string): string {
  return path.join(GLOBAL_PROMPTS_DIR, `${platform}_${layer}_global.md`);
}

// GET /api/agent/global-prompt?platform=google_ads&layer=middle
router.get('/global-prompt', async (req: Request, res: Response) => {
  const platform = (req.query.platform as string) ?? 'google_ads';
  const layer    = (req.query.layer    as string) ?? 'middle';

  const db = await queryOne<{ system_prompt: string; version: number; is_custom: boolean; updated_at: string }>(
    'SELECT system_prompt, version, is_custom, updated_at FROM global_prompts WHERE platform = $1 AND layer = $2',
    [platform, layer],
  );

  if (db) {
    res.json({ platform, layer, systemPrompt: db.system_prompt, version: db.version, isCustom: db.is_custom, updatedAt: db.updated_at, source: 'db' });
    return;
  }

  // fallback to .md file
  const filePath = globalPromptFilename(platform, layer);
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ platform, layer, systemPrompt: content, version: 1, isCustom: false, updatedAt: null, source: 'file' });
    return;
  }

  res.json({ platform, layer, systemPrompt: '', version: 1, isCustom: false, updatedAt: null, source: 'empty' });
});

// PUT /api/agent/global-prompt?platform=google_ads&layer=middle
router.put('/global-prompt', async (req: Request, res: Response) => {
  const platform = (req.query.platform as string) ?? 'google_ads';
  const layer    = (req.query.layer    as string) ?? 'middle';
  const { systemPrompt } = req.body as { systemPrompt: string };

  if (typeof systemPrompt !== 'string') {
    res.status(400).json({ error: 'systemPrompt is required' });
    return;
  }

  const existing = await queryOne<{ version: number }>(
    'SELECT version FROM global_prompts WHERE platform = $1 AND layer = $2',
    [platform, layer],
  );
  const newVersion = existing ? existing.version + 1 : 1;

  await query(
    `INSERT INTO global_prompts (platform, layer, system_prompt, version, is_custom)
     VALUES ($1, $2, $3, $4, true)
     ON CONFLICT (platform, layer) DO UPDATE
       SET system_prompt = $3, version = $4, is_custom = true, updated_at = NOW()`,
    [platform, layer, systemPrompt, newVersion],
  );

  res.json({ platform, layer, version: newVersion, message: 'Prompt global guardado' });
});

// POST /api/agent/global-prompt/restore?platform=google_ads&layer=middle
router.post('/global-prompt/restore', async (req: Request, res: Response) => {
  const platform = (req.query.platform as string) ?? 'google_ads';
  const layer    = (req.query.layer    as string) ?? 'middle';
  await query('DELETE FROM global_prompts WHERE platform = $1 AND layer = $2', [platform, layer]);
  res.json({ platform, layer, message: 'Prompt global restaurado al original' });
});

// ─────────────────────────────────────────────────────────────────────────────
// ANALYZER CONFIGS
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/agent/configs — list all analyzer configs
router.get('/configs', async (_req: Request, res: Response) => {
  const dbRows = await query<{ workstream_id: string; config: Record<string, unknown>; is_custom: boolean; updated_at: string }>(
    'SELECT workstream_id, config, is_custom, updated_at FROM analyzer_configs',
  );
  const dbMap = new Map(dbRows.map((r) => [r.workstream_id, r]));

  const result = WORKSTREAMS.map((ws) => {
    const db = dbMap.get(ws.id);
    return {
      workstreamId: ws.id,
      workstreamName: ws.name,
      config: db?.config ?? DEFAULT_CONFIGS[ws.id] ?? {},
      isCustom: db?.is_custom ?? false,
      updatedAt: db?.updated_at ?? null,
    };
  });

  res.json(result);
});

// GET /api/agent/configs/:workstreamId
router.get('/configs/:workstreamId', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  const ws = WORKSTREAMS.find((w) => w.id === workstreamId);
  if (!ws) {
    res.status(404).json({ error: 'Workstream not found' });
    return;
  }
  const db = await queryOne<{ config: Record<string, unknown>; is_custom: boolean; updated_at: string }>(
    'SELECT config, is_custom, updated_at FROM analyzer_configs WHERE workstream_id = $1',
    [workstreamId],
  );
  res.json({ workstreamId, workstreamName: ws.name, config: db?.config ?? DEFAULT_CONFIGS[workstreamId] ?? {}, isCustom: db?.is_custom ?? false, updatedAt: db?.updated_at ?? null });
});

// PUT /api/agent/configs/:workstreamId
router.put('/configs/:workstreamId', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  const { config } = req.body as { config: Record<string, unknown> };

  if (!config || typeof config !== 'object') {
    res.status(400).json({ error: 'config must be an object' });
    return;
  }

  const ws = WORKSTREAMS.find((w) => w.id === workstreamId);
  if (!ws) {
    res.status(404).json({ error: 'Workstream not found' });
    return;
  }

  await query(
    `INSERT INTO analyzer_configs (workstream_id, workstream_name, config, is_custom)
     VALUES ($1, $2, $3, true)
     ON CONFLICT (workstream_id) DO UPDATE
       SET config = $3, is_custom = true, updated_at = NOW()`,
    [workstreamId, ws.name, JSON.stringify(config)],
  );

  res.json({ workstreamId, message: 'Config guardado' });
});

// POST /api/agent/configs/:workstreamId/restore
router.post('/configs/:workstreamId/restore', async (req: Request, res: Response) => {
  const { workstreamId } = req.params;
  await query('DELETE FROM analyzer_configs WHERE workstream_id = $1', [workstreamId]);
  res.json({ workstreamId, message: 'Config restaurado al original' });
});

export default router;
