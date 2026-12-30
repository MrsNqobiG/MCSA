-- MD-18 (L1151, 30 Dec 2026): a short note one moderator leaves for the next. OPERATIONAL store. No man's name belongs in it: the app refuses handles and contacts.
-- It is deleted as soon as another moderator says they have read it, or the writer takes it back.
-- Rollback: DROP TABLE operational.shift_notes;
CREATE TABLE operational.shift_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  written_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX shift_notes_created_idx ON operational.shift_notes (created_at);
