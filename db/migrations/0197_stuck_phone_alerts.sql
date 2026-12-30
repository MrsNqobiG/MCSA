-- L951 (operator, 27 Dec 2026: "Yes, build it"): when a request kept on a phone is reported as stuck, the admins' phones ring.
-- One row per kind of alert: up to which quarter of an hour, and how many reports in it and the one before, they were told, how many reports it covered, when, and how many people's phones took it
-- (0 = nobody's, so it is tried again). Counts and times only: no account, nothing about the man or his phone.
-- The monitor may read no more of a report than before: its quarter of an hour, name and props.
-- Rollback: DROP TABLE monitor.stuck_alerts;
CREATE TABLE monitor.stuck_alerts (
  step text PRIMARY KEY CHECK (step IN ('30m', '2h', 'many')),
  seen_at timestamptz NOT NULL,
  seen_n integer NOT NULL DEFAULT 0,
  n integer NOT NULL DEFAULT 0,
  told_at timestamptz,
  tried_at timestamptz,
  took integer NOT NULL DEFAULT 0
);
INSERT INTO monitor.stuck_alerts (step, seen_at) SELECT s, now() FROM unnest(ARRAY['30m', '2h', 'many']) s;
GRANT SELECT, INSERT, UPDATE, DELETE ON monitor.stuck_alerts TO mcsa_mon_role;
