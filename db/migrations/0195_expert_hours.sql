-- N45 (L1140, 28 Dec 2026): the times in a week a professional takes sessions, out of the times the app offers. OPERATIONAL store.
-- No row: every time is open, as before this. An empty list: no new sessions for now. Goes with the account.
-- Rollback: DROP TABLE operational.expert_hours;
CREATE TABLE operational.expert_hours (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  open_slots text[] NOT NULL CHECK (cardinality(open_slots) <= 42),
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
