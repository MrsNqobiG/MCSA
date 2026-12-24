-- F62. A check-in that waited on his phone: captured_at is when he tapped, `at` is when we got it, as consent records do.
-- Until now captured_at held the arrival time and the wait stood only in the words of derived_from; older rows are dated
-- from those words. Two indexes: "did he check in today?" is asked every time the app opens. Safe to run twice.
-- Rollback: DROP INDEX clinical.checkins_account_at_idx, clinical.checkins_at_idx; UPDATE clinical.checkins SET captured_at = at;
CREATE INDEX IF NOT EXISTS checkins_account_at_idx ON clinical.checkins (account_ref, at);
CREATE INDEX IF NOT EXISTS checkins_at_idx ON clinical.checkins (at);
UPDATE clinical.checkins
   SET captured_at = at - make_interval(secs => substring(derived_from from '^queued on device ([0-9]{1,8})s$')::int)
 WHERE source = 'offline_queue' AND derived_from ~ '^queued on device [0-9]{1,8}s$';
