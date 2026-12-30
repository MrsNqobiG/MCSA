-- F399 (N75, SP-05): a third checked total for a sponsor's quarter: men who came to a crew huddle. Same rules as the sessions total.
-- `told` says which words a man read before he typed the code: 1 = joined and sessions, 2 = huddles too. Only men who read the second are counted in it.
-- Rollback: ALTER TABLE operational.sponsor_reports DROP COLUMN huddles; ALTER TABLE operational.sponsor_members DROP COLUMN told;
ALTER TABLE operational.sponsor_members ADD COLUMN told smallint NOT NULL DEFAULT 1 CHECK (told IN (1, 2));
ALTER TABLE operational.sponsor_reports ADD COLUMN huddles int CHECK (huddles >= 10 AND huddles % 10 = 0 AND huddles < joined);
