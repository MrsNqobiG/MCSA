-- F269: the man whose request this was deleted his account (operator, 30 Nov to 26 Dec). His name is off (raised_by NULL); this says why, so
-- the team is not reminded for ever of somebody nobody can reach, and the list and the admin page can say so. Not who, only when.
ALTER TABLE clinical.crisis_tickets ADD COLUMN owner_gone_at timestamptz;
-- phones_took_at: a phone really took the ordinary alert of this wait. Without it, silence for a kept request could begin before anybody was told.
ALTER TABLE clinical.crisis_tickets ADD COLUMN phones_took_at timestamptz;
-- Rollback: ALTER TABLE clinical.crisis_tickets DROP COLUMN owner_gone_at, DROP COLUMN phones_took_at;
