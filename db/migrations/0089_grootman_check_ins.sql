-- F153 (full build, 25 Dec 2026): GM-13 a grootman and his man plan a time to talk. OPERATIONAL store. A time and two yes/no
-- marks only, never a word or a reason. At most one plan for each pair; a new suggestion replaces it (new id, so an old page
-- can't say yes to it). Taken away the day after, when the pair ends, or with either account.
-- Rollback: DROP TABLE operational.grootman_check_ins;
CREATE TABLE operational.grootman_check_ins (
  mentorship_id uuid PRIMARY KEY REFERENCES operational.mentorship(id) ON DELETE CASCADE,
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  proposed_by uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  accepted_at timestamptz,
  remind_proposer boolean NOT NULL DEFAULT false,
  remind_other boolean NOT NULL DEFAULT false,
  reminded_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX grootman_check_ins_by ON operational.grootman_check_ins (proposed_by);
CREATE INDEX grootman_check_ins_at ON operational.grootman_check_ins (starts_at);
