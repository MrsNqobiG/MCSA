-- N98 (L1108, 27 Dec 2026): up to three things he is working towards, from a fixed list (config/striving.v0.json), and who may
-- see them. Never free text. Picks that could say something about his health or faith are refused by the server and stay
-- encrypted on his phone. Seen by nobody until he says so. Both go with his account.
-- Rollback: ALTER TABLE operational.profiles DROP COLUMN striving, DROP COLUMN striving_seen;
ALTER TABLE operational.profiles
  ADD COLUMN striving text[] NOT NULL DEFAULT '{}' CHECK (cardinality(striving) <= 3),
  ADD COLUMN striving_seen text NOT NULL DEFAULT 'nobody' CHECK (striving_seen IN ('nobody', 'crews', 'everyone'));
