-- X-12 (L1156, 30 Dec 2026): when a signed-in account was last used, for the staff idle limit only. OPERATIONAL store. Members' rows keep the time they signed in.
-- Rollback: ALTER TABLE operational.sessions DROP COLUMN seen_at;
ALTER TABLE operational.sessions ADD COLUMN seen_at timestamptz NOT NULL DEFAULT now();
