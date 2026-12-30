-- F194 (25 Dec 2026): MD-10, MD-11 a man can be warned about something he wrote while it stays up. OPERATIONAL store, enforcement only. Nothing
-- new is kept: a warning is one more kind of staff notice, with the same reason, the same second look and the same place in his data copy.
-- Rollback: DELETE FROM operational.staff_notices WHERE kind = 'warning'; then put the check below back to ('removal', 'timeout').
ALTER TABLE operational.staff_notices DROP CONSTRAINT staff_notices_kind_check;
ALTER TABLE operational.staff_notices ADD CONSTRAINT staff_notices_kind_check CHECK (kind IN ('removal', 'timeout', 'warning'));
