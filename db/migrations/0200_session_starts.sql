-- F363 (28 Dec 2026): PR-25, before the session. CLINICAL store. That a professional went through the checklist before a session with a man, and when.
-- Only which lines were ticked: never his name, where he is, or what they agreed. One per session; it never changes. (0180 to 0199 are other sessions' numbers.)
-- Rollback: DROP TABLE clinical.session_starts; DROP FUNCTION clinical.session_start_stays();
CREATE TABLE clinical.session_starts (
  booking_ref uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  pro_ref uuid NOT NULL,
  first_time boolean NOT NULL,
  ticked text[] NOT NULL CHECK (cardinality(ticked) > 0),
  wording text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (man_ref <> pro_ref)
);
CREATE INDEX session_starts_pair_idx ON clinical.session_starts (pro_ref, man_ref);
CREATE INDEX session_starts_man_idx ON clinical.session_starts (man_ref);
CREATE FUNCTION clinical.session_start_stays() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'session_starts: a start never changes' USING ERRCODE = 'check_violation'; END $$;
CREATE TRIGGER session_start_rules BEFORE UPDATE ON clinical.session_starts FOR EACH ROW EXECUTE FUNCTION clinical.session_start_stays();
