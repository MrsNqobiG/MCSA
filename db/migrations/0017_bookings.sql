-- M3.6 — sessions a member requests from a VERIFIED expert (A22 → A23 → A24), confirmed or declined
-- by the expert (E4 / the native claim view). OPERATIONAL store: a booking names two accounts and a
-- slot — no presenting issue, no clinical content (a session's substance is never stored here; DMs and
-- session threads are M5 with their own safety design). The slot is the design's own text (a weekday,
-- a time, a mode) — never a real calendar until the operator decides one.
CREATE TABLE operational.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  expert_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('Call', 'Video', 'Text')),
  day text NOT NULL CHECK (length(day) <= 12),
  time text NOT NULL CHECK (length(time) <= 8),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'declined', 'cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX bookings_expert_idx ON operational.bookings (expert_account_id, status, created_at);
CREATE INDEX bookings_member_idx ON operational.bookings (member_account_id, created_at);
