-- L972 (27 Dec 2026): N61, a new moderator's training. OPERATIONAL store. Which parts he finished, and when he signed. No score and no wrong answers are kept.
-- Until he signed, a moderator who joined by a link opens no live queue (src/lib/server/authz.ts). Moderators from before the link are not locked out.
-- Rollback: DROP TABLE operational.staff_training;
CREATE TABLE operational.staff_training (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  done text[] NOT NULL DEFAULT '{}' CHECK (cardinality(done) <= 40),
  version text,
  signed_at timestamptz,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((signed_at IS NULL) = (version IS NULL))
);
