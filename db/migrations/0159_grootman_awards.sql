-- F252 (26 Dec 2026): GM-28 the "most likely to" awards, one for every grootman (operator, 29 Oct). OPERATIONAL store.
-- Rollback: DROP TABLE operational.grootman_awards, operational.grootman_award_picks;
CREATE TABLE operational.grootman_award_picks ( -- private: nobody is ever shown who suggested what
  month date NOT NULL,
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) <= 120),
  source text NOT NULL DEFAULT 'app', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (from_id <> to_id), PRIMARY KEY (month, from_id, to_id)
);
CREATE INDEX grootman_award_picks_to ON operational.grootman_award_picks (month, to_id);
CREATE TABLE operational.grootman_awards ( -- one each a month, never a count or a place
  month date NOT NULL,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(name) <= 120),
  source text NOT NULL DEFAULT 'app', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (month, account_id)
);
