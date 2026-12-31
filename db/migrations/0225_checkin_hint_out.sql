-- L942 (31 Dec 2026): CLINICAL store. Takes the readable mood word off the check-in requests stored before 0224, for good and on purpose.
-- Still to be seen: only the heaviest face makes a request, so its source ('checkin') tells the same. That is also why it can be put back:
-- Rollback: UPDATE clinical.ticket_events SET meta = meta || '{"hint":"heavy"}' WHERE kind = 'created' AND meta->>'source' = 'checkin';
-- Don't, without a reason in writing: nothing reads the word, and it is health information that anybody with this database reads. For the operator to confirm (docs/DEPLOY.md, "Rollback").
UPDATE clinical.ticket_events SET meta = meta - 'hint' WHERE kind = 'created' AND meta->>'source' = 'checkin' AND meta ? 'hint';
