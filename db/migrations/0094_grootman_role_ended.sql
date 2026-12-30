-- F162 (25 Dec 2026): GM-44 after a report, a person ends a grootman's role. OPERATIONAL store. The same row as a step back (he walks with
-- nobody and is suggested to nobody), with who ended it, when, and why: the note is encrypted, is never in a log, and is in the man's own data copy.
-- He can't undo it himself; an admin can. How long the note is kept is OPEN (lawyer).
-- Rollback: ALTER TABLE operational.grootman_step_backs DROP COLUMN ended_at, DROP COLUMN ended_by, DROP COLUMN ended_note_enc;
ALTER TABLE operational.grootman_step_backs
  ADD COLUMN ended_at timestamptz,
  ADD COLUMN ended_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ADD COLUMN ended_note_enc bytea,
  ADD CONSTRAINT grootman_step_backs_ended CHECK ((ended_at IS NULL) = (ended_note_enc IS NULL) AND (ended_at IS NULL OR done_at IS NOT NULL));
