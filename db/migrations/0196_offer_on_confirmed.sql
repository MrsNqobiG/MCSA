-- PR-23 (L1142, 28 Dec 2026): a professional can also offer another time for a session already confirmed. Until the man says yes it stays confirmed for
-- the old time. OPERATIONAL store; no new data.
-- Rollback: UPDATE operational.bookings SET offer_day = NULL, offer_time = NULL, offer_at = NULL WHERE status = 'confirmed';
--           ALTER TABLE operational.bookings DROP CONSTRAINT bookings_offer_open, ADD CONSTRAINT bookings_check1 CHECK (offer_at IS NULL OR status = 'requested');
ALTER TABLE operational.bookings DROP CONSTRAINT bookings_check1;
ALTER TABLE operational.bookings ADD CONSTRAINT bookings_offer_open CHECK (offer_at IS NULL OR status IN ('requested', 'confirmed'));
