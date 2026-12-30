-- F352 (27 Dec 2026): PR-26, PR-28, PR-29, PR-30. What a professional writes after a session, and what the man asks about it. CLINICAL store, sealed
-- app-side to the row. A signed note never changes: a correction is a new row that follows it. No reference to the other stores is enforced here (store isolation).
-- Rollback: DROP TABLE clinical.note_asks; DROP TABLE clinical.session_notes; DROP FUNCTION clinical.session_note_rules();
CREATE TABLE clinical.session_notes (
  id uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  booking_ref uuid NOT NULL,
  follows uuid REFERENCES clinical.session_notes(id) ON DELETE CASCADE,
  body_enc bytea NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  saved_at timestamptz NOT NULL DEFAULT now(),
  signed_at timestamptz,
  released_at timestamptz,
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (man_ref <> pro_ref),
  CHECK (released_at IS NULL OR signed_at IS NOT NULL),
  CHECK (follows IS NULL OR signed_at IS NOT NULL)
);
CREATE UNIQUE INDEX session_notes_one_per_session ON clinical.session_notes (booking_ref) WHERE follows IS NULL;
CREATE INDEX session_notes_man_idx ON clinical.session_notes (man_ref, pro_ref);
CREATE INDEX session_notes_pro_idx ON clinical.session_notes (pro_ref, started_at);
CREATE INDEX session_notes_follows_idx ON clinical.session_notes (follows);
CREATE TABLE clinical.note_asks (
  id uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('copy', 'fix')),
  note_ref uuid REFERENCES clinical.session_notes(id) ON DELETE CASCADE,
  words_enc bytea,
  asked_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz,
  outcome text CHECK (outcome IN ('released', 'amended', 'kept')),
  answer_enc bytea,
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((kind = 'fix') = (note_ref IS NOT NULL)),
  CHECK ((kind = 'fix') = (words_enc IS NOT NULL)),
  CHECK ((closed_at IS NULL) = (outcome IS NULL)),
  CHECK (outcome IS NULL OR (kind = 'copy') = (outcome = 'released'))
);
CREATE UNIQUE INDEX note_asks_one_copy ON clinical.note_asks (man_ref, pro_ref) WHERE kind = 'copy' AND closed_at IS NULL;
CREATE UNIQUE INDEX note_asks_one_fix ON clinical.note_asks (note_ref) WHERE kind = 'fix' AND closed_at IS NULL;
CREATE INDEX note_asks_pro_idx ON clinical.note_asks (pro_ref, asked_at) WHERE closed_at IS NULL;

CREATE FUNCTION clinical.session_note_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.id, NEW.man_ref, NEW.pro_ref, NEW.booking_ref, NEW.follows, NEW.started_at) IS DISTINCT FROM (OLD.id, OLD.man_ref, OLD.pro_ref, OLD.booking_ref, OLD.follows, OLD.started_at) THEN
    RAISE EXCEPTION 'session_notes: who, whose and which session never change' USING ERRCODE = 'check_violation';
  END IF;
  IF OLD.signed_at IS NOT NULL AND ((NEW.body_enc, NEW.signed_at, NEW.saved_at) IS DISTINCT FROM (OLD.body_enc, OLD.signed_at, OLD.saved_at) OR (OLD.released_at IS NOT NULL AND NEW.released_at IS DISTINCT FROM OLD.released_at)) THEN
    RAISE EXCEPTION 'session_notes: a signed note never changes, and one given to the man is not taken back' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER session_note_rules BEFORE UPDATE ON clinical.session_notes FOR EACH ROW EXECUTE FUNCTION clinical.session_note_rules();
