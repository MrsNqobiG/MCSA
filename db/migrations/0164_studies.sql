-- F270 (26 Dec 2026): RS-02 the study register, ST-10 to ST-13 a man's own say. OPERATIONAL store. A study's words are for every man to read.
-- study_people: his yes or no to one study (Tier B) or one session of it (Tier C). research_id is random and is the only link from him to a study: it is gone when he leaves, and no page or function returns it.
-- No answers of men are kept here or anywhere: nothing is collected for a study yet.
-- Rollback: DROP TABLE operational.study_people, operational.study_sessions, operational.studies;
CREATE TABLE operational.studies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tier text NOT NULL CHECK (tier IN ('B', 'C')),
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 80),
  about text NOT NULL DEFAULT '' CHECK (length(about) <= 1200),
  collects text NOT NULL DEFAULT '' CHECK (length(collects) <= 600),
  ethics_by text NOT NULL DEFAULT '' CHECK (length(ethics_by) <= 120),
  ethics_ref text NOT NULL DEFAULT '' CHECK (length(ethics_ref) <= 80),
  checked_how text NOT NULL DEFAULT '' CHECK (length(checked_how) <= 300),
  version int NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'open', 'closed')),
  made_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  opened_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  opened_at timestamptz,
  closed_at timestamptz,
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (opened_by IS NULL OR opened_by IS DISTINCT FROM made_by),
  CHECK (status = 'draft' OR (about <> '' AND collects <> '' AND ethics_by <> '' AND ethics_ref <> '' AND checked_how <> '' AND opened_at IS NOT NULL))
);
CREATE TABLE operational.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  study_id uuid NOT NULL REFERENCES operational.studies(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  format text NOT NULL CHECK (length(format) BETWEEN 1 AND 120),
  recorded text NOT NULL CHECK (length(recorded) BETWEEN 1 AND 200),
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (id, study_id)
);
CREATE TABLE operational.study_people (
  study_id uuid NOT NULL REFERENCES operational.studies(id) ON DELETE CASCADE,
  session_id uuid,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  said text NOT NULL CHECK (said IN ('yes', 'no')),
  research_id uuid UNIQUE,
  version int NOT NULL,
  said_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'member',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE NULLS NOT DISTINCT (study_id, session_id, account_id),
  FOREIGN KEY (session_id, study_id) REFERENCES operational.study_sessions(id, study_id) ON DELETE CASCADE,
  CHECK ((said = 'yes') = (research_id IS NOT NULL))
);
CREATE INDEX study_people_account ON operational.study_people (account_id);
