-- SG1 (operator, 22 Dec: safety gaps first) — a Tier-1 request nobody has claimed keeps reminding people. Before this a
-- request got no alert step after its first two minutes, and after 24 h the planner stopped looking at it.
-- step 'remind': ONE row per (ticket, round, recipient) however long he waits. `slot` is the last reminder period it was
-- queued for; a later period sets the row back to pending, so the table does not grow with the wait.
-- Rollback:
--   DELETE FROM clinical.alert_outbox WHERE step = 'remind';
--   ALTER TABLE clinical.alert_outbox DROP CONSTRAINT alert_outbox_step_check;
--   ALTER TABLE clinical.alert_outbox ADD CONSTRAINT alert_outbox_step_check CHECK (step IN ('push', 'sms', 'escalate', 'backup'));
--   ALTER TABLE clinical.alert_outbox DROP COLUMN slot;
ALTER TABLE clinical.alert_outbox DROP CONSTRAINT alert_outbox_step_check;
ALTER TABLE clinical.alert_outbox ADD CONSTRAINT alert_outbox_step_check CHECK (step IN ('push', 'sms', 'escalate', 'backup', 'remind'));
ALTER TABLE clinical.alert_outbox ADD COLUMN slot bigint NOT NULL DEFAULT 0;
