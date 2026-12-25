-- F144 (full build, 25 Dec 2026): GM-21 "I can't co-sign this one". OPERATIONAL store.
-- A grootman can step aside from a goal a man shared with him. It is one answer: never on a goal he has co-signed.
-- Rollback: ALTER TABLE operational.goal_shares DROP COLUMN answered_at, DROP COLUMN declined_at; (the constraint goes with it)
ALTER TABLE operational.goal_shares
  ADD COLUMN declined_at timestamptz,
  ADD COLUMN answered_at timestamptz, -- when he last answered, whatever the answer was
  ADD CONSTRAINT goal_shares_one_answer CHECK (cosigned_at IS NULL OR declined_at IS NULL);
UPDATE operational.goal_shares SET answered_at = cosigned_at WHERE cosigned_at IS NOT NULL;
