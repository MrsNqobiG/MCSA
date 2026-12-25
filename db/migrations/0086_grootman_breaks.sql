-- F148 (full build, 25 Dec 2026): GM-34 "Take a break". OPERATIONAL store. When a grootman rests, and until when. No reason is
-- asked or kept. Goes with his account. How long an ended break is kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.grootman_breaks;
CREATE TABLE operational.grootman_breaks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grootman_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  back_on date, -- the day he is back, South African time; null: until he says so
  ended_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX grootman_breaks_one_open ON operational.grootman_breaks (grootman_id) WHERE ended_at IS NULL;
