-- F151 (full build, 25 Dec 2026): GM-35 a grootman steps back for good. OPERATIONAL store. No reason is asked or kept. It takes
-- effect after an undo window (hours in config/grootman.v0.json, a stand-in); then his pairings end and his men are told.
-- Goes with his account. How long the record is kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.grootman_step_backs;
CREATE TABLE operational.grootman_step_backs (
  grootman_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  takes_effect_at timestamptz NOT NULL,
  done_at timestamptz, -- his men were told and the pairings ended
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX grootman_step_backs_due ON operational.grootman_step_backs (takes_effect_at) WHERE done_at IS NULL;
