-- L971 (27 Dec 2026): MD-20, a moderator's own practice log. OPERATIONAL store, apart from every real queue: no key to a report, a post or a man.
-- Kept only when he presses "Save this run in my log", read only by him, cleared by him at any time, and gone with his account.
-- Rollback: DROP TABLE operational.practice_runs;
CREATE TABLE operational.practice_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  same integer NOT NULL CHECK (same >= 0),
  of_all integer NOT NULL CHECK (of_all BETWEEN 1 AND 200 AND same <= of_all),
  source text NOT NULL DEFAULT 'practice',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX practice_runs_account ON operational.practice_runs (account_id, captured_at DESC);
