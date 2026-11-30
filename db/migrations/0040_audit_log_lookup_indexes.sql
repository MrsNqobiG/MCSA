-- L395 (full gate on L390: ARCH-5, LAST-2, and the queue's replay check). Refused staff tries are now a member-writable
-- event type (capped per account per hour, operator 30 Nov), so the queries that pick one type and one actor out of the
-- log must not walk every row in the window:
--   · the security console's staff filter, and the decryption guard's per-actor counts  → (event_type, actor, at)
--   · the decryption guard's all-actor counts and the monitor's per-type windows          → (event_type, at)
--   · the audit queue's "already replayed?" check (a hard stop never writes an event twice) → (meta->>'qid'), partial
-- Indexes only: no row, column or grant changes.
-- Rollback: DROP INDEX audit.audit_log_type_actor_at_idx, audit.audit_log_type_at_idx, audit.audit_log_qid_idx;
CREATE INDEX IF NOT EXISTS audit_log_type_actor_at_idx ON audit.log (event_type, actor, at);
CREATE INDEX IF NOT EXISTS audit_log_type_at_idx ON audit.log (event_type, at);
CREATE INDEX IF NOT EXISTS audit_log_qid_idx ON audit.log ((meta->>'qid')) WHERE meta ? 'qid';
