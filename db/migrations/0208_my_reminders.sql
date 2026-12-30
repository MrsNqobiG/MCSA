-- F392 (MS-26, X-13, X-14, HP-27, N32) — a man's own phone may be told that something is waiting. OPERATIONAL store.
-- He asks for it, picks the time, and one neutral line is all that is ever sent. Nothing here says what was waiting.
-- sub_enc is field-encrypted: a push address and its keys let the holder send to that phone.
-- Apart from staff_alert_devices on purpose: a log-out ends these, and never an on-call person's alerts.
-- Rollback: DROP TABLE operational.my_reminder_phones; DROP TABLE operational.my_reminders;
CREATE TABLE operational.my_reminders (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  at_minute int NOT NULL DEFAULT 1080 CHECK (at_minute BETWEEN 0 AND 1439),      -- South African time
  quiet_from int NOT NULL DEFAULT 1320 CHECK (quiet_from BETWEEN 0 AND 1439),    -- 22:00 to 07:00 (operator, ON-19)
  quiet_to int NOT NULL DEFAULT 420 CHECK (quiet_to BETWEEN 0 AND 1439),
  last_day date,                                                                -- the last day the daily line went
  last_session_at timestamptz NOT NULL DEFAULT now(),                           -- session reminders older than this are done
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.my_reminder_phones (
  endpoint_hash bytea PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  sub_enc bytea NOT NULL,
  label text NOT NULL CHECK (length(label) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  gone_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX my_reminder_phones_account_idx ON operational.my_reminder_phones (account_id);
