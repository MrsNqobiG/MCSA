-- SG4 (operator, 23 Dec: real staff push alerts; SMS built, switched off) — where an on-call person's alerts go.
-- OPERATIONAL store: a staff member's own phones. No ticket, no request and nothing about any man is recorded here.
-- sub_enc / phone_enc are field-encrypted: a push address and its keys let the holder send to that phone.
-- The three facts are kept apart and only for the LAST alert to each phone, so nothing here grows:
--   accepted_at = the push service took it; shown_at = the phone put it on the screen; opened_at = it was tapped.
-- gone_at = the push service says that phone no longer takes alerts.
-- Rollback: DROP TABLE operational.staff_alert_devices; DROP TABLE operational.staff_alert_phones;
CREATE TABLE operational.staff_alert_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  endpoint_hash bytea NOT NULL UNIQUE,
  sub_enc bytea NOT NULL,
  label text NOT NULL CHECK (length(label) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_token uuid UNIQUE,
  sent_at timestamptz,
  accepted_at timestamptz,
  shown_at timestamptz,
  opened_at timestamptz,
  gone_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX staff_alert_devices_account_idx ON operational.staff_alert_devices (account_id);

CREATE TABLE operational.staff_alert_phones (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  phone_enc bytea NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
