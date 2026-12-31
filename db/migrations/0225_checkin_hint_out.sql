-- L942 (31 Dec 2026): CLINICAL store. Takes the readable mood word off the check-in requests stored before 0224, for good and on purpose.
-- Still to be seen: only the heaviest face makes a request, so its source ('checkin') tells the same.
-- Rollback: none needed (nothing reads it); the word can't be put back, and must not be.
UPDATE clinical.ticket_events SET meta = meta - 'hint' WHERE kind = 'created' AND meta->>'source' = 'checkin' AND meta ? 'hint';
