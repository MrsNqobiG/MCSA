-- F223 (25 Dec 2026): MD-02, X-36 what a staff member may say yes to and loses nothing by refusing. OPERATIONAL store. One line per answer, never changed: the newest one counts, and each keeps the hash of the words he answered.
-- Rollback: DROP TABLE operational.staff_choices;
CREATE TABLE operational.staff_choices (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  what text NOT NULL CHECK (what ~ '^[a-z_]{1,40}$'),
  yes boolean NOT NULL,
  wording text NOT NULL,
  said_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX staff_choices_newest ON operational.staff_choices (account_id, what, id DESC);
