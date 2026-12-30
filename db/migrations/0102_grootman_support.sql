-- F175 (25 Dec 2026): GM-43 the coordinator's talks with each grootman. OPERATIONAL store. A note is about the grootman, never his men: encrypted,
-- read by admins, in his own data copy. How long notes are kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.grootman_support;
CREATE TABLE operational.grootman_support (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grootman_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  by_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  talked_on date, -- NULL: only the next talk was planned
  note_enc bytea,
  next_on date,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (talked_on IS NOT NULL OR next_on IS NOT NULL), CHECK (note_enc IS NULL OR talked_on IS NOT NULL)
);
CREATE INDEX grootman_support_man ON operational.grootman_support (grootman_id, captured_at DESC);
