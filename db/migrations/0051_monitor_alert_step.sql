-- SG4: the monitor may see which step a waiting alert is (push, sms, escalate, backup, remind), so SMS that is switched
-- off is not counted as a failed push. Still never the recipient or the ticket.
-- Rollback: REVOKE SELECT (step) ON clinical.alert_outbox FROM mcsa_mon_role;
GRANT SELECT (step) ON clinical.alert_outbox TO mcsa_mon_role;
