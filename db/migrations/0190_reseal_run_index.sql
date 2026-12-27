-- L942: the monitor asks at every tick whether the key-change tool has run since the last alert about it, with no time limit, so
-- a run while the app was down is still told. Without this index that would read the whole audit log each time.
-- Additive. Rollback: DROP INDEX audit.audit_log_reseal_runs;
CREATE INDEX audit_log_reseal_runs ON audit.log (at) WHERE event_type = 'field.reseal_started';
