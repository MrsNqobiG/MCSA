-- BM-32, N117 (F402): a man says he did a step of a Plan a brother co-signed, and that brother confirms it. OPERATIONAL store.
-- Two times and nothing else: no words, no reason, and "not yet" is never stored. Told again after a yes, the first pair is replaced.
-- Rollback: ALTER TABLE operational.plan_backers DROP CONSTRAINT plan_backers_done, DROP COLUMN done_told_at, DROP COLUMN done_confirmed_at;
ALTER TABLE operational.plan_backers
  ADD COLUMN done_told_at timestamptz,
  ADD COLUMN done_confirmed_at timestamptz,
  ADD CONSTRAINT plan_backers_done CHECK (
    (done_told_at IS NULL OR answer = 'cosigned') AND (done_confirmed_at IS NULL OR (done_told_at IS NOT NULL AND done_confirmed_at >= done_told_at)));
