-- F8 (full build, 22 Dec 2026): the weekly huddle (N90), monthly awards (MJ-34, MJ-35) and the merge offer (MJ-20). OPERATIONAL.
-- What a man says in a huddle is an ordinary crew message; here is only who opens, who was there, and the awards.
-- Rollback: drop the six tables below; ALTER TABLE operational.crew_members DROP COLUMN awards_since, DROP COLUMN stay_until;
-- ALTER TABLE operational.crews DROP COLUMN huddle_weekday, DROP COLUMN huddle_minute.
ALTER TABLE operational.crew_members ADD COLUMN awards_since timestamptz, -- null: awards are off for him
  ADD COLUMN stay_until date;
-- the day (0 = Sunday) and the minute of that day, South African time, kept on the crew so a new list of times never moves it
ALTER TABLE operational.crews ADD COLUMN huddle_weekday smallint CHECK (huddle_weekday BETWEEN 0 AND 6), ADD COLUMN huddle_minute smallint CHECK (huddle_minute BETWEEN 0 AND 1439);
UPDATE operational.crews SET huddle_weekday = CASE WHEN huddle_time LIKE 'Saturday%' THEN 6 WHEN huddle_time LIKE 'Sunday%' THEN 0 ELSE 3 END,
  huddle_minute = CASE WHEN huddle_time LIKE 'Saturday%' THEN 480 WHEN huddle_time LIKE 'Sunday%' THEN 960 ELSE 1140 END;
ALTER TABLE operational.crews ALTER COLUMN huddle_weekday SET NOT NULL, ALTER COLUMN huddle_minute SET NOT NULL;

CREATE TABLE operational.crew_huddles ( -- whose turn it is, kept once worked out so it does not change under the men; closed_at only when a man closed it early
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE, day date NOT NULL,
  opener_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  closed_at timestamptz, closed_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, day)
);
CREATE TABLE operational.crew_huddle_passes ( -- "I can't open this one"
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE, day date NOT NULL,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, day, account_id)
);
CREATE TABLE operational.crew_huddle_presence ( -- his own; never shown to the crew
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE, day date NOT NULL,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  first_at timestamptz NOT NULL, last_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, day, account_id)
);
CREATE TABLE operational.crew_award_names ( -- a person's yes or no to each name (operator, 29 Oct)
  name text PRIMARY KEY CHECK (char_length(name) <= 120), ok boolean NOT NULL,
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'staff', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.crew_award_picks ( -- private: nobody is ever shown who suggested what
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE, month date NOT NULL,
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE, to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  name text NOT NULL, CHECK (from_id <> to_id),
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, month, from_id, to_id)
);
CREATE TABLE operational.crew_awards ( -- one each a month, never a count or a place
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE, month date NOT NULL,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE, name text NOT NULL,
  source text NOT NULL DEFAULT 'system', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text DEFAULT 'crew_award_picks', pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, month, account_id)
);
