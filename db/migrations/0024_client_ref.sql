-- L91 — DG1 (Step-up item 1, operator 29 Oct; Master Plan §2.2 #1): a one-time client_ref chosen on the phone makes a
-- re-sent check-in or crisis ticket land once. NULL is allowed (older phones send none; a request without a ref is
-- never dropped — it simply isn't de-duplicated). The ref is a random uuid from the phone: no content, no identity.
-- The check-in and the ticket it raises are written in ONE clinical transaction (src/lib/server/checkin.ts), so a
-- retry after a failure part-way never loses the escalation.
-- Rollback: DROP INDEX clinical.checkins_client_ref_key, clinical.crisis_tickets_client_ref_key;
--           ALTER TABLE clinical.checkins DROP COLUMN client_ref; ALTER TABLE clinical.crisis_tickets DROP COLUMN client_ref;
ALTER TABLE clinical.checkins ADD COLUMN client_ref uuid;
ALTER TABLE clinical.crisis_tickets ADD COLUMN client_ref uuid;
CREATE UNIQUE INDEX checkins_client_ref_key ON clinical.checkins (client_ref) WHERE client_ref IS NOT NULL;
CREATE UNIQUE INDEX crisis_tickets_client_ref_key ON clinical.crisis_tickets (client_ref) WHERE client_ref IS NOT NULL;
