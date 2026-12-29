-- F438 (GM-44, GM-33): after a report about a grootman a person warns him, with a note he reads, and he may ask once for a second look, which an
-- admin who did not give the warning answers. OPERATIONAL store. A warning changes nothing about his role or his men. The note, his words and the
-- reason are encrypted, never in a log, and in his own data copy. Goes with his account. How long it is kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.grootman_warnings;
CREATE TABLE operational.grootman_warnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grootman_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  note_enc bytea NOT NULL,
  warned_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  warned_at timestamptz NOT NULL DEFAULT now(),
  words_enc bytea,
  asked_at timestamptz,
  outcome text CHECK (outcome IN ('stays', 'changes')),
  reason_enc bytea,
  answered_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (warned_by IS DISTINCT FROM grootman_id AND answered_by IS DISTINCT FROM grootman_id),
  CHECK (answered_by IS NULL OR warned_by IS NULL OR answered_by <> warned_by),
  CHECK ((words_enc IS NULL) = (asked_at IS NULL) AND (outcome IS NULL OR asked_at IS NOT NULL)),
  CHECK ((outcome IS NULL) = (reason_enc IS NULL) AND (outcome IS NULL) = (answered_at IS NULL))
);
CREATE INDEX grootman_warnings_man ON operational.grootman_warnings (grootman_id, warned_at DESC);
