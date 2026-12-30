-- F232 (25 Dec 2026): PR-01 — a professional reads his own notice before his details or papers leave his phone. The same record as the
-- staff notice (0104), one row for each notice. OPERATIONAL store.
-- Rollback: DELETE FROM operational.staff_notice_read WHERE notice = 'pro'; ALTER TABLE operational.staff_notice_read DROP CONSTRAINT staff_notice_read_pkey, ADD PRIMARY KEY (account_id), DROP COLUMN notice;
ALTER TABLE operational.staff_notice_read ADD COLUMN notice text NOT NULL DEFAULT 'staff' CHECK (notice IN ('staff', 'pro'));
ALTER TABLE operational.staff_notice_read DROP CONSTRAINT staff_notice_read_pkey, ADD PRIMARY KEY (account_id, notice);
