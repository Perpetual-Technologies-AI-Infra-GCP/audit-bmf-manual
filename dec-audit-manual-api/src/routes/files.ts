import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticate } from '../middleware/auth';
import { query, queryOne } from '../db/pool';
import { env } from '../config/env';
import { fileParserService } from '../services/file-parser.service';

const router = Router();
router.use(authenticate);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.resolve(env.upload.dir));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
    cb(null, `${Date.now()}_${base}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: env.upload.maxSizeMb * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.csv', '.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not allowed: ${ext}. Accepted: ${allowed.join(', ')}`));
    }
  },
});

// POST /api/files/:auditId/upload
router.post('/:auditId/upload', upload.single('file'), async (req: Request, res: Response) => {
  const { auditId } = req.params;
  const { fileKey } = req.body;

  if (!req.file) {
    res.status(400).json({ error: 'No file uploaded' });
    return;
  }

  if (!fileKey) {
    fs.unlinkSync(req.file.path);
    res.status(400).json({ error: 'fileKey is required' });
    return;
  }

  try {
    const audit = await queryOne<{ id: string; user_id: string; status: string }>(
      'SELECT id, user_id, status FROM audits WHERE id = $1 AND user_id = $2',
      [auditId, req.user!.userId],
    );

    if (!audit) {
      fs.unlinkSync(req.file.path);
      res.status(404).json({ error: 'Audit not found' });
      return;
    }

    if (audit.status === 'running' || audit.status === 'parsing') {
      fs.unlinkSync(req.file.path);
      res.status(409).json({ error: 'Cannot upload files while audit is running' });
      return;
    }

    // Remove previous file with same key
    const existing = await queryOne<{ stored_path: string }>(
      'SELECT stored_path FROM audit_files WHERE audit_id = $1 AND file_key = $2',
      [auditId, fileKey],
    );
    if (existing) {
      try { fs.unlinkSync(existing.stored_path); } catch { /* ignore */ }
      await query('DELETE FROM audit_files WHERE audit_id = $1 AND file_key = $2', [auditId, fileKey]);
    }

    const rows = await query(
      `INSERT INTO audit_files (audit_id, file_key, file_name, file_size, mime_type, stored_path)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING *`,
      [
        auditId,
        fileKey,
        req.file.originalname,
        req.file.size,
        req.file.mimetype,
        req.file.path,
      ],
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    if (req.file) try { fs.unlinkSync(req.file.path); } catch { /* ignore */ }
    console.error('[files/upload]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/files/:auditId — list files for audit
router.get('/:auditId', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne(
      'SELECT id FROM audits WHERE id = $1 AND user_id = $2',
      [req.params.auditId, req.user!.userId],
    );
    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }

    const files = await query(
      'SELECT * FROM audit_files WHERE audit_id = $1 ORDER BY created_at',
      [req.params.auditId],
    );
    res.json(files);
  } catch (err) {
    console.error('[files/list]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/files/:auditId/:fileKey
router.delete('/:auditId/:fileKey', async (req: Request, res: Response) => {
  try {
    const audit = await queryOne<{ id: string; status: string }>(
      'SELECT id, status FROM audits WHERE id = $1 AND user_id = $2',
      [req.params.auditId, req.user!.userId],
    );
    if (!audit) {
      res.status(404).json({ error: 'Audit not found' });
      return;
    }
    if (audit.status === 'running') {
      res.status(409).json({ error: 'Cannot delete files while audit is running' });
      return;
    }

    const file = await queryOne<{ stored_path: string }>(
      'SELECT stored_path FROM audit_files WHERE audit_id = $1 AND file_key = $2',
      [req.params.auditId, req.params.fileKey],
    );
    if (!file) {
      res.status(404).json({ error: 'File not found' });
      return;
    }

    try { fs.unlinkSync(file.stored_path); } catch { /* ignore */ }
    await query(
      'DELETE FROM audit_files WHERE audit_id = $1 AND file_key = $2',
      [req.params.auditId, req.params.fileKey],
    );

    res.json({ message: 'File deleted' });
  } catch (err) {
    console.error('[files/delete]', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
