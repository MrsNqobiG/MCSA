-- F237 (26 Dec 2026): N63 the incident record. OPERATIONAL store. What went wrong, who leads, each step with its time, and what now stops it.
-- Words are scrambled in the app before they come here. A step is never changed; closing needs the name of a guard (the ratchet rule).
-- Rollback: DROP TABLE operational.incident_steps, operational.incidents;
CREATE TABLE operational.incidents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_enc bytea NOT NULL,
  started_at timestamptz NOT NULL,
  opened_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  lead_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ops_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  personal_data text NOT NULL DEFAULT 'unknown' CHECK (personal_data IN ('unknown', 'maybe', 'no')),
  closed_at timestamptz,
  guard_enc bytea,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (started_at <= opened_at),
  CHECK (closed_at IS NULL OR guard_enc IS NOT NULL),
  CHECK (closed_at IS NULL OR personal_data <> 'unknown')
);
CREATE INDEX incidents_open ON operational.incidents (opened_at DESC) WHERE closed_at IS NULL;
CREATE TABLE operational.incident_steps (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  incident_id uuid NOT NULL REFERENCES operational.incidents(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  by_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('opened', 'note', 'lead', 'ops', 'data_maybe', 'data_no', 'closed', 'reopened')),
  words_enc bytea,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX incident_steps_of ON operational.incident_steps (incident_id, id);
REVOKE DELETE ON operational.incidents FROM mcsa_op_role;
REVOKE UPDATE, DELETE ON operational.incident_steps FROM mcsa_op_role;
