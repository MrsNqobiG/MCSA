-- F350 (27 Dec 2026): PR-23, a confirmed session that did not happen. OPERATIONAL store. Never whose fault: the professional says only that they
-- did not meet, the man reads the same, and nothing counts it against him. Rollback: ALTER TABLE operational.bookings DROP COLUMN not_met_at;
ALTER TABLE operational.bookings ADD COLUMN not_met_at timestamptz, ADD CONSTRAINT bookings_not_met_confirmed CHECK (not_met_at IS NULL OR status = 'confirmed');
