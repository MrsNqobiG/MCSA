-- F395 (28 Dec 2026): ST-26 the short research question. OPERATIONAL and ANALYTICS stores.
-- studies.questions: at most 3, written with the study, locked when it opens. Fixed answers only: nobody reads these as they come in, so nobody may write in them.
-- study_asks (operational): a question that was put to him that day is not put to him again. It does not say whether he answered or skipped.
-- study_answers (analytics): his answer under his random number for that study. No account, no handle and no time: only which of the 7 days. No credential reads both this and the link in operational.study_people.
-- He can delete his own answers by leaving, so this store may delete here, and only here.
-- Rollback: DROP TABLE analytics.study_answers, operational.study_asks; ALTER TABLE operational.studies DROP COLUMN questions;
ALTER TABLE operational.studies ADD COLUMN questions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(questions) = 'array' AND jsonb_array_length(questions) <= 3), ADD CONSTRAINT studies_questions_tier CHECK (tier = 'B' OR questions = '[]'::jsonb);
CREATE TABLE operational.study_asks (
  study_id uuid NOT NULL REFERENCES operational.studies(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  question smallint NOT NULL CHECK (question BETWEEN 0 AND 2),
  on_day date NOT NULL,
  source text NOT NULL DEFAULT 'member',
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (study_id, account_id, question, on_day)
);
CREATE INDEX study_asks_account ON operational.study_asks (account_id, on_day);
CREATE TABLE analytics.study_answers (
  research_id uuid NOT NULL,
  study_id uuid NOT NULL,
  question smallint NOT NULL CHECK (question BETWEEN 0 AND 2),
  day smallint NOT NULL CHECK (day BETWEEN 1 AND 7),
  choice smallint NOT NULL CHECK (choice BETWEEN 0 AND 5),
  source text NOT NULL DEFAULT 'app',
  derived_from text NOT NULL DEFAULT 'ST-26, under a random number when captured; no time is kept',
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (research_id, question, day)
);
CREATE INDEX study_answers_study ON analytics.study_answers (study_id);
GRANT DELETE ON analytics.study_answers TO mcsa_an_role;
