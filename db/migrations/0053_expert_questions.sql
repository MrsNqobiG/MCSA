-- "Ask an expert" (operator, 19, 20 and 31 Oct): one question to one professional he picked; that professional answers it.
-- CLINICAL store: what he asks, and which kind of professional he asks, can say something about his health.
-- question_enc / answer_enc are sealed APP-SIDE (seal(), purposes 'expert.question.content' and 'expert.answer.content',
-- rowRef = the row's id). asked_by / expert_ref are pseudonymous uuids with NO foreign key to operational, as care_messages.
-- The database itself holds these rules, so no page and no race can break them:
--   at most 3 open questions per man, each to a different kind of professional (operator, 31 Oct);
--   one answer to a question, never changed afterwards, and none to a question he took back;
--   who asked, who was asked and the words asked never change; taking a question back removes its words.
-- Deletion (s24): removed by asked_by in rights.ts. Retention is OPEN (config/retention.v0.json perTypeRetention.expertQuestions).
-- Rollback: DROP TABLE clinical.expert_questions; DROP FUNCTION clinical.expert_question_rules();
CREATE TABLE clinical.expert_questions (
  id uuid PRIMARY KEY,                  -- made app-side, so the words can be sealed to it before the insert
  asked_by uuid NOT NULL,
  expert_ref uuid NOT NULL,
  pro_type text NOT NULL CHECK (pro_type IN ('gp', 'psychologist', 'psychiatrist', 'social_worker')),
  question_enc bytea,
  answer_enc bytea,
  asked_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  withdrawn_at timestamptz,
  client_ref uuid,                      -- the phone's one-time ref bound to the words: the same send twice is one question
  -- provenance (CLAUDE.md §2)
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (asked_by <> expert_ref),
  CHECK ((withdrawn_at IS NULL) = (question_enc IS NOT NULL)),
  CHECK ((answered_at IS NULL) = (answer_enc IS NULL)),
  CHECK (withdrawn_at IS NULL OR answered_at IS NULL)
);
CREATE UNIQUE INDEX expert_questions_one_open_per_type ON clinical.expert_questions (asked_by, pro_type) WHERE answered_at IS NULL AND withdrawn_at IS NULL;
CREATE UNIQUE INDEX expert_questions_client_ref_idx ON clinical.expert_questions (asked_by, client_ref) WHERE client_ref IS NOT NULL;
CREATE INDEX expert_questions_his_idx ON clinical.expert_questions (asked_by, asked_at DESC);
CREATE INDEX expert_questions_inbox_idx ON clinical.expert_questions (expert_ref, asked_at);

CREATE FUNCTION clinical.expert_question_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.answered_at IS NOT NULL OR NEW.withdrawn_at IS NOT NULL THEN
      RAISE EXCEPTION 'expert_questions: a question starts open' USING ERRCODE = 'check_violation';
    END IF;
    -- one at a time per man, so two questions sent together cannot both see "2 open"
    PERFORM pg_advisory_xact_lock(hashtext('expert_questions:' || NEW.asked_by::text));
    IF (SELECT count(*) FROM clinical.expert_questions
         WHERE asked_by = NEW.asked_by AND answered_at IS NULL AND withdrawn_at IS NULL
           AND (NEW.client_ref IS NULL OR client_ref IS DISTINCT FROM NEW.client_ref)) >= 3 THEN
      RAISE EXCEPTION 'expert_questions: 3 questions are already open' USING ERRCODE = 'check_violation', CONSTRAINT = 'expert_questions_three_open';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.answered_at IS NOT NULL OR OLD.withdrawn_at IS NOT NULL THEN
    RAISE EXCEPTION 'expert_questions: an answered or withdrawn question never changes' USING ERRCODE = 'check_violation';
  END IF;
  IF (NEW.id, NEW.asked_by, NEW.expert_ref, NEW.pro_type, NEW.asked_at, NEW.client_ref) IS DISTINCT FROM
     (OLD.id, OLD.asked_by, OLD.expert_ref, OLD.pro_type, OLD.asked_at, OLD.client_ref)
     OR (NEW.withdrawn_at IS NULL AND NEW.question_enc IS DISTINCT FROM OLD.question_enc) THEN
    RAISE EXCEPTION 'expert_questions: who asked, who was asked and the words never change' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER expert_question_rules BEFORE INSERT OR UPDATE ON clinical.expert_questions
  FOR EACH ROW EXECUTE FUNCTION clinical.expert_question_rules();
