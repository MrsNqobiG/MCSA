-- L830 (operator, 1 and 8 Dec 2026: "Stop sharing at once", "Grootman deleting too", "Stay stopped on cancel"; 17 Dec: when
-- a grootman cancels, the men's shares stay hidden from him until each man shares again). OPERATIONAL store.
-- In the database, so no way of asking for a deletion, or of cancelling one, can leave a shared goal behind.
-- When a deletion is asked for, and again when one is cancelled (that catches one asked for before this migration), the
-- server's copies go: those he shared, and those his men shared with him. The goals themselves are on the men's phones.
-- His own shares ending is his withdrawal, recorded once (s11(2)(b)), under the wording he had said yes to. A man whose
-- GROOTMAN is leaving has taken nothing back, so nothing is recorded in his name.
-- Rollback: DROP TRIGGER accounts_shares_stop ON operational.accounts; DROP FUNCTION operational.shares_stop_on_deletion();
CREATE FUNCTION operational.shares_stop_on_deletion() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE said text;
BEGIN
  -- one order for every caller, so a man and his grootman leaving at the same moment never wait for each other
  PERFORM 1 FROM operational.goal_shares s
    WHERE s.member_id = NEW.id OR s.mentorship_id IN (SELECT m.id FROM operational.mentorship m WHERE m.grootman_id = NEW.id)
    ORDER BY s.id FOR UPDATE;
  SELECT c.wording_version INTO said FROM operational.goal_shares s JOIN operational.consent_records c ON c.id = s.consent_record_id
    WHERE s.member_id = NEW.id ORDER BY c.id DESC LIMIT 1;
  IF said IS NOT NULL THEN
    INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version, derived_from)
      VALUES (NEW.id, 'grootman_share', false, said, 'account_deletion');
  END IF;
  DELETE FROM operational.goal_shares s
    WHERE s.member_id = NEW.id OR s.mentorship_id IN (SELECT m.id FROM operational.mentorship m WHERE m.grootman_id = NEW.id);
  RETURN NULL;
END $$;

CREATE TRIGGER accounts_shares_stop
  AFTER UPDATE OF deletion_requested_at ON operational.accounts
  FOR EACH ROW WHEN ((OLD.deletion_requested_at IS NULL) <> (NEW.deletion_requested_at IS NULL))
  EXECUTE FUNCTION operational.shares_stop_on_deletion();
