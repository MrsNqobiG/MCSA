-- F188 (25 Dec 2026): AD-02 what one admin asks and a different admin decides: giving a staff role, and the name behind a mark in the log.
-- OPERATIONAL store. The database itself refuses a decision by the one who asked. subject_id: who it is about; a request goes with his account.
-- Rollback: DROP TABLE operational.approvals;
CREATE TABLE operational.approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('give_role', 'name_mark')),
  subject_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  role text CHECK (role IN ('admin', 'moderator')),
  mark text CHECK (mark ~ '^[0-9a-f]{6}$'),
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300),
  asked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  outcome text CHECK (outcome IN ('approved', 'declined', 'withdrawn')),
  note text CHECK (length(note) BETWEEN 1 AND 300),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((kind = 'give_role') = (role IS NOT NULL) AND (kind = 'name_mark') = (mark IS NOT NULL)),
  CHECK ((outcome IS NULL) = (decided_at IS NULL)),
  CHECK (outcome IS DISTINCT FROM 'approved' OR decided_by IS DISTINCT FROM asked_by OR decided_by IS NULL),
  CHECK (outcome <> 'declined' OR note IS NOT NULL)
);
CREATE INDEX approvals_open ON operational.approvals (asked_at) WHERE outcome IS NULL;
CREATE INDEX approvals_subject ON operational.approvals (subject_id);
