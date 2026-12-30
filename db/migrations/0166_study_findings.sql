-- F272 (26 Dec 2026): ST-14 "Your data helped". OPERATIONAL store. What a study found and what changed because of it, once a quarter, for the men who are in it.
-- Words for men to read, no man's answers and no name. One admin writes, a different one shows it. Nothing here says who reads it.
-- Rollback: DROP TABLE operational.study_findings;
CREATE TABLE operational.study_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id uuid NOT NULL REFERENCES operational.studies(id) ON DELETE CASCADE,
  quarter text NOT NULL CHECK (quarter ~ '^20[0-9]{2}-Q[1-4]$'),
  found text NOT NULL CHECK (length(found) BETWEEN 1 AND 600),
  did text NOT NULL CHECK (length(did) BETWEEN 1 AND 600),
  made_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  shown_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  shown_at timestamptz,
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (study_id, quarter),
  CHECK (shown_by IS NULL OR shown_by IS DISTINCT FROM made_by)
);
