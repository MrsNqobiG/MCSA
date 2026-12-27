-- L973 (27 Dec 2026): N61, an admin writes down that a new moderator did the course outside the app. OPERATIONAL store.
-- Until then he leaves the review queue to a colleague who is on (src/lib/server/review-gate.ts). Needs 0188.
-- Rollback: ALTER TABLE operational.staff_training DROP COLUMN course_at, DROP COLUMN course_by;
ALTER TABLE operational.staff_training
  ADD COLUMN course_at timestamptz,
  ADD COLUMN course_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL;
