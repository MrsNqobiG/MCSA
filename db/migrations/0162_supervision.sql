-- F267 (26 Dec 2026): N48 supervision of the professionals. The operator: "The clinical lead" does it.
-- supervisors: the one person who holds the job, OPERATIONAL. One row at most. The job ends with his check, his role or his account, and does not come back by itself.
-- supervision_times, supervision_support: when he can meet, and who asked for support for himself (that he asked, never why). OPERATIONAL.
-- supervision_flags: CLINICAL. A professional opens one conversation of his own to that person. A row only lives while it is open; what happened is in the audit log.
-- Rollback: DROP TABLE clinical.supervision_flags, operational.supervision_support, operational.supervision_times, operational.supervisors; DROP FUNCTION operational.supervision_ends() CASCADE;
--   DELETE FROM operational.approvals WHERE kind = 'supervision'; then put approvals_kind_check back as in 0107.
ALTER TABLE operational.approvals DROP CONSTRAINT approvals_kind_check, ADD CONSTRAINT approvals_kind_check CHECK (kind IN ('give_role', 'name_mark', 'supervision'));
CREATE TABLE operational.supervisors (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  only_one boolean NOT NULL DEFAULT true UNIQUE CHECK (only_one),
  given_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE FUNCTION operational.supervision_ends() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN DELETE FROM operational.supervisors WHERE account_id = NEW.id; RETURN NULL; END $$;
CREATE TRIGGER supervision_ends AFTER UPDATE OF role, expert_status, deletion_requested_at ON operational.accounts FOR EACH ROW
  WHEN (NEW.role <> 'expert' OR NEW.expert_status IS DISTINCT FROM 'verified' OR NEW.deletion_requested_at IS NOT NULL) EXECUTE FUNCTION operational.supervision_ends();
CREATE TABLE operational.supervision_times (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supervisor_id uuid NOT NULL REFERENCES operational.supervisors(account_id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  minutes int NOT NULL CHECK (minutes BETWEEN 15 AND 180),
  how text NOT NULL CHECK (length(how) BETWEEN 1 AND 120),
  booked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  booked_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (supervisor_id, starts_at)
);
CREATE INDEX supervision_times_booked ON operational.supervision_times (booked_by) WHERE booked_by IS NOT NULL;
CREATE TABLE operational.supervision_support (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  asked_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE clinical.supervision_flags (
  ticket_id uuid PRIMARY KEY REFERENCES clinical.crisis_tickets(id) ON DELETE CASCADE,
  flagged_by uuid NOT NULL,             -- pseudonymous, no FK: the stores stay apart
  topic text NOT NULL CHECK (topic ~ '^[a-z]{2,20}$'),
  flagged_at timestamptz NOT NULL DEFAULT now(),
  opened_at timestamptz,
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX supervision_flags_by ON clinical.supervision_flags (flagged_by);
