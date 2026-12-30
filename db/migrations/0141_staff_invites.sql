-- F219 (25 Dec 2026): MD-26 a moderator hired outside the app joins by a link an admin made. OPERATIONAL store.
-- The link works once and only for days; only a keyed hash of it is kept. Pressing it gives no role: it asks for one, and a second admin decides (0107).
-- `reason` is what the admins read. Never a real name: the page says so.
-- Rollback: DROP TABLE operational.staff_invites;
CREATE TABLE operational.staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300),
  made_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  runs_out_at timestamptz NOT NULL,
  outcome text CHECK (outcome IN ('used', 'wrong_person', 'taken_back')),
  ended_at timestamptz,
  request_id uuid REFERENCES operational.approvals(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (ended_at IS NULL)),
  CHECK (request_id IS NULL OR outcome = 'used')
);
CREATE INDEX staff_invites_maker ON operational.staff_invites (made_by) WHERE made_by IS NOT NULL;
CREATE INDEX staff_invites_request ON operational.staff_invites (request_id) WHERE request_id IS NOT NULL;
