-- F11 (N100). OPERATIONAL store. A new man's welcome card shows to the majita only after his own tap, and he may take it back.
-- A welcome is kept so that each man says it once; nobody is shown how many there were.
-- Rollback: DROP TABLE operational.welcome_says; DROP TABLE operational.welcome_cards;
CREATE TABLE operational.welcome_cards (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  show_rooms boolean NOT NULL DEFAULT false,
  shared_at timestamptz NOT NULL DEFAULT now(), -- the first time; taking it back and sharing again never restarts his two weeks
  taken_back_at timestamptz,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX welcome_cards_shared_idx ON operational.welcome_cards (shared_at DESC);
CREATE TABLE operational.welcome_says (
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  said_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (to_id, from_id), CHECK (to_id <> from_id)
);
CREATE INDEX welcome_says_from_idx ON operational.welcome_says (from_id);
