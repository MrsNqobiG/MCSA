-- L402 gate 7 (finding: a purge whose identity step fails after the clinical step committed could be cancelled before
-- the next sweep, leaving a live account that had silently lost its check-ins and its link to his help requests).
-- The purge now marks the account, THROUGH its row lock and committed, before it touches any clinical record; from then
-- on a cancellation is refused ("the deletion has started") and every sweep finishes the account. Not health data: a time.
-- Rollback: ALTER TABLE operational.accounts DROP COLUMN purge_started_at; (rights.ts must go back with it).
ALTER TABLE operational.accounts ADD COLUMN purge_started_at timestamptz;
