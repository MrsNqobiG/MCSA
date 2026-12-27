-- L979 (27 Dec 2026): MD-24, when a moderator is told on his phone that something waits. OPERATIONAL store. No row: never. His phones are in staff_alert_devices already.
-- quiet_from, quiet_to: whole hours, South African time, both or neither. last_told_at: so many things at once are one line. Goes with his account.
-- Rollback: DROP TABLE operational.moderator_alerts;
CREATE TABLE operational.moderator_alerts (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kinds text[] NOT NULL DEFAULT '{}' CHECK (kinds <@ ARRAY['report', 'held', 'look']),
  quiet_from smallint CHECK (quiet_from BETWEEN 0 AND 23),
  quiet_to smallint CHECK (quiet_to BETWEEN 0 AND 23),
  last_told_at timestamptz,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((quiet_from IS NULL) = (quiet_to IS NULL) AND quiet_from IS DISTINCT FROM quiet_to OR quiet_from IS NULL AND quiet_to IS NULL)
);
