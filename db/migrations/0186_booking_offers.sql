-- L841 (26 Dec 2026): PR-22 "Propose another time". OPERATIONAL store.
-- A request with offered_at set holds the time the professional put forward, and waits for the man: only his yes confirms it.
-- The man's one-session-at-a-time index leaves an offer out. If it did not, a refused offer would tell the professional that the
-- man has a session with somebody else at that time. The index checks it when he says yes, and only he is told.
-- Rollback: DROP INDEX operational.bookings_member_moment_key; ALTER TABLE operational.bookings DROP COLUMN offered_at;
--           CREATE UNIQUE INDEX bookings_member_moment_key ON operational.bookings (member_account_id, starts_at) WHERE status IN ('requested', 'confirmed') AND starts_at IS NOT NULL;
--           (close open offers first: one may stand at the same time as another session of his)
ALTER TABLE operational.bookings ADD COLUMN offered_at timestamptz, ADD CONSTRAINT bookings_offer_not_confirmed CHECK (offered_at IS NULL OR status <> 'confirmed');
DROP INDEX operational.bookings_member_moment_key;
CREATE UNIQUE INDEX bookings_member_moment_key ON operational.bookings (member_account_id, starts_at)
  WHERE status IN ('requested', 'confirmed') AND starts_at IS NOT NULL AND offered_at IS NULL;
