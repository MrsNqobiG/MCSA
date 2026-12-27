-- AD-08, AD-09: each check of a help line by a person. Append-only for the app: a wrong entry is followed by a new one.
-- The line is kept by its link, so a check of an old number never counts for a new one. Nothing about any man.
-- checked_by goes to NULL when that staff account is deleted; the check itself stays.
-- Rollback: DROP TABLE operational.line_checks;
CREATE TABLE operational.line_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  line_href text NOT NULL,
  line_name text NOT NULL,
  how text NOT NULL CHECK (how IN ('dialled', 'official_source')),
  result text NOT NULL,
  checked_at timestamptz NOT NULL CHECK (checked_at <= recorded_at),
  source_name text, source_date date,
  note text CHECK (length(note) BETWEEN 1 AND 500),
  checked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  recorded_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((how = 'dialled' AND result IN ('as_described', 'wrong_service', 'no_answer') AND source_name IS NULL AND source_date IS NULL)
      OR (how = 'official_source' AND result IN ('matches', 'does_not_match') AND source_name IS NOT NULL AND source_date IS NOT NULL))
);
CREATE INDEX line_checks_line ON operational.line_checks (line_href, checked_at DESC, recorded_at DESC);
REVOKE ALL ON operational.line_checks FROM mcsa_op_role;
GRANT SELECT, INSERT ON operational.line_checks TO mcsa_op_role;
