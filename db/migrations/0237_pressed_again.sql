-- L949 (fifteenth review): he presses "I'm not safe right now" again before his phone knows that the first press arrived.
-- It is the same request, so nothing new is raised; that he pressed again, and when, is an event on it. Never who.
-- Rollback: DELETE FROM clinical.ticket_events WHERE kind = 'pressed_again';
--   then drop ticket_events_kind_check and add it back with the list in 0052_care_thread_closed.sql.
ALTER TABLE clinical.ticket_events DROP CONSTRAINT IF EXISTS ticket_events_kind_check;
ALTER TABLE clinical.ticket_events ADD CONSTRAINT ticket_events_kind_check
  CHECK (kind IN ('created','presorted','broadcast','claimed','timeout','fallback','decrypted','closed','progress','lease_lapsed','thread_closed','thread_reopened','pressed_again'));
