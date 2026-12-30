-- F201 (25 Dec 2026): GM-15, GM-16 a grootman who is in a crew offers to be its backup: he opens the huddle when the man whose turn it is can't
-- (Δ085, Δ086). OPERATIONAL store. It is a mark on his own membership, so it goes when he leaves the crew or his account goes.
-- Rollback: DROP INDEX operational.crew_one_backup; ALTER TABLE operational.crew_members DROP COLUMN backup_since;
ALTER TABLE operational.crew_members ADD COLUMN backup_since timestamptz;
CREATE UNIQUE INDEX crew_one_backup ON operational.crew_members (crew_id) WHERE backup_since IS NOT NULL;
