-- F342 (27 Dec 2026): N45, a planned shift he asks a colleague to take. OPERATIONAL store. Staff and times only, no reason is asked or kept.
-- The shift stays his until an admin says yes. Rollback: DROP TABLE operational.rota_swaps;
CREATE TABLE operational.rota_swaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shift_id uuid NOT NULL REFERENCES operational.rota_shifts(id) ON DELETE CASCADE,
  asked_by uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  taken_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  taken_at timestamptz,
  ended_at timestamptz,
  outcome text CHECK (outcome IN ('swapped', 'refused', 'taken_back')),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (ended_at IS NULL)),
  CHECK (taken_by IS NULL OR taken_by <> asked_by)
);
CREATE UNIQUE INDEX rota_swaps_one_open ON operational.rota_swaps (shift_id) WHERE ended_at IS NULL;
CREATE INDEX rota_swaps_who ON operational.rota_swaps (asked_by, captured_at);
REVOKE DELETE ON operational.rota_swaps FROM mcsa_op_role;
