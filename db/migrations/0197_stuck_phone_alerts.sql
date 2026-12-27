-- L951 (operator, 27 Dec 2026: "Yes, build it"): when a request kept on a phone is reported as stuck, the admins' phones ring.
-- One row per kind of alert: up to which report they were told, how many reports it covered, when, and how many people's phones took it
-- (0 = nobody's, so it is tried again). Counts and times only: no account, nothing about the man or his phone.
-- The monitor may read the running number of a report, to know which ones are new; it was already allowed the time, name and props.
-- Rollback: DROP TABLE monitor.stuck_alerts; REVOKE SELECT (id) ON analytics.events FROM mcsa_mon_role;
CREATE TABLE monitor.stuck_alerts (
  step text PRIMARY KEY CHECK (step IN ('30m', '2h', 'many')),
  last_id bigint NOT NULL,
  n integer NOT NULL DEFAULT 0,
  told_at timestamptz,
  tried_at timestamptz,
  took integer NOT NULL DEFAULT 0
);
INSERT INTO monitor.stuck_alerts (step, last_id) SELECT s, (SELECT coalesce(max(id), 0) FROM analytics.events) FROM unnest(ARRAY['30m', '2h', 'many']) s;
GRANT SELECT, INSERT, UPDATE, DELETE ON monitor.stuck_alerts TO mcsa_mon_role;
GRANT SELECT (id) ON analytics.events TO mcsa_mon_role;
