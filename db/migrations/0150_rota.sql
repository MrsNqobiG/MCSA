-- F238 (26 Dec 2026): N66 the plan of who is on duty when. OPERATIONAL store. Times and names of staff only.
-- It is a plan: who is alerted is still operational.on_call, which each professional sets himself. Rollback: DROP TABLE operational.rota_shifts;
CREATE TABLE operational.rota_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  duty text NOT NULL CHECK (duty IN ('first', 'backup', 'moderator')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  put_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  answer text CHECK (answer IN ('yes', 'no')),
  answered_at timestamptz,
  taken_off_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (ends_at > starts_at AND ends_at <= starts_at + interval '12 hours'),
  CHECK ((answer IS NULL) = (answered_at IS NULL))
);
CREATE INDEX rota_shifts_when ON operational.rota_shifts (starts_at) WHERE taken_off_at IS NULL;
CREATE INDEX rota_shifts_who ON operational.rota_shifts (account_id, starts_at);
REVOKE DELETE ON operational.rota_shifts FROM mcsa_op_role;
