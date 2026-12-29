-- F444 (N84): planned work on the app, typed in by an admin. OPERATIONAL store. Nothing about any man.
-- Rollback: DROP TABLE operational.planned_work;
CREATE TABLE operational.planned_work (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  what text NOT NULL CHECK (what IN ('all', 'sending', 'bookings')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  put_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  taken_off_at timestamptz,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (ends_at > starts_at AND ends_at <= starts_at + interval '24 hours')
);
CREATE INDEX planned_work_when ON operational.planned_work (starts_at) WHERE taken_off_at IS NULL;
REVOKE DELETE ON operational.planned_work FROM mcsa_op_role;
