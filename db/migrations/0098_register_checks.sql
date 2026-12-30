-- F171 (25 Dec 2026): AD-05 a professional's registration is looked up again. OPERATIONAL store. The first check stays in verification_decisions.
-- The note is about the register entry, never the number. A bad result changes nothing by itself: what follows is OPEN (operator).
-- Rollback: DROP TABLE operational.register_checks;
CREATE TABLE operational.register_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  checked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  result text NOT NULL CHECK (result IN ('same', 'changed', 'missing')),
  note text NOT NULL CHECK (length(note) BETWEEN 1 AND 300),
  checked_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX register_checks_account ON operational.register_checks (account_id, checked_at DESC);
