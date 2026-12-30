-- F463 (29 Dec 2026): N12 a link-up that a second look puts back tells the men who were told it was off. OPERATIONAL store.
-- When a man who said he was coming was told that it is off. The mark says nothing about "coming" from then on, and goes the day after as before.
-- Rollback: DELETE FROM operational.crew_linkup_coming WHERE told_off_at IS NOT NULL; ALTER TABLE operational.crew_linkup_coming DROP COLUMN told_off_at;
ALTER TABLE operational.crew_linkup_coming ADD COLUMN told_off_at timestamptz;
