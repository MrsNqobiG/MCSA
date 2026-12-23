-- M21 (operator, 19 Oct: "he can close the thread"). Closing and reopening are events on his request: when, never why.
-- The request itself is untouched: only a person on the team ends that.
-- Rollback: DELETE FROM clinical.ticket_events WHERE kind IN ('thread_closed','thread_reopened');
--   then drop ticket_events_kind_check and add it back with the list in 0021_claim_lease.sql.
ALTER TABLE clinical.ticket_events DROP CONSTRAINT IF EXISTS ticket_events_kind_check;
ALTER TABLE clinical.ticket_events ADD CONSTRAINT ticket_events_kind_check
  CHECK (kind IN ('created','presorted','broadcast','claimed','timeout','fallback','decrypted','closed','progress','lease_lapsed','thread_closed','thread_reopened'));
