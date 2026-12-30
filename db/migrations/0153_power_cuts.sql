-- F243 (26 Dec 2026): AD-15 the power cuts an admin typed in, by province. OPERATIONAL store. No man's data and no place closer than a province.
-- Rollback: DROP TABLE operational.power_cuts;
CREATE TABLE operational.power_cuts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  province text CHECK (length(province) <= 40), -- NULL: the whole country
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  heard_from text NOT NULL CHECK (heard_from IN ('company', 'municipality', 'person')),
  put_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  taken_off_at timestamptz,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (ends_at > starts_at AND ends_at <= starts_at + interval '24 hours')
);
CREATE INDEX power_cuts_when ON operational.power_cuts (starts_at) WHERE taken_off_at IS NULL;
CREATE UNIQUE INDEX power_cuts_once ON operational.power_cuts (coalesce(province, ''), starts_at, ends_at) WHERE taken_off_at IS NULL;
REVOKE DELETE ON operational.power_cuts FROM mcsa_op_role;
