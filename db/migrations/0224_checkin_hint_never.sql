-- L942 (31 Dec 2026): CLINICAL store. A heavy check-in's request must never keep the mood word itself, readable, in its first event ("hint": "heavy"):
-- the check-in beside it is encrypted. The app no longer writes it, but a version from before L942 does, and it still serves while the migrations run,
-- when a release stops at the key check, and after a rollback. So the database drops the word, whoever writes it.
-- Only this one word of this one kind of event: the hint of an "I'm not safe" request ('help') opens his messages with the team and stays.
-- In a migration of its own, before the clean-up (0225): the lock it needs is held for a moment, never while old rows are read. While it waits for that lock, every "I'm not safe" waits behind it:
-- so two seconds at most, then nothing is changed, the release stops and can be run again.
-- Rollback: DROP TRIGGER checkin_hint_never ON clinical.ticket_events; DROP FUNCTION clinical.checkin_hint_never();
SET LOCAL lock_timeout = '2s';
CREATE FUNCTION clinical.checkin_hint_never() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  NEW.meta := NEW.meta - 'hint';
  RETURN NEW;
END $$;
CREATE TRIGGER checkin_hint_never BEFORE INSERT ON clinical.ticket_events FOR EACH ROW
  WHEN (NEW.kind = 'created' AND NEW.meta->>'source' = 'checkin' AND NEW.meta ? 'hint') EXECUTE FUNCTION clinical.checkin_hint_never();
