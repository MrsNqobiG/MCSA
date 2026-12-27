-- "I'm worried about him" (operator, 19 Oct, 25 Oct and 23 Dec): one man tells the on-call professionals he is worried about another.
-- CLINICAL store: that someone is worried about a man can say something about his health.
-- worries = one open case per man it is about, claimed by one on-call professional at a time; worry_reports = each time a man sent one.
-- note_enc / close_reason_enc are sealed APP-SIDE (seal(), 'worry.note.content' to the report's id, 'worry.close.content' to the case's id).
-- about_ref, raised_by and claimed_by are pseudonymous uuids with NO foreign key to operational, as expert_questions.
-- raised_by is needed for the daily limit, his own download and his deletion. No page or function shows it to anyone else.
-- Deletion (s24): the case goes with the man it is about, a report with the man who sent it (rights.ts). Retention is OPEN.
-- Rollback: DROP TABLE clinical.worry_reports; DROP TABLE clinical.worries;
CREATE TABLE clinical.worries (
  id uuid PRIMARY KEY,
  about_ref uuid NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  claimed_by uuid,
  claimed_at timestamptz,
  claimed_until timestamptz,            -- after this, others can take it (config/worried.v0.json claimHours)
  read_at timestamptz,                  -- when the one holding it last read it: a case with later reports can't be closed
  closed_at timestamptz,
  close_reason_enc bytea,
  -- provenance (CLAUDE.md §2)
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (claimed_by IS DISTINCT FROM about_ref),
  CHECK ((claimed_by IS NULL) = (claimed_at IS NULL) AND (claimed_by IS NULL) = (claimed_until IS NULL)),
  CHECK (claimed_by IS NOT NULL OR read_at IS NULL),
  CHECK ((closed_at IS NULL) = (close_reason_enc IS NULL)),
  CHECK (closed_at IS NULL OR claimed_by IS NOT NULL)
);
CREATE UNIQUE INDEX worries_one_open_per_man ON clinical.worries (about_ref) WHERE closed_at IS NULL;
CREATE INDEX worries_about_idx ON clinical.worries (about_ref);
CREATE INDEX worries_open_idx ON clinical.worries (opened_at, id) WHERE closed_at IS NULL;

CREATE TABLE clinical.worry_reports (
  id uuid PRIMARY KEY,                  -- made app-side, so the note can be sealed to it before the insert
  worry_id uuid NOT NULL REFERENCES clinical.worries (id) ON DELETE CASCADE,
  raised_by uuid NOT NULL,
  sent_as text NOT NULL CHECK (sent_as IN ('brother', 'grootman', 'crew')),
  note_enc bytea,
  at timestamptz NOT NULL DEFAULT clock_timestamp(),
  client_ref uuid,                      -- the phone's one-time ref bound to the words: the same send twice is one report
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX worry_reports_client_ref_idx ON clinical.worry_reports (raised_by, client_ref) WHERE client_ref IS NOT NULL;
CREATE INDEX worry_reports_his_idx ON clinical.worry_reports (raised_by, at);
CREATE INDEX worry_reports_case_idx ON clinical.worry_reports (worry_id, at);
