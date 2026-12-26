-- F251 (26 Dec 2026): CP-04 a community partner's lesson, typed in by an admin while partners have no sign-in. OPERATIONAL store.
-- author_id is then the admin who typed it. Rollback: ALTER TABLE operational.pro_lessons DROP COLUMN partner; (delete partner lessons first)
ALTER TABLE operational.pro_lessons ADD COLUMN partner text CHECK (length(partner) BETWEEN 1 AND 80);
