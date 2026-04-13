-- Run against dec_audit_manual database
-- psql -d dec_audit_manual -f 001_initial_schema.sql

-- ─── Users ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email        TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name    TEXT,
  role         TEXT NOT NULL DEFAULT 'consultant' CHECK (role IN ('admin', 'consultant')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Audits ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audits (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Client context
  client_name     TEXT NOT NULL,
  industry        TEXT NOT NULL,
  business_objective TEXT,
  conversion_objective TEXT,
  analysis_type   TEXT NOT NULL DEFAULT 'complete' CHECK (analysis_type IN ('complete', 'focused')),

  -- Audit config
  platform        TEXT NOT NULL DEFAULT 'google_ads',
  layer           TEXT NOT NULL DEFAULT 'middle',

  -- Lifecycle
  status          TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'parsing', 'running', 'completed', 'failed')),
  error_message   TEXT,
  started_at      TIMESTAMPTZ,
  completed_at    TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Uploaded Files ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_files (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id    UUID NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
  file_key    TEXT NOT NULL,
  file_name   TEXT NOT NULL,
  file_size   INTEGER NOT NULL,
  mime_type   TEXT,
  stored_path TEXT NOT NULL,
  parsed_rows INTEGER,
  parsed_at   TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (audit_id, file_key)
);

-- ─── Workstream Results ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS workstream_results (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id          UUID NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
  workstream_id     TEXT NOT NULL,  -- e.g. 'ws01', 'ws02' ...
  workstream_name   TEXT NOT NULL,

  -- Scoring
  score             NUMERIC(3,1),   -- 0.0 – 5.0
  max_score         NUMERIC(3,1) NOT NULL DEFAULT 5.0,
  severity          TEXT CHECK (severity IN ('critical', 'review', 'good', 'excellent')),

  -- Claude output
  summary           TEXT,
  findings          JSONB NOT NULL DEFAULT '[]',
  recommendations   JSONB NOT NULL DEFAULT '[]',
  metrics           JSONB NOT NULL DEFAULT '{}',

  -- Execution
  status            TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'skipped', 'running', 'completed', 'failed')),
  skipped_reason    TEXT,
  tokens_used       INTEGER,
  duration_ms       INTEGER,
  completed_at      TIMESTAMPTZ,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE (audit_id, workstream_id)
);

-- ─── Scorecards ──────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scorecards (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id          UUID NOT NULL UNIQUE REFERENCES audits(id) ON DELETE CASCADE,
  total_score       NUMERIC(4,2),
  max_score         NUMERIC(4,2) NOT NULL DEFAULT 70.0,
  score_percentage  NUMERIC(5,2),
  grade             TEXT,  -- A, B, C, D, F
  executive_summary TEXT,
  top_issues        JSONB NOT NULL DEFAULT '[]',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Indexes ─────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_audits_user_id ON audits(user_id);
CREATE INDEX IF NOT EXISTS idx_audits_status ON audits(status);
CREATE INDEX IF NOT EXISTS idx_audits_created_at ON audits(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_files_audit_id ON audit_files(audit_id);
CREATE INDEX IF NOT EXISTS idx_workstream_results_audit_id ON workstream_results(audit_id);

-- ─── Updated at trigger ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at_users
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_updated_at_audits
  BEFORE UPDATE ON audits
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER set_updated_at_scorecards
  BEFORE UPDATE ON scorecards
  FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();
