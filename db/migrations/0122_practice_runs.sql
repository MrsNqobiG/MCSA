-- PR-19 (operator, 25 Dec 2026: "keep records"): when a professional did a practice shift and how far he got. OPERATIONAL store.
-- No score, nothing he typed, and nothing about any man. He and the admins can see it. Deleted with his account.
-- How long it is kept otherwise is OPEN (lawyer).
-- Rollback: DROP TABLE operational.practice_runs;
CREATE TABLE operational.practice_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  reached int NOT NULL DEFAULT 2 CHECK (reached >= 2),
  finished_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX practice_runs_account ON operational.practice_runs (account_id, started_at DESC);
