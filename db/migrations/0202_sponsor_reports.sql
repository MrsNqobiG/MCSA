-- F368 (N75, SP-05): one sponsor's group totals for one finished quarter. One admin sends them, a different one agrees, and only then can a link be made.
-- Two totals, already checked (small groups hidden, the rest rounded down to ten). No man, no code and no smaller number is ever in this table.
-- Rollback: DROP TABLE operational.sponsor_reports;
CREATE TABLE operational.sponsor_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id uuid NOT NULL REFERENCES operational.sponsors(id) ON DELETE CASCADE,
  quarter text NOT NULL CHECK (quarter ~ '^20\d\d-Q[1-4]$'),
  joined int NOT NULL CHECK (joined >= 10 AND joined % 10 = 0),
  sessions int CHECK (sessions >= 10 AND sessions % 10 = 0 AND sessions < joined),
  sent_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  outcome text CHECK (outcome IN ('agreed', 'refused', 'withdrawn')),
  note text CHECK (length(note) BETWEEN 1 AND 300),
  code_hash text UNIQUE,
  link_until timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (decided_at IS NULL)),
  CHECK (outcome IS DISTINCT FROM 'agreed' OR decided_by IS DISTINCT FROM sent_by OR decided_by IS NULL),
  CHECK (outcome IS DISTINCT FROM 'refused' OR note IS NOT NULL),
  CHECK ((code_hash IS NULL) = (link_until IS NULL)),
  CHECK (code_hash IS NULL OR outcome = 'agreed')
);
-- one live report for a sponsor's quarter: two different ones could be taken from each other
CREATE UNIQUE INDEX sponsor_reports_one ON operational.sponsor_reports (sponsor_id, quarter) WHERE outcome IS NULL OR outcome = 'agreed';
