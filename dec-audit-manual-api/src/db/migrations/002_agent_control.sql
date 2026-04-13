-- ─── 002_agent_control.sql ───────────────────────────────────────────────────
-- Agent Control Panel tables: prompt_templates, analyzer_configs, agent_logs
-- Run: psql -d dec_audit_manual -f 002_agent_control.sql

-- ─── Prompt Templates ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prompt_templates (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workstream_id   VARCHAR(20)  NOT NULL UNIQUE,
  workstream_name VARCHAR(100) NOT NULL,
  system_prompt   TEXT         NOT NULL,
  version         INTEGER      NOT NULL DEFAULT 1,
  is_custom       BOOLEAN      NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prompt_templates_workstream ON prompt_templates (workstream_id);

-- ─── Prompt Template History ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS prompt_template_history (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workstream_id   VARCHAR(20)  NOT NULL,
  system_prompt   TEXT         NOT NULL,
  version         INTEGER      NOT NULL,
  changed_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_prompt_history_workstream ON prompt_template_history (workstream_id, version DESC);

-- ─── Analyzer Configs ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS analyzer_configs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workstream_id   VARCHAR(20)  NOT NULL UNIQUE,
  workstream_name VARCHAR(100) NOT NULL,
  config          JSONB        NOT NULL DEFAULT '{}',
  is_custom       BOOLEAN      NOT NULL DEFAULT false,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analyzer_configs_workstream ON analyzer_configs (workstream_id);

-- ─── Agent Logs ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS agent_logs (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  audit_id            UUID         NOT NULL REFERENCES audits(id) ON DELETE CASCADE,
  workstream_id       VARCHAR(20)  NOT NULL,
  workstream_name     VARCHAR(100) NOT NULL,
  workstream_number   INTEGER,
  system_prompt_used  TEXT         NOT NULL,
  user_message        TEXT         NOT NULL,
  raw_response        TEXT         NOT NULL,
  parsed_response     JSONB,
  tokens_input        INTEGER,
  tokens_output       INTEGER,
  tokens_total        INTEGER,
  duration_ms         INTEGER,
  model               VARCHAR(50),
  status              VARCHAR(20)  NOT NULL DEFAULT 'success',  -- success | error
  error_message       TEXT,
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agent_logs_audit ON agent_logs (audit_id, workstream_number);
CREATE INDEX IF NOT EXISTS idx_agent_logs_workstream ON agent_logs (workstream_id);
CREATE INDEX IF NOT EXISTS idx_agent_logs_created ON agent_logs (created_at DESC);

-- ─── Updated_at triggers ──────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_prompt_templates_updated_at') THEN
    CREATE TRIGGER update_prompt_templates_updated_at
      BEFORE UPDATE ON prompt_templates
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_analyzer_configs_updated_at') THEN
    CREATE TRIGGER update_analyzer_configs_updated_at
      BEFORE UPDATE ON analyzer_configs
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
