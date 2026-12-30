-- F149 (full build, 25 Dec 2026): a man asks for a grootman, or for another one (A25, GM-42); an admin suggests a pair by hand
-- (GM-40); both must say yes (GM-10). OPERATIONAL store. No reason is asked or kept: not why he asks, not why anyone says no.
-- Goes with the account of either man. How long a closed ask is kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.grootman_matches; DROP TABLE operational.grootman_asks;
CREATE TABLE operational.grootman_asks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  language text CHECK (length(language) <= 40), -- the one he would like to talk in, from a fixed list; null: any
  closed_at timestamptz,
  closed_as text CHECK (closed_as IN ('paired', 'taken_back')),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((closed_at IS NULL) = (closed_as IS NULL))
);
CREATE UNIQUE INDEX grootman_asks_one_open ON operational.grootman_asks (member_id) WHERE closed_at IS NULL;

CREATE TABLE operational.grootman_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ask_id uuid NOT NULL REFERENCES operational.grootman_asks(id) ON DELETE CASCADE,
  grootman_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  suggested_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  member_yes_at timestamptz,
  grootman_yes_at timestamptz,
  closed_at timestamptz, -- paired, or somebody said no, or he took his ask back; who said no is not kept
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX grootman_matches_one_open ON operational.grootman_matches (ask_id) WHERE closed_at IS NULL;
CREATE INDEX grootman_matches_his ON operational.grootman_matches (grootman_id) WHERE closed_at IS NULL;
