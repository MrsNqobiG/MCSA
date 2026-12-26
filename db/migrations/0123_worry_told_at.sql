-- Review of the five crisis pieces, finding 1 (26 Dec 2026): when somebody on call was last really told that this worry waits. NULL = nobody yet.
-- A worry raised with nobody on call, put back, or whose claim ran out used to wait without a word to anyone.
-- A time only: no words, no account. Rollback: ALTER TABLE clinical.worries DROP COLUMN told_at;
ALTER TABLE clinical.worries ADD COLUMN told_at timestamptz;
