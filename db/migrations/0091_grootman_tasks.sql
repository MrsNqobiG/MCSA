-- F157 (full build, 25 Dec 2026): GM-47 a grootman sets his man a task; BM-31 the man takes it or not. OPERATIONAL store.
-- A type from a fixed non-clinical list and one short line, sealed to its own row. What the man told his grootman (`told_at`) is
-- kept apart from what he ticked for himself (`done_at`). No reason is ever stored. Goes with the pair and with either account.
-- Rollback: DROP TABLE operational.grootman_tasks;
CREATE TABLE operational.grootman_tasks (
  id uuid PRIMARY KEY,
  mentorship_id uuid NOT NULL REFERENCES operational.mentorship(id) ON DELETE CASCADE,
  kind text NOT NULL,
  line_enc bytea NOT NULL,
  on_day date,
  accepted_at timestamptz,
  declined_at timestamptz,
  done_at timestamptz,
  told_at timestamptz,
  confirmed_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (declined_at IS NULL OR accepted_at IS NULL),
  CHECK (done_at IS NULL OR accepted_at IS NOT NULL),
  CHECK (told_at IS NULL OR done_at IS NOT NULL),
  CHECK (confirmed_at IS NULL OR told_at IS NOT NULL)
);
CREATE INDEX grootman_tasks_pair ON operational.grootman_tasks (mentorship_id);
