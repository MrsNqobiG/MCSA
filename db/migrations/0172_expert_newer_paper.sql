-- F347 (27 Dec 2026): PR-05, a newer paper from a professional who is already checked. OPERATIONAL store. Its own kind, so it never takes the
-- place of a paper somebody approved; one at a time, the newest. Rollback: DELETE FROM operational.expert_credentials WHERE kind = 'renewal'; then put the old CHECK back.
ALTER TABLE operational.expert_credentials DROP CONSTRAINT expert_credentials_kind_check;
ALTER TABLE operational.expert_credentials ADD CONSTRAINT expert_credentials_kind_check CHECK (kind IN ('certificate', 'id_document', 'proof_of_practice', 'renewal'));
