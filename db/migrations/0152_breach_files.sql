-- F240 (26 Dec 2026): N64 the breach file of an incident. OPERATIONAL store. What was touched, a person's decision, who was told and when.
-- The app prepares and counts the time; it never decides and never tells anybody (Resilience AD6). Words are scrambled in the app first.
-- Rollback: DROP TABLE operational.breach_files; put back the old CHECK on incident_steps.kind (0149).
CREATE TABLE operational.breach_files (
  incident_id uuid PRIMARY KEY REFERENCES operational.incidents(id) ON DELETE CASCADE,
  facts_enc bytea,
  decision text CHECK (decision IN ('breach', 'no_breach')),
  why_enc bytea,
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  regulator_at timestamptz,
  men_at timestamptz,
  delay_enc bytea,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((decision IS NULL) = (decided_at IS NULL)),
  CHECK (decision IS NULL OR why_enc IS NOT NULL)
);
REVOKE DELETE ON operational.breach_files FROM mcsa_op_role;
ALTER TABLE operational.incident_steps DROP CONSTRAINT incident_steps_kind_check;
ALTER TABLE operational.incident_steps ADD CONSTRAINT incident_steps_kind_check CHECK (kind IN ('opened', 'note', 'lead', 'ops', 'data_maybe', 'data_no', 'closed', 'reopened', 'breach_facts', 'breach_yes', 'breach_no', 'regulator_told', 'men_told', 'breach_delay'));
