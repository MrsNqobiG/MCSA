-- F195 (25 Dec 2026): PR-03, PR-04 what a professional reads when his check needs more or ends in a no, and his second look by a different person.
-- OPERATIONAL store. to_him: the words HE reads; `note` stays the checker's own (he can still ask for it in his data copy, as before).
-- Rollback: DROP TABLE operational.verification_second_looks; DELETE FROM operational.verification_decisions WHERE decision = 'more_info';
--   ALTER TABLE operational.verification_decisions DROP COLUMN to_him; then put the decision check back to ('verified', 'declined').
ALTER TABLE operational.verification_decisions DROP CONSTRAINT verification_decisions_decision_check;
ALTER TABLE operational.verification_decisions ADD CONSTRAINT verification_decisions_decision_check CHECK (decision IN ('verified', 'declined', 'more_info'));
ALTER TABLE operational.verification_decisions ADD COLUMN to_him text CHECK (length(to_him) BETWEEN 1 AND 300);
CREATE TABLE operational.verification_second_looks (
  decision_id uuid PRIMARY KEY REFERENCES operational.verification_decisions(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  words text CHECK (length(words) BETWEEN 1 AND 400),
  asked_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX verification_second_looks_one_open ON operational.verification_second_looks (account_id) WHERE closed_at IS NULL;
