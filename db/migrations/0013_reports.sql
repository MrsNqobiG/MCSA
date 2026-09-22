-- Reports = the ENFORCEMENT queue (M6). Lives in the OPERATIONAL store, on purpose: distress
-- items live in clinical.review_items, and the two are separated by construction — the
-- moderator's page reads this table and cannot see the other (scripts/audit/two-queues.mjs).
-- A report is filed by a visible button, never a gesture (accessibility addendum v3.4, E4).
-- Targets are referenced by value (a post id, a handle, a demo DM id) — no cross-store keys.
CREATE TABLE operational.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  reporter_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  target_kind text NOT NULL CHECK (target_kind IN ('post', 'member', 'dm')),
  target_ref text NOT NULL,
  room_id text,
  reason text CHECK (reason IS NULL OR length(reason) <= 300),
  is_demo_target boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'kept', 'removed')),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  decision_note text CHECK (decision_note IS NULL OR length(decision_note) <= 300),
  -- a decision must say who, when and why
  CHECK (status = 'open' OR (decided_by IS NOT NULL AND decided_at IS NOT NULL AND decision_note IS NOT NULL)),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX reports_open_idx ON operational.reports (status, created_at);
