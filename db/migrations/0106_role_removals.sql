-- F183 (25 Dec 2026): N72, MD-25 a staff role that an admin took away, and why. OPERATIONAL store. He may read the reason; it goes with his account.
-- Rollback: DROP TABLE operational.role_removals;
CREATE TABLE operational.role_removals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  was text NOT NULL CHECK (was IN ('admin', 'moderator', 'expert')),
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300),
  removed_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  removed_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX role_removals_account ON operational.role_removals (account_id, removed_at DESC);
