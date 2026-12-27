-- Review of finding 1 (26 Dec 2026): "told" must mean that a phone took the alert. told_at stays the last round (a line in the app, and a try at his phones).
-- told_to: the professionals on call whose phone took it in that round (ids only; empty = nobody's phone). tried_at: the last try at the phones.
-- Rollback: ALTER TABLE clinical.worries DROP COLUMN told_to, DROP COLUMN tried_at;
ALTER TABLE clinical.worries ADD COLUMN told_to uuid[] NOT NULL DEFAULT '{}', ADD COLUMN tried_at timestamptz;
