-- F271 (26 Dec 2026): N76 a researcher sends code for one open study and gets back only a checked table. OPERATIONAL store.
-- Made-up data only. The app never runs the code. rows is the table after the checks: the numbers before the checks are never stored.
-- code_hash: the link itself is shown once and not kept.
-- Rollback: DROP TABLE operational.research_requests;
CREATE TABLE operational.research_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id uuid NOT NULL REFERENCES operational.studies(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE,
  team text NOT NULL CHECK (length(team) BETWEEN 1 AND 80),
  state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'submitted', 'running', 'checking', 'released', 'refused')),
  question text NOT NULL DEFAULT '' CHECK (length(question) <= 400),
  code text NOT NULL DEFAULT '' CHECK (length(code) <= 20000),
  sent_at timestamptz,
  method text NOT NULL DEFAULT '' CHECK (length(method) <= 400),
  rows jsonb,
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 300),
  made_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  checked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  released_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  released_at timestamptz,
  runs_out_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'researcher_link',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (released_by IS NULL OR released_by IS DISTINCT FROM checked_by),
  CHECK (state NOT IN ('checking', 'released') OR (rows IS NOT NULL AND method <> '')),
  CHECK (state <> 'released' OR released_at IS NOT NULL),
  CHECK (state <> 'refused' OR note <> ''),
  CHECK (state = 'waiting' OR (question <> '' AND code <> '' AND sent_at IS NOT NULL))
);
CREATE INDEX research_requests_study ON operational.research_requests (study_id, captured_at DESC);
