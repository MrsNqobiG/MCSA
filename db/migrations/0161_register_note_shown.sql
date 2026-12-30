-- F265 (26 Dec 2026): PR-05. OPERATIONAL store. A professional's own page shows an admin's note only when the admin was told he can read it.
-- Notes from before that stay in his download (s23). Rollback: ALTER TABLE operational.register_checks DROP COLUMN note_shown;
ALTER TABLE operational.register_checks ADD COLUMN note_shown boolean NOT NULL DEFAULT false;
