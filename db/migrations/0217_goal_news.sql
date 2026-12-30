-- 0217: F440 (GM-22) — a man shows his grootman how a co-signed goal is going, each time by his own press: the days, how it stands, and a line of
-- his own if he wants (field-encrypted). OPERATIONAL store. It lives on the shared copy, so "Stop sharing", the pairing and either account take it along.
-- Rollback: ALTER TABLE operational.goal_shares DROP COLUMN news_at, DROP COLUMN news_days, DROP COLUMN news_state, DROP COLUMN news_enc, DROP COLUMN news_wording;
ALTER TABLE operational.goal_shares
  ADD COLUMN news_at timestamptz,
  ADD COLUMN news_days int CHECK (news_days BETWEEN 0 AND 100000),
  ADD COLUMN news_state text CHECK (news_state IN ('going', 'paused', 'reached')),
  ADD COLUMN news_enc bytea,
  ADD COLUMN news_wording text,
  ADD CONSTRAINT goal_shares_news_whole CHECK ((news_at IS NULL) = (news_days IS NULL) AND (news_at IS NULL) = (news_state IS NULL) AND (news_at IS NULL) = (news_wording IS NULL) AND (news_enc IS NULL OR news_at IS NOT NULL)),
  ADD CONSTRAINT goal_shares_news_after_cosign CHECK (news_at IS NULL OR cosigned_at IS NOT NULL);
