-- L108 (from the independent review of the alert outbox): a Tier-1 ticket RETURNED by a lapsed claim lease (ST5) is
-- waiting for a person again, but its (ticket, recipient, step) alerts were already sent or cancelled, so the unique key
-- made the outbox alert nobody. Each waiting episode is now an alert ROUND: the lease return starts the next one, and the
-- unique key includes it. A round's clock starts when it begins (the raise for round 0, the return for later rounds).
-- Rollback:
--   ALTER TABLE clinical.alert_outbox DROP CONSTRAINT alert_outbox_round_key;
--   DELETE FROM clinical.alert_outbox WHERE round > 0;
--   ALTER TABLE clinical.alert_outbox ADD CONSTRAINT alert_outbox_ticket_id_recipient_step_key UNIQUE (ticket_id, recipient, step);
--   ALTER TABLE clinical.alert_outbox DROP COLUMN round;
--   ALTER TABLE clinical.crisis_tickets DROP COLUMN alert_round, DROP COLUMN round_started_at;
ALTER TABLE clinical.crisis_tickets ADD COLUMN alert_round integer NOT NULL DEFAULT 0;
ALTER TABLE clinical.crisis_tickets ADD COLUMN round_started_at timestamptz;
ALTER TABLE clinical.alert_outbox ADD COLUMN round integer NOT NULL DEFAULT 0;
ALTER TABLE clinical.alert_outbox DROP CONSTRAINT alert_outbox_ticket_id_recipient_step_key;
ALTER TABLE clinical.alert_outbox ADD CONSTRAINT alert_outbox_round_key UNIQUE (ticket_id, round, recipient, step);
