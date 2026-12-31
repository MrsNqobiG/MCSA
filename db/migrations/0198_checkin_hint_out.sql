-- L942 (31 Dec 2026): CLINICAL store. A heavy check-in's request kept the mood word itself, readable, in its first event ("hint": "heavy"),
-- while the check-in beside it is encrypted. The app no longer writes it (triage.ts, insertTicket); this takes it off the rows already there.
-- Still to be seen: only the heaviest face makes a request, so its source ('checkin') tells the same.
-- Rollback: none needed (nothing reads it); the word can't be put back, and must not be.
UPDATE clinical.ticket_events SET meta = meta - 'hint' WHERE kind = 'created' AND meta->>'source' = 'checkin' AND meta ? 'hint';
