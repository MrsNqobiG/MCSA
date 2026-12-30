-- N60 (L1150, 30 Dec 2026): staff can ask the man to change his Fireside request; he sends the same request again. OPERATIONAL store.
-- Rollback: UPDATE operational.fireside_requests SET status = 'declined' WHERE status = 'changes'; then put the old CHECK back ('requested', 'approved', 'declined').
ALTER TABLE operational.fireside_requests DROP CONSTRAINT fireside_requests_status_check,
  ADD CONSTRAINT fireside_requests_status_check CHECK (status IN ('requested', 'approved', 'declined', 'changes'));
