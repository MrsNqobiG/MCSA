-- L985 (operator, 25 Oct 2026: "One typed reason per queue per shift"). OPERATIONAL store, on his own shift, so it ends with the shift, is in his data
-- copy and goes with his account. One sealed reason for each queue ({"reports": "<sealed>"}); each opening is still written in the audit log.
-- Rollback: ALTER TABLE operational.staff_shifts DROP COLUMN reasons_enc; (each opening then asks again, as before)
ALTER TABLE operational.staff_shifts ADD COLUMN reasons_enc jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(reasons_enc) = 'object');
