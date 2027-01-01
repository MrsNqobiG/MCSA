-- L833 (the operator's answers of 1, 8 and 17 Dec 2026 on goal sharing: asking for deletion "stops all goal sharing straight
-- away", and it stays stopped on a cancel), for a Plan shared with a crew brother (0071). OPERATIONAL store.
-- When either man asks for his account to be deleted, and again when he cancels (that catches one asked for before this
-- migration), the copies between them go. The Plan itself is on the owner's phone.
-- Rollback: DROP TRIGGER accounts_plan_asks_stop ON operational.accounts; DROP FUNCTION operational.plan_asks_stop_on_deletion();
CREATE FUNCTION operational.plan_asks_stop_on_deletion() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- one order for every caller, so two men leaving at the same moment never wait for each other
  PERFORM 1 FROM operational.plan_backers p WHERE NEW.id IN (p.owner_id, p.backer_id) ORDER BY p.id FOR UPDATE;
  DELETE FROM operational.plan_backers p WHERE NEW.id IN (p.owner_id, p.backer_id);
  RETURN NULL;
END $$;

CREATE TRIGGER accounts_plan_asks_stop
  AFTER UPDATE OF deletion_requested_at ON operational.accounts
  FOR EACH ROW WHEN ((OLD.deletion_requested_at IS NULL) <> (NEW.deletion_requested_at IS NULL))
  EXECUTE FUNCTION operational.plan_asks_stop_on_deletion();
