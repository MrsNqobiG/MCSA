-- SG2 (operator, 22 Dec: safety gaps first) — a consent record is evidence (s11: the burden of proof is ours).
-- 1. Append-only for the app's own login, as 0006 always said and the database never enforced: it may add a record and
--    read it, never change, delete or empty one, nor the words it points at. Deleting an ACCOUNT still removes his
--    records: the cascade runs as the table's owner.
-- 2. client_ref: the phone's one-time reference for one answer, so a copy sent again after a lost reply is one record.
-- Rollback:
--   DROP INDEX operational.consent_records_client_ref_idx;
--   ALTER TABLE operational.consent_records DROP COLUMN client_ref;
--   GRANT UPDATE, DELETE ON operational.consent_records, operational.consent_wordings TO mcsa_op_role;
REVOKE UPDATE, DELETE, TRUNCATE ON operational.consent_records, operational.consent_wordings FROM mcsa_op_role;
ALTER TABLE operational.consent_records ADD COLUMN client_ref uuid;
CREATE UNIQUE INDEX consent_records_client_ref_idx ON operational.consent_records (account_id, client_ref) WHERE client_ref IS NOT NULL;
