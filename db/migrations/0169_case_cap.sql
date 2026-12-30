-- F343 (27 Dec 2026): N45, how many men one professional has in hand at most. OPERATIONAL store: one number for the team and who set it.
-- Each change is its own row, the newest counts; no row means the recommended number in config/case-cap.v0.json. Rollback: DROP TABLE operational.case_caps;
CREATE TABLE operational.case_caps (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  most int NOT NULL CHECK (most BETWEEN 1 AND 40),
  set_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
REVOKE UPDATE, DELETE ON operational.case_caps FROM mcsa_op_role;
GRANT UPDATE (set_by) ON operational.case_caps TO mcsa_op_role;
