-- L974 (27 Dec 2026): N58, a moderator's break in a shift, and how he was after it. OPERATIONAL store, on his own shift, so both go with his account.
-- after_enc: one of two set words, encrypted, read by him alone. Nothing is kept when he would rather not say. How long is OPEN (lawyer).
-- Rollback: ALTER TABLE operational.staff_shifts DROP COLUMN rest_until, DROP COLUMN after_enc;
ALTER TABLE operational.staff_shifts ADD COLUMN rest_until timestamptz, ADD COLUMN after_enc bytea;
