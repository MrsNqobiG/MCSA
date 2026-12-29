-- 0218: F441 (GM-45) — each man whose grootman is away is asked by the team what he wants: wait for him, or somebody else. OPERATIONAL store.
-- One row for one man and one time away (its first moment), so a new break asks again. No reason is kept, and which kind of away it was is not said.
-- Rollback: DROP TABLE operational.grootman_handovers;
CREATE TABLE operational.grootman_handovers (
  mentorship_id uuid NOT NULL REFERENCES operational.mentorship(id) ON DELETE CASCADE,
  away_since timestamptz NOT NULL,
  offered_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  offered_at timestamptz,
  waits_at timestamptz,                        -- he said he waits for him; asking for somebody else ends the pairing instead
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (mentorship_id, away_since),
  CHECK (offered_at IS NOT NULL OR waits_at IS NOT NULL),
  CHECK (offered_by IS NULL OR offered_at IS NOT NULL)
);
CREATE INDEX grootman_handovers_by ON operational.grootman_handovers (offered_by);
