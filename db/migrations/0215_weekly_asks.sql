-- F435 (BM-09, GM-11, Δ135): a man asks his grootman to check in with him every week on a Plan. OPERATIONAL store. His Plan stays on his phone: kept here
-- are only the day it started, how many days he ticked, and the random number that ties the two. Never its name, a step or a word of his.
-- One for each Plan, held by the pairing: when that ends, the grootman sees nothing any more. Goes with either account. How long it is kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.weekly_asks;
CREATE TABLE operational.weekly_asks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  mentorship_id uuid NOT NULL REFERENCES operational.mentorship(id) ON DELETE CASCADE,
  plan_ref uuid NOT NULL,
  started_on date NOT NULL,
  days_ticked int NOT NULL CHECK (days_ticked BETWEEN 0 AND 20000),
  ticked_at timestamptz NOT NULL DEFAULT now(),
  wording_version text NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (owner_id, plan_ref)
);
CREATE INDEX weekly_asks_pair ON operational.weekly_asks (mentorship_id);
