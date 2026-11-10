-- S5 / L358 (Amendment 01 §4b, approved 10 Nov; Data Self-Defence D6). A LOCKDOWN stops the app releasing
-- help-request words to any staff account. Fixed rules start it (the overall read ceiling) or an admin does; two
-- different admins, each with a typed reason, end it. It never deletes anything, and nothing on the man's help path
-- reads these tables: the help card, "I'm not safe" and claiming keep working during a lockdown.
-- Claimed as "WS6: migration 0036" in mcsa-sA-status.txt.
-- Rollback: DROP TABLE operational.lockdown_unlocks; DROP TABLE operational.lockdowns;
CREATE TABLE operational.lockdowns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at timestamptz NOT NULL DEFAULT now(),
  trigger text NOT NULL CHECK (trigger IN ('decrypt_volume', 'admin')),
  started_by uuid,                                    -- the admin, or NULL when the fixed rule started it
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300), -- the admin's words, or the rule's own line
  reads_in_window integer,
  ended_at timestamptz,
  source text NOT NULL DEFAULT 'lockdown',
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (trigger <> 'admin' OR started_by IS NOT NULL)
);
-- one lockdown at a time
CREATE UNIQUE INDEX lockdowns_one_active ON operational.lockdowns ((true)) WHERE ended_at IS NULL;

CREATE TABLE operational.lockdown_unlocks (
  lockdown_id uuid NOT NULL REFERENCES operational.lockdowns(id),
  admin_id uuid NOT NULL,
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300),
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lockdown_id, admin_id)                -- one vote per admin per lockdown: two votes = two people
);

-- The app may start a lockdown, vote and end it; nothing else. No DELETE anywhere; no change to a vote; only the end time
-- of a lockdown can be set.
REVOKE DELETE, UPDATE ON operational.lockdowns FROM mcsa_op_role;
GRANT UPDATE (ended_at) ON operational.lockdowns TO mcsa_op_role;
REVOKE DELETE, UPDATE ON operational.lockdown_unlocks FROM mcsa_op_role;

-- Review fix (10 Nov): two people, enforced by the database too. A lockdown can end only when two DIFFERENT admins
-- have each recorded a reason; no code path holding the operational role can end it with fewer.
CREATE OR REPLACE FUNCTION operational.lockdown_end_needs_two() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ended_at IS NOT NULL AND OLD.ended_at IS NULL
     AND (SELECT count(DISTINCT admin_id) FROM operational.lockdown_unlocks WHERE lockdown_id = NEW.id) < 2 THEN
    RAISE EXCEPTION 'a lockdown ends only when two different admins have agreed';
  END IF;
  IF OLD.ended_at IS NOT NULL THEN RAISE EXCEPTION 'an ended lockdown stays ended'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lockdown_end_two BEFORE UPDATE ON operational.lockdowns FOR EACH ROW EXECUTE FUNCTION operational.lockdown_end_needs_two();

-- The security console and the decryption guard read the audit log by time; without this every page load scans it.
CREATE INDEX audit_log_at_idx ON audit.log (at);
