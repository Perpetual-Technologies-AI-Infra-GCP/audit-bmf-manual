import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { query, queryOne } from '../db/pool';
import { auditRunnerService } from '../services/audit-runner.service';
import type { CreateAuditDto } from '../types/audit.types';

const router = Router();
router.use(authenticate);

// GET /api/audits — list user's audits
router.get('/', async (req: Request, res: Response) => {
  try {
    const audits = await query(
      `SELECT a.*,
        s.total_score, s.score_percentage, s.grade,
        (SELECT COUNT(*) FROM audit_files WHERE audit_id = a.id) AS files_count
       FROM audits a
       LEFT JOIN scorecards s ON s.audit_id = a.id
       WHERE a.user_id = $1
       ORDER BY a.created_at DESC`,
      [req.user!.userId],
    );
    res.json(audits);
  } catch (err) {
    console.error('[audits/list]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/audits — create new audit
router.post('/', async (req: Request, res: Response) => {
  const dto = req.body as CreateAuditDto;

  if (!dto.clientName?.trim() || !dto.industry?.trim()) {
    res.status(400).json({ error: 'clientName and industry are required' });
    return;
  }

  try {
    const rows = await query(
      `INSERT INTO audits
         (user_id, client_name, industry, business_objective,
          conversion_objective, analysis_type, platform, layer)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       RETURNING *`,
      [
        req.user!.userId,
        dto.clientName,
        dto.industry,
        dto.businessObjective ?? null,
        dto.conversionObjective ?? null,
        dto.analysisType ?? 'complete',
        dto.platform ?? 'google_ads',
        dto.layer ?? 'middle',
      ],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error('[audits/create]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/audits/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne(
      'SELECT * FROM audits WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user!.userId],
    );
    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }
    res.json(audit);
  } catch (err) {
    console.error('[audits/get]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/audits/:id/run — trigger execution
router.post('/:id/run', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne<{ id: string; status: string; user_id: string }>(
      'SELECT id, status, user_id FROM audits WHERE id = $1 AND user_id = $2',
      [req.params.id, req.user!.userId],
    );
    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }
    if (audit.status === 'running' || audit.status === 'parsing') {
      res.status(409).json({ error: 'Audit is already running' });
      return;
    }

    // Kick off in background — don't await
    auditRunnerService.runAudit(audit.id).catch((err) =>
      console.error(`[audit-runner] Error for audit ${audit.id}:`, err),
    );

    res.json({ message: 'Audit started', auditId: audit.id });
  } catch (err) {
    console.error('[audits/run]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/audits/:id/status — polling endpoint
router.get('/:id/status', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne(
      `SELECT a.id, a.status, a.error_message, a.started_at, a.completed_at,
              s.total_score, s.score_percentage, s.grade,
              (
                SELECT json_agg(json_build_object(
                  'workstreamId', workstream_id,
                  'workstreamName', workstream_name,
                  'status', status,
                  'score', score,
                  'severity', severity
                ) ORDER BY workstream_id)
                FROM workstream_results
                WHERE audit_id = a.id
              ) AS workstreams
       FROM audits a
       LEFT JOIN scorecards s ON s.audit_id = a.id
       WHERE a.id = $1 AND a.user_id = $2`,
      [req.params.id, req.user!.userId],
    );
    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }
    res.json(audit);
  } catch (err) {
    console.error('[audits/status]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
