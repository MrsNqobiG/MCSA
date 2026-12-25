-- F168 (25 Dec 2026): MD-03, MD-18 a moderator starts and ends a shift, and leaves a note for the next one. OPERATIONAL store. The note is
-- encrypted, is about the work and never about a man, and is never in a log. How long shifts are kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.staff_shifts;
CREATE TABLE operational.staff_shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  note_enc bytea,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (ended_at >= started_at), CHECK (note_enc IS NULL OR ended_at IS NOT NULL)
);
CREATE UNIQUE INDEX staff_shifts_one_open ON operational.staff_shifts (account_id) WHERE ended_at IS NULL;
CREATE INDEX staff_shifts_notes ON operational.staff_shifts (ended_at DESC) WHERE note_enc IS NOT NULL;
