-- s24 deletion is a REQUEST followed by a grace period (the design's privacy centre says
-- "Gone in 30 days"), then an eligibility-checked, cascading purge (NODE C3).
ALTER TABLE operational.accounts ADD COLUMN deletion_requested_at timestamptz;
CREATE INDEX accounts_deletion_due_idx ON operational.accounts (deletion_requested_at) WHERE deletion_requested_at IS NOT NULL;
