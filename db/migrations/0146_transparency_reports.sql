-- F230 (25 Dec 2026): N69 the transparency report for one quarter. One admin sends it, a different admin agrees. OPERATIONAL store.
-- `figures` holds only what may be shown: a number of ten or more, or null for "not shown". The hidden numbers are never stored, so nobody can read them here.
-- Nothing is published: who may read a report is not decided. Rollback: DROP TABLE operational.transparency_reports;
CREATE TABLE operational.transparency_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  quarter text NOT NULL CHECK (quarter ~ '^20\d\d-Q[1-4]$'),
  figures jsonb NOT NULL,
  sent_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  outcome text CHECK (outcome IN ('agreed', 'refused', 'withdrawn')),
  note text CHECK (length(note) BETWEEN 1 AND 300),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (decided_at IS NULL)),
  CHECK (outcome IS DISTINCT FROM 'agreed' OR decided_by IS DISTINCT FROM sent_by OR decided_by IS NULL),
  CHECK (outcome IS DISTINCT FROM 'refused' OR note IS NOT NULL)
);
-- one live report per quarter: two different sets of numbers for the same months could be taken from each other
CREATE UNIQUE INDEX transparency_reports_one ON operational.transparency_reports (quarter) WHERE outcome IS NULL OR outcome = 'agreed';
