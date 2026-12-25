-- F216 (25 Dec 2026): N60 staff can ask a man to change something in his Fireside request. OPERATIONAL store; no health data.
-- 'changes' = it is with him; when he sends it again it is 'requested', and the note stays so the next reader knows what was asked.
-- Rollback: UPDATE operational.fireside_requests SET status = 'declined' WHERE status = 'changes';
--   ALTER TABLE operational.fireside_requests DROP CONSTRAINT fireside_requests_status_check, ADD CONSTRAINT fireside_requests_status_check CHECK (status IN ('requested', 'approved', 'declined'));
ALTER TABLE operational.fireside_requests DROP CONSTRAINT fireside_requests_status_check;
ALTER TABLE operational.fireside_requests ADD CONSTRAINT fireside_requests_status_check CHECK (status IN ('requested', 'changes', 'approved', 'declined'));
