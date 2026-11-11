-- L365 (security review F7, 11 Nov). The app's role could INSERT a lockdown that had already ended, or a hold that was
-- already released, skipping the two-admin trigger (0036) and the release rules (0035) altogether. A new lockdown and a
-- new hold now always start open; they end only through the UPDATE paths those migrations guard.
-- Not enforced here, and recorded so in BUILD_LEDGER L365: that an unlock vote's admin_id or a release's released_by is
-- really an admin. That stays the app's check (lockdown.ts, decrypt-guard.ts); a role that can write SQL as the app can
-- still forge two votes from made-up ids.
-- Claimed as "WS6: migration 0037" in mcsa-sA-status.txt.
-- Rollback: DROP TRIGGER lockdown_starts_open ON operational.lockdowns; DROP TRIGGER hold_starts_open ON operational.staff_holds;
--           DROP FUNCTION operational.lockdown_starts_open(); DROP FUNCTION operational.hold_starts_open();
CREATE OR REPLACE FUNCTION operational.lockdown_starts_open() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.ended_at IS NOT NULL THEN RAISE EXCEPTION 'a lockdown starts open; it ends only when two different admins agree'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER lockdown_starts_open BEFORE INSERT ON operational.lockdowns FOR EACH ROW EXECUTE FUNCTION operational.lockdown_starts_open();

CREATE OR REPLACE FUNCTION operational.hold_starts_open() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.released_at IS NOT NULL OR NEW.released_by IS NOT NULL OR NEW.release_note IS NOT NULL THEN
    RAISE EXCEPTION 'a hold starts open; a different admin releases it';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER hold_starts_open BEFORE INSERT ON operational.staff_holds FOR EACH ROW EXECUTE FUNCTION operational.hold_starts_open();
