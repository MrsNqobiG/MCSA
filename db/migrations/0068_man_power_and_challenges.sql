-- F9 (full build, 22 Dec 2026): Man Power (PF-03, PF-05, BM-25) and Fireside challenges (MJ-25 to MJ-32). OPERATIONAL.
-- What he earned says only the day and which of the four kinds, never what he did or where. Its one use is his share of a
-- challenge score, and no score is ever stored: a finished challenge keeps only who won.
-- Rollback: DROP TABLE operational.challenge_parts, operational.challenge_hidden, operational.fireside_challenges,
--           operational.man_power_earned, operational.man_power;
CREATE TABLE operational.man_power ( -- no row: he never switched it on
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE, is_on boolean NOT NULL, changed_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.man_power_earned ( -- each kind once a day
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE, day date NOT NULL,
  kind text NOT NULL CHECK (kind IN ('action', 'showed_up', 'backed', 'learned')), points smallint NOT NULL CHECK (points BETWEEN 1 AND 10), earned_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'app', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, day, kind)
);
CREATE TABLE operational.fireside_challenges (
  id text PRIMARY KEY CHECK (id ~ '^ch-[0-9a-f]{10}$'),
  from_room text NOT NULL REFERENCES operational.rooms(id) ON DELETE CASCADE, to_room text NOT NULL REFERENCES operational.rooms(id) ON DELETE CASCADE, CHECK (from_room <> to_room),
  theme text NOT NULL, sent_at timestamptz NOT NULL, answer_by timestamptz NOT NULL,
  starts_at timestamptz, ends_at timestamptz, CHECK ((starts_at IS NULL) = (ends_at IS NULL)),
  outcome text CHECK (outcome IN ('from', 'to', 'draw', 'nobody')),
  sent_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL, accepted_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX fireside_challenges_from_idx ON operational.fireside_challenges (from_room, sent_at DESC);
CREATE INDEX fireside_challenges_to_idx ON operational.fireside_challenges (to_room, sent_at DESC);
CREATE INDEX fireside_challenges_running_idx ON operational.fireside_challenges (ends_at) WHERE outcome IS NULL;
CREATE TABLE operational.challenge_parts ( -- play counts in full, cheer counts half; never both for one side
  challenge_id text NOT NULL REFERENCES operational.fireside_challenges(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  part text NOT NULL CHECK (part IN ('play', 'cheer')), side text NOT NULL CHECK (side IN ('from', 'to')),
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (challenge_id, account_id, part), UNIQUE (challenge_id, account_id, side)
);
CREATE INDEX challenge_parts_account_idx ON operational.challenge_parts (account_id);
CREATE TABLE operational.challenge_hidden ( -- "No thanks": he doesn't want this invite; told to nobody
  challenge_id text NOT NULL REFERENCES operational.fireside_challenges(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (challenge_id, account_id)
);
