-- L942: the monitor asks at every tick which runs of the key-change tool it has not told yet, with no time limit, so a run while
-- the app was down is still told. Without these the first two would read the whole audit log, and every alert there is, each time.
-- The third: was this man told that his words to the team were lost? Asked at every load of the admin home.
-- The fourth: did this professional open this question? Asked before an answer is taken.
-- Additive. Rollback: DROP INDEX audit.audit_log_reseal_runs, monitor.alerts_key_runs, audit.audit_log_contact_lost_told, audit.audit_log_question_opened;
-- Each build holds back every new line in the log while it runs, "I'm not safe" included. So none may take long: past these limits the
-- whole file is undone, the release stops and the version that works stays up. Then build them by hand first (docs/DEPLOY.md, "An index that takes too long").
-- The log stays shut from the first of its three builds to the end of the file, so the limit is for each: half a second, a second and a half in all.
-- The one on monitor.alerts comes first, while the log is still open.
SET LOCAL lock_timeout = '500ms';
SET LOCAL statement_timeout = '500ms';
CREATE INDEX IF NOT EXISTS alerts_key_runs ON monitor.alerts (((summary->>'keyRotationUpTo')::bigint)) WHERE detector = 'decrypt_volume' AND summary ? 'keyRotationUpTo';
CREATE INDEX IF NOT EXISTS audit_log_reseal_runs ON audit.log (id) WHERE event_type = 'field.reseal_started';
CREATE INDEX IF NOT EXISTS audit_log_contact_lost_told ON audit.log ((meta->>'noteId')) WHERE event_type = 'contact.lost_told';
CREATE INDEX IF NOT EXISTS audit_log_question_opened ON audit.log ((meta->>'questionId'), actor) WHERE event_type = 'question.decrypt';
