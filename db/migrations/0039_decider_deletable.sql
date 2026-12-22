-- L369 (found by session C, 11 Nov; operator 11 Nov: "recommend and assume my agreement"). Two decision tables point at
-- the deciding staff account with ON DELETE SET NULL and ALSO require that column, so deleting a moderator who had
-- decided a report or verified an expert failed, and the POPIA s24 deletion sweep could not remove his identity link:
--   operational.reports (0013): CHECK (status = 'open' OR (decided_by IS NOT NULL AND ...));
--   operational.verification_decisions (0015): decided_by NOT NULL.
-- Now a decision always keeps what, when and why; WHO is required when the decision is MADE (triggers below), and
-- becomes empty when that person is deleted. Same fix session C made in its own 0043 (fireside_requests).
-- Claimed as "WS6: migration 0039" in mcsa-sA-status.txt.
-- Rollback (only once no decided row has an empty decided_by): drop the two triggers and functions,
--   ALTER TABLE operational.verification_decisions ALTER COLUMN decided_by SET NOT NULL, and restore the 0013 CHECK.
DO $$
DECLARE c text;
BEGIN
  FOR c IN SELECT conname FROM pg_constraint
            WHERE conrelid = 'operational.reports'::regclass AND contype = 'c'
              AND pg_get_constraintdef(oid) LIKE '%decided_by IS NOT NULL%' LOOP
    EXECUTE format('ALTER TABLE operational.reports DROP CONSTRAINT %I', c);
  END LOOP;
END $$;
ALTER TABLE operational.reports ADD CONSTRAINT reports_decision_complete
  CHECK (status = 'open' OR (decided_at IS NOT NULL AND decision_note IS NOT NULL));

CREATE OR REPLACE FUNCTION operational.report_decision_names_who() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- any decision MADE now (a new decided row, or a status change to kept/removed) names who; a row left as it was
  -- (its decider since deleted) may stay without one (L369 review)
  IF NEW.status <> 'open' AND NEW.decided_by IS NULL
     AND (TG_OP = 'INSERT' OR NEW.status IS DISTINCT FROM OLD.status OR NEW.decided_at IS DISTINCT FROM OLD.decided_at) THEN
    RAISE EXCEPTION 'a report decision must say who made it';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER report_decision_names_who BEFORE INSERT OR UPDATE ON operational.reports
  FOR EACH ROW EXECUTE FUNCTION operational.report_decision_names_who();

ALTER TABLE operational.verification_decisions ALTER COLUMN decided_by DROP NOT NULL;
CREATE OR REPLACE FUNCTION operational.verification_names_who() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.decided_by IS NULL THEN RAISE EXCEPTION 'a verification decision must say who made it'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER verification_names_who BEFORE INSERT ON operational.verification_decisions -- INSERT only: the ON DELETE SET NULL cascade is an UPDATE and must pass
  FOR EACH ROW EXECUTE FUNCTION operational.verification_names_who();

-- L369 review: a verification decision is a record, written once. The app only INSERTs and reads it (experts.ts,
-- rights.ts), so its role may no longer change or delete one (it could have blanked out who decided). The deletion
-- cascades (an expert deleted: CASCADE; a decider deleted: SET NULL) run as the table owner and still work.
REVOKE UPDATE, DELETE ON operational.verification_decisions FROM mcsa_op_role;
