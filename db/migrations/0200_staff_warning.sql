-- MD-10 (L1154, 30 Dec 2026): a warning: his post stays up and he is told which rule it broke. OPERATIONAL store.
-- Rollback: DELETE FROM operational.staff_notices WHERE kind = 'warning'; then the same two lines with ('removal', 'timeout').
ALTER TABLE operational.staff_notices DROP CONSTRAINT staff_notices_kind_check;
ALTER TABLE operational.staff_notices ADD CONSTRAINT staff_notices_kind_check CHECK (kind IN ('removal', 'timeout', 'warning'));
