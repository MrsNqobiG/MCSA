-- L133 (from the independent review of "ask in the moment", worklist N2): a once-only Yes ('crisis_request_once') is
-- recorded at most once per help request. The request's own clientRef is kept in derived_from; this index makes "at most
-- one row per (account, request)" hold even when the in-app attempt and the queue flush send the same request at the
-- same moment (INSERT … WHERE NOT EXISTS alone is not atomic under READ COMMITTED). Consent stays append-only: this
-- adds no UPDATE and no DELETE path.
-- Rollback:
--   DROP INDEX operational.consent_records_once_per_request;
CREATE UNIQUE INDEX consent_records_once_per_request
  ON operational.consent_records (account_id, purpose, derived_from)
  WHERE purpose = 'crisis_request_once' AND derived_from IS NOT NULL;
