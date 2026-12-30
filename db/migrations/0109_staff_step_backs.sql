-- F190 (25 Dec 2026): PR-45, N105, N106 a professional, moderator or admin gives his staff role back himself. OPERATIONAL store. One tap, then an
-- undo window; the role ends when it closes. The row stays so he can read his thank-you page, and goes with his account. No reason is asked.
-- Rollback: DROP TABLE operational.staff_step_backs;
CREATE TABLE operational.staff_step_backs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  was text NOT NULL CHECK (was IN ('admin', 'moderator', 'expert')),
  asked_at timestamptz NOT NULL DEFAULT now(),
  takes_effect_at timestamptz NOT NULL,
  done_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX staff_step_backs_one_open ON operational.staff_step_backs (account_id) WHERE done_at IS NULL;
