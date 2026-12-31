-- 0128: F336 (operator, "do both"): a request for a person that went without his name only because the server could not tell who he is just then.
-- true: his own phone may still put his name to it, with the request's one-time reference. "I'm not him" turns it off for good.
-- The value says nothing about his health. No new grant: the clinical role already writes this table.
-- The app reads this column at every request for a person: run this before the new app starts, and to go back put the older app back first.
-- Rollback: ALTER TABLE clinical.crisis_tickets DROP COLUMN name_waits; (such requests then stay without a name)
ALTER TABLE clinical.crisis_tickets ADD COLUMN name_waits boolean NOT NULL DEFAULT false;
