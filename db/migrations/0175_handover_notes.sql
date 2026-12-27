-- F357 (27 Dec 2026): PR-46, the handover note. A professional who can't make a session writes one note for the colleague he named. The man reads it
-- first and only he passes it on. CLINICAL store, sealed app-side to the row; no reference to the other stores is enforced here (store isolation).
-- Rollback: DROP TABLE clinical.handover_notes; DROP FUNCTION clinical.handover_note_rules();
CREATE TABLE clinical.handover_notes (
  id uuid PRIMARY KEY,
  man_ref uuid NOT NULL,
  from_ref uuid NOT NULL,
  to_ref uuid NOT NULL,
  booking_ref uuid NOT NULL UNIQUE,
  body_enc bytea NOT NULL,
  written_at timestamptz NOT NULL DEFAULT now(),
  passed_at timestamptz,
  passed_wording text CHECK (passed_wording ~ '^[0-9a-f]{64}$'),   -- the exact words he said yes to
  stopped_at timestamptz,
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (man_ref <> from_ref AND man_ref <> to_ref AND from_ref <> to_ref),
  CHECK ((passed_at IS NULL) = (passed_wording IS NULL)),
  CHECK (stopped_at IS NULL OR passed_at IS NOT NULL)
);
CREATE INDEX handover_notes_man_idx ON clinical.handover_notes (man_ref, written_at);
CREATE INDEX handover_notes_from_idx ON clinical.handover_notes (from_ref);
CREATE INDEX handover_notes_to_idx ON clinical.handover_notes (to_ref, passed_at) WHERE passed_at IS NOT NULL AND stopped_at IS NULL;
CREATE FUNCTION clinical.handover_note_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF (NEW.id, NEW.man_ref, NEW.from_ref, NEW.to_ref, NEW.booking_ref, NEW.body_enc, NEW.written_at) IS DISTINCT FROM (OLD.id, OLD.man_ref, OLD.from_ref, OLD.to_ref, OLD.booking_ref, OLD.body_enc, OLD.written_at) THEN
    RAISE EXCEPTION 'handover_notes: what he read is what is passed on, to the one he was told' USING ERRCODE = 'check_violation';
  END IF;
  IF (OLD.passed_at IS NOT NULL AND NEW.passed_at IS DISTINCT FROM OLD.passed_at) OR (OLD.stopped_at IS NOT NULL AND NEW.stopped_at IS DISTINCT FROM OLD.stopped_at) THEN
    RAISE EXCEPTION 'handover_notes: once passed on, and once stopped, that stands' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER handover_note_rules BEFORE UPDATE ON clinical.handover_notes FOR EACH ROW EXECUTE FUNCTION clinical.handover_note_rules();
