-- BM-10, BM-32 (L1129, 27 Dec 2026): he tells the brother who co-signed that he finished the Plan, and that brother confirms it or says
-- not yet. OPERATIONAL store. Empty until he taps "Let him know"; goes with the request, so with "Take it back" and either man's account.
-- Rollback: ALTER TABLE operational.plan_backers DROP COLUMN done_at, DROP COLUMN done_answer, DROP COLUMN done_answered_at;
ALTER TABLE operational.plan_backers
  ADD COLUMN done_at timestamptz,
  ADD COLUMN done_answer text CHECK (done_answer IN ('confirmed', 'not_yet')),
  ADD COLUMN done_answered_at timestamptz,
  ADD CHECK (done_at IS NULL OR answer = 'cosigned'),
  ADD CHECK (done_answer IS NULL OR done_at IS NOT NULL),
  ADD CHECK ((done_answer IS NULL) = (done_answered_at IS NULL));
