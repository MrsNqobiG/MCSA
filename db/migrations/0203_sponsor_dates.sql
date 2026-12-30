-- F377 (28 Dec 2026): SP-02 when a sponsor's contract starts and ends. OPERATIONAL store. Both days are in it, by the day in South Africa.
-- A sponsor without dates is a draft: no code for it can be made or used. Sponsors that were here before this are drafts until an admin fills in the dates.
-- OPEN (operator, per contract): what happens to men already in when it ends. They stay in, and the app says that the sessions are over.
-- Rollback: ALTER TABLE operational.sponsors DROP COLUMN starts_on, DROP COLUMN ends_on;
ALTER TABLE operational.sponsors ADD COLUMN starts_on date, ADD COLUMN ends_on date,
  ADD CONSTRAINT sponsors_dates CHECK ((starts_on IS NULL) = (ends_on IS NULL) AND ends_on >= starts_on);
