-- F244 (26 Dec 2026): AD-16 what happened when an admin walked a demo path. OPERATIONAL store. No free text, so nothing about a person can be typed in.
-- Rollback: DROP TABLE operational.demo_runs;
CREATE TABLE operational.demo_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  path text NOT NULL CHECK (path ~ '^[a-z]{1,20}$'),
  stuck_at int CHECK (stuck_at BETWEEN 1 AND 20), -- the step that went wrong; NULL: all of it worked
  walked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX demo_runs_last ON operational.demo_runs (path, captured_at DESC);
REVOKE UPDATE, DELETE ON operational.demo_runs FROM mcsa_op_role;
