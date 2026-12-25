-- F233 (25 Dec 2026): N42 — a professional signs how professionals work here, before a person checks his file, and again when the words change.
-- One line for each time he signs; a line is never changed. It goes with his account. OPERATIONAL store.
-- Rollback: DROP TABLE operational.pro_agreements;
CREATE TABLE operational.pro_agreements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  version int NOT NULL,
  wording text NOT NULL CHECK (wording ~ '^[0-9a-f]{64}$'),
  signed_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (account_id, wording)
);
REVOKE UPDATE, DELETE ON operational.pro_agreements FROM mcsa_op_role;
