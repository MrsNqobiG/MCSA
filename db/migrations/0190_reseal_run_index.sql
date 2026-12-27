-- L942: the monitor asks at every tick whether the key-change tool has run since the last alert about it, with no time limit, so
-- a run while the app was down is still told. Without this index that would read the whole audit log each time.
-- The second index answers the other half: when was the last alert about it. Most of the time there is none, and that must be as quick.
-- Additive. Rollback: DROP INDEX audit.audit_log_reseal_runs, monitor.alerts_key_runs;
CREATE INDEX audit_log_reseal_runs ON audit.log (at) WHERE event_type = 'field.reseal_started';
CREATE INDEX alerts_key_runs ON monitor.alerts (at) WHERE detector = 'decrypt_volume' AND summary ? 'keyRotationRuns';
