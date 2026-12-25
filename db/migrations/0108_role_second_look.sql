-- F189 (25 Dec 2026): PR-47, MD-25 "Ask for a second look" at a staff role that was taken away. OPERATIONAL store, on the removal itself, so it goes
-- with his account. look_enc: his own words, encrypted. The database refuses an answer by the admin who took the role away.
-- Rollback: ALTER TABLE operational.role_removals DROP COLUMN look_enc, DROP COLUMN look_at, DROP COLUMN look_by, DROP COLUMN look_outcome, DROP COLUMN look_reason, DROP COLUMN look_decided_at;
ALTER TABLE operational.role_removals
  ADD COLUMN look_enc bytea,
  ADD COLUMN look_at timestamptz,
  ADD COLUMN look_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ADD COLUMN look_outcome text CHECK (look_outcome IN ('stays', 'changes')),
  ADD COLUMN look_reason text CHECK (length(look_reason) BETWEEN 1 AND 300),
  ADD COLUMN look_decided_at timestamptz,
  ADD CONSTRAINT look_asked CHECK ((look_enc IS NULL) = (look_at IS NULL) AND (look_outcome IS NULL OR look_at IS NOT NULL)),
  ADD CONSTRAINT look_answered CHECK ((look_outcome IS NULL) = (look_decided_at IS NULL) AND (look_outcome IS NULL) = (look_reason IS NULL)),
  ADD CONSTRAINT look_by_another CHECK (look_by IS NULL OR removed_by IS NULL OR look_by <> removed_by);
