import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth';
import { query, queryOne } from '../db/pool';

const router = Router();
router.use(authenticate);

// GET /api/scorecard/:auditId — full scorecard with all workstream results
router.get('/:auditId', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne(
      `SELECT a.*, s.total_score, s.max_score, s.score_percentage, s.grade,
              s.executive_summary, s.top_issues
       FROM audits a
       LEFT JOIN scorecards s ON s.audit_id = a.id
       WHERE a.id = $1 AND a.user_id = $2`,
      [req.params.auditId, req.user!.userId],
    );

    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }

    const workstreams = await query(
      `SELECT workstream_id, workstream_name, score, max_score, severity,
              summary, findings, recommendations, metrics, status,
              skipped_reason, tokens_used, duration_ms, completed_at
       FROM workstream_results
       WHERE audit_id = $1
       ORDER BY workstream_id`,
      [req.params.auditId],
    );

    res.json({ audit, workstreams });
  } catch (err) {
    console.error('[scorecard/get]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/scorecard/:auditId/workstream/:workstreamId — single workstream detail
router.get('/:auditId/workstream/:workstreamId', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne(
      'SELECT id FROM audits WHERE id = $1 AND user_id = $2',
      [req.params.auditId, req.user!.userId],
    );
    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }

    const result = await queryOne(
      'SELECT * FROM workstream_results WHERE audit_id = $1 AND workstream_id = $2',
      [req.params.auditId, req.params.workstreamId],
    );
    if (!result) {
      res.status(404).json({ error: 'Workstream result not found' });
      return;
    }

    res.json(result);
  } catch (err) {
    console.error('[scorecard/workstream]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
