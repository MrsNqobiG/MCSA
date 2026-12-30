-- F400 (RS-02): the ethics committee's letter, kept with the study, and who opened it. "No study touches real data until approval is uploaded and checked."
-- The letter is about a study, not about a man. At most 900 000 bytes, so that it fits under the live server's limit for one request.
-- studies.answers: which of the research questions R1 to R7 it answers. R8 (staff) and R9 (needs a clinician who governs it) are not offered.
-- Rollback: DROP TRIGGER studies_letter_first ON operational.studies; DROP FUNCTION operational.study_letter_first(); DROP TABLE operational.study_letter_reads, operational.study_letters; ALTER TABLE operational.studies DROP COLUMN answers;
ALTER TABLE operational.studies ADD COLUMN answers text[] NOT NULL DEFAULT '{}' CHECK (answers <@ ARRAY['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']);
CREATE TABLE operational.study_letters (
  study_id uuid PRIMARY KEY REFERENCES operational.studies(id) ON DELETE CASCADE,
  mime text NOT NULL CHECK (mime IN ('application/pdf', 'image/jpeg', 'image/png')),
  file bytea NOT NULL CHECK (length(file) BETWEEN 1 AND 900000),
  sha256 text NOT NULL CHECK (sha256 = encode(sha256(file), 'hex')),
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.study_letter_reads (
  study_id uuid NOT NULL REFERENCES operational.studies(id) ON DELETE CASCADE,
  sha256 text NOT NULL,
  read_by uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'admin',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (study_id, sha256, read_by)
);
-- a draft opens only for somebody who opened the letter that is there now
CREATE FUNCTION operational.study_letter_first() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM operational.study_letters l JOIN operational.study_letter_reads r ON r.study_id = l.study_id AND r.sha256 = l.sha256 WHERE l.study_id = NEW.id AND r.read_by = NEW.opened_by) THEN
    RAISE EXCEPTION 'study_letter_first' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER studies_letter_first BEFORE UPDATE OF status ON operational.studies FOR EACH ROW WHEN (OLD.status = 'draft' AND NEW.status = 'open') EXECUTE FUNCTION operational.study_letter_first();
