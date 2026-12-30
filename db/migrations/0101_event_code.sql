-- F174 (25 Dec 2026): BM-19 the short code the host shows on the day, and that he was there. OPERATIONAL store. Only an admin reads the code.
-- Rollback: ALTER TABLE operational.events DROP COLUMN code; ALTER TABLE operational.event_coming DROP COLUMN came_at;
ALTER TABLE operational.events ADD COLUMN code text CHECK (code ~ '^[A-HJ-NP-Z2-9]{6}$');
ALTER TABLE operational.event_coming ADD COLUMN came_at timestamptz;
