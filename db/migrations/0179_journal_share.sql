-- F361 (27 Dec 2026): PR-48, PR-49, BM-33, BM-34. A professional asks a man in his care for journal entries; the man picks what to send, or says no.
-- CLINICAL store. journal_asks: who asked whom, his one line why (sealed), and the answer. journal_copies: what the man sent for that ask (sealed), for
-- that one professional only. No reason for a no is stored. No reference to the other stores is enforced here (store isolation).
-- Rollback: DROP TABLE clinical.journal_copies; DROP TABLE clinical.journal_asks; DROP FUNCTION clinical.journal_share_rules();
CREATE TABLE clinical.journal_asks (
  id uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  why_enc bytea NOT NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  answer text CHECK (answer IN ('sent', 'no')),
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (man_ref <> pro_ref),
  CHECK ((answered_at IS NULL) = (answer IS NULL))
);
CREATE UNIQUE INDEX journal_asks_one_open ON clinical.journal_asks (man_ref, pro_ref) WHERE answered_at IS NULL;
CREATE INDEX journal_asks_pro_idx ON clinical.journal_asks (pro_ref, asked_at);
CREATE TABLE clinical.journal_copies (
  id uuid PRIMARY KEY,
  ask_id uuid NOT NULL UNIQUE REFERENCES clinical.journal_asks(id) ON DELETE CASCADE,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  body_enc bytea NOT NULL,
  entries int NOT NULL CHECK (entries > 0),
  sent_at timestamptz NOT NULL DEFAULT now(),
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text NOT NULL DEFAULT 'journal on his phone',
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX journal_copies_man_idx ON clinical.journal_copies (man_ref, sent_at);
CREATE INDEX journal_copies_pro_idx ON clinical.journal_copies (pro_ref, sent_at);
CREATE FUNCTION clinical.journal_share_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'journal_copies' THEN RAISE EXCEPTION 'journal_copies: what he sent never changes' USING ERRCODE = 'check_violation'; END IF;
  IF OLD.answered_at IS NOT NULL OR (NEW.id, NEW.man_ref, NEW.pro_ref, NEW.why_enc, NEW.asked_at) IS DISTINCT FROM (OLD.id, OLD.man_ref, OLD.pro_ref, OLD.why_enc, OLD.asked_at) THEN
    RAISE EXCEPTION 'journal_asks: an ask is answered once, and never changes otherwise' USING ERRCODE = 'check_violation'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER journal_ask_rules BEFORE UPDATE ON clinical.journal_asks FOR EACH ROW EXECUTE FUNCTION clinical.journal_share_rules();
CREATE TRIGGER journal_copy_rules BEFORE UPDATE ON clinical.journal_copies FOR EACH ROW EXECUTE FUNCTION clinical.journal_share_rules();
