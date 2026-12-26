-- L838 (26 Dec 2026): HP-32, an entry that must be corrected stays on a list until an admin says the correction is in. OPERATIONAL store.
-- Only the admin's word: the entry itself changes through tools/directory-verify.mjs.
-- Rollback: DROP INDEX operational.directory_problems_to_fix; ALTER TABLE operational.directory_problems DROP COLUMN corrected_at, DROP COLUMN corrected_by;
ALTER TABLE operational.directory_problems
  ADD COLUMN corrected_at timestamptz,
  ADD COLUMN corrected_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ADD CONSTRAINT directory_problems_corrected CHECK (corrected_at IS NULL OR (outcome IS NOT NULL AND outcome = 'fix'));
CREATE INDEX directory_problems_to_fix ON operational.directory_problems (checked_at) WHERE outcome = 'fix' AND corrected_at IS NULL;
