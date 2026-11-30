-- L398 (full gate on L395): the s23 export reads his access log in keyset pages, by three predicates (he is the actor;
-- the entry names one of his help requests; the entry names his account). Each needs its own index, or every page walks
-- the whole log under the pool's 8 s statement limit. Indexes only: no row, column or grant changes.
-- Rollback: DROP INDEX audit.audit_log_actor_id_idx, audit.audit_log_ticket_id_idx, audit.audit_log_account_ref_idx;
CREATE INDEX IF NOT EXISTS audit_log_actor_id_idx ON audit.log (actor, id);
CREATE INDEX IF NOT EXISTS audit_log_ticket_id_idx ON audit.log ((meta->>'ticketId'), id) WHERE meta ? 'ticketId';
CREATE INDEX IF NOT EXISTS audit_log_account_ref_idx ON audit.log ((meta->>'accountRef'), id) WHERE meta ? 'accountRef';
