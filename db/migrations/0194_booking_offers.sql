-- PR-22 (L1138, 28 Dec 2026): a professional answers a request with another time, and the man says yes or no to it. OPERATIONAL store.
-- At most one offer on a booking, only while it waits for an answer; answering, moving or cancelling the booking clears it. No reason is kept.
-- Rollback: ALTER TABLE operational.bookings DROP COLUMN offer_day, DROP COLUMN offer_time, DROP COLUMN offer_at;
ALTER TABLE operational.bookings
  ADD COLUMN offer_day text CHECK (length(offer_day) <= 12),
  ADD COLUMN offer_time text CHECK (length(offer_time) <= 8),
  ADD COLUMN offer_at timestamptz,
  ADD CHECK ((offer_at IS NULL) = (offer_day IS NULL) AND (offer_at IS NULL) = (offer_time IS NULL)),
  ADD CHECK (offer_at IS NULL OR status = 'requested');
