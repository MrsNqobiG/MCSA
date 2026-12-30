-- F445 (ST-18): a professional asks a man they have a confirmed booking with for his name and area. OPERATIONAL store. No word of the man's own
-- is here: which of the fixed reasons, when, and how he answered. One ask for a booking, one open ask for a man and a professional. Gone with either account.
-- Rollback: DROP TABLE operational.detail_asks;
CREATE TABLE operational.detail_asks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES operational.bookings(id) ON DELETE CASCADE,
  member_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  expert_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  why text NOT NULL CHECK (why ~ '^[a-z]{1,20}$'),
  asked_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  answer text CHECK (answer IN ('shared', 'no', 'off')),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (member_account_id <> expert_account_id),
  CHECK ((answered_at IS NULL) = (answer IS NULL))
);
CREATE INDEX detail_asks_man ON operational.detail_asks (member_account_id, asked_at);
CREATE INDEX detail_asks_pro ON operational.detail_asks (expert_account_id, asked_at);
