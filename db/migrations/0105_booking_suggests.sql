-- F182 (25 Dec 2026): PR-46 when a professional can't make a session he may name a colleague. OPERATIONAL store.
-- A name for the man to choose or not: nothing is booked, and the colleague gets nothing about him.
-- Rollback: ALTER TABLE operational.bookings DROP COLUMN suggests_id;
ALTER TABLE operational.bookings ADD COLUMN suggests_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL, ADD CONSTRAINT bookings_suggests CHECK (suggests_id IS NULL OR (status = 'declined' AND suggests_id <> expert_account_id));
