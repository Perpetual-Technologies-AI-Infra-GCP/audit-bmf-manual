-- ─── 003_global_prompts.sql ──────────────────────────────────────────────────
-- Prompt central por plataforma/capa — se antepone al prompt de cada workstream
-- Run: psql -d dec_audit_manual -f 003_global_prompts.sql

CREATE TABLE IF NOT EXISTS global_prompts (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  platform      VARCHAR(50)  NOT NULL,
  layer         VARCHAR(20)  NOT NULL,
  system_prompt TEXT         NOT NULL,
  version       INTEGER      NOT NULL DEFAULT 1,
  is_custom     BOOLEAN      NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  UNIQUE (platform, layer)
);

CREATE INDEX IF NOT EXISTS idx_global_prompts_platform_layer ON global_prompts (platform, layer);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_global_prompts_updated_at') THEN
    CREATE TRIGGER update_global_prompts_updated_at
      BEFORE UPDATE ON global_prompts
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;
