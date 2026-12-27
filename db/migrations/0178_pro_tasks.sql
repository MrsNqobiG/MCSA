-- F360 (27 Dec 2026): PR-50, a professional sets a man in his care a task; the man takes it or not. CLINICAL store, because who set it says he sees a
-- professional. One short line, sealed app-side to the row. What the man told him (told_at) is kept apart from what he ticked for himself (done_at).
-- No reason is ever stored. No reference to the other stores is enforced here (store isolation). Rollback: DROP TABLE clinical.pro_tasks;
CREATE TABLE clinical.pro_tasks (
  id uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  kind text NOT NULL,
  line_enc bytea NOT NULL,
  on_day date,
  accepted_at timestamptz,
  declined_at timestamptz,
  done_at timestamptz,
  told_at timestamptz,
  confirmed_at timestamptz,
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (man_ref <> pro_ref),
  CHECK (declined_at IS NULL OR accepted_at IS NULL),
  CHECK (done_at IS NULL OR accepted_at IS NOT NULL),
  CHECK (told_at IS NULL OR done_at IS NOT NULL),
  CHECK (confirmed_at IS NULL OR told_at IS NOT NULL)
);
CREATE INDEX pro_tasks_man_idx ON clinical.pro_tasks (man_ref, captured_at);
CREATE INDEX pro_tasks_pro_idx ON clinical.pro_tasks (pro_ref, man_ref);
