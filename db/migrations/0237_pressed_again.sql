-- L949 (fifteenth review): he presses "I'm not safe right now" again before his phone knows that the first press arrived.
-- It is the same request, so nothing new is raised; that he pressed again, and when, is an event on it. Never who.
-- Rollback: DELETE FROM clinical.ticket_events WHERE kind = 'pressed_again';
--   then drop ticket_events_kind_check and add it back with the list in 0052_care_thread_closed.sql, and with 'reopened' and
--   'handed_over' as well if 0058_crisis_desk.sql has been applied.
-- 'reopened' and 'handed_over' are not written on this branch. They belong to 0058_crisis_desk.sql, which is not on main yet and
-- writes the same list again: that file needs 'pressed_again' in it before it lands, so that either order gives one and the same list.
-- Every "I'm not safe" waits while this table is held: it gives up its turn after two seconds (the release stops, the version that works stays up),
-- and NOT VALID: the rows that are there are not read again, for they passed a shorter list of the same words. New rows are checked.
SET LOCAL lock_timeout = '2s';
ALTER TABLE clinical.ticket_events DROP CONSTRAINT IF EXISTS ticket_events_kind_check;
ALTER TABLE clinical.ticket_events ADD CONSTRAINT ticket_events_kind_check
  CHECK (kind IN ('created','presorted','broadcast','claimed','timeout','fallback','decrypted','closed','progress','lease_lapsed','thread_closed','thread_reopened','reopened','handed_over','pressed_again')) NOT VALID;
