-- L942: the monitor asks at every tick which runs of the key-change tool it has not told yet, with no time limit, so a run while
-- the app was down is still told. Without these the first two would read the whole audit log, and every alert there is, each time.
-- The third: was this man told that his words to the team were lost? Asked at every load of the admin home.
-- The fourth: did this professional open this question? Asked before an answer is taken.
-- Additive. Rollback: DROP INDEX audit.audit_log_reseal_runs, monitor.alerts_key_runs, audit.audit_log_contact_lost_told, audit.audit_log_question_opened;
CREATE INDEX audit_log_reseal_runs ON audit.log (id) WHERE event_type = 'field.reseal_started';
CREATE INDEX alerts_key_runs ON monitor.alerts (((summary->>'keyRotationUpTo')::bigint)) WHERE detector = 'decrypt_volume' AND summary ? 'keyRotationUpTo';
CREATE INDEX audit_log_contact_lost_told ON audit.log ((meta->>'noteId')) WHERE event_type = 'contact.lost_told';
CREATE INDEX audit_log_question_opened ON audit.log ((meta->>'questionId'), actor) WHERE event_type = 'question.decrypt';
