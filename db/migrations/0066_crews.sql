-- F7 (full build, 22 Dec 2026): crews (N86-N89, MJ-18, MJ-19, MJ-21, MJ-33). OPERATIONAL store, no new store.
-- A crew's chat is a room of its own tier: sensitive, so every members-only rule already applies, and never listed beside
-- the Firesides. A crew exists only after a moderator agrees to hold it. No figure about a crew is kept anywhere.
-- Rollback: DELETE FROM operational.posts WHERE room_id LIKE 'k-%'; DELETE FROM operational.rooms WHERE tier = 'crew'; drop the six
-- tables below, last created first; put back rooms_tier_known without 'crew'.
ALTER TABLE operational.rooms DROP CONSTRAINT rooms_tier_known;
ALTER TABLE operational.rooms ADD CONSTRAINT rooms_tier_known CHECK (tier IN ('open', 'sensitive', 'private', 'crew'));

CREATE TABLE operational.crews (
  id text PRIMARY KEY CHECK (id ~ '^k-[0-9a-f]{10}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 40),
  theme text NOT NULL, language text NOT NULL, huddle_time text NOT NULL, province text,
  extra_line text CHECK (char_length(extra_line) <= 200),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z2-9]{8}$'),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'open', 'declined', 'closed')),
  requested_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  held_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  reason text CHECK (char_length(reason) <= 300),
  decided_at timestamptz,
  agreed_at timestamptz NOT NULL DEFAULT now(), charter_version text NOT NULL, -- his yes to the charter, given when he asked
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX crews_open ON operational.crews (theme, language, huddle_time) WHERE status = 'open';
CREATE TABLE operational.crew_members (
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  agreed_at timestamptz NOT NULL DEFAULT now(), charter_version text NOT NULL,
  hide_row boolean NOT NULL DEFAULT false, mute_nudges boolean NOT NULL DEFAULT false, suggestion_done boolean NOT NULL DEFAULT false,
  wants_move_at timestamptz,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, account_id)
);
CREATE INDEX crew_members_man ON operational.crew_members (account_id);
CREATE TABLE operational.crew_waits (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  theme text NOT NULL, language text NOT NULL, huddle_time text NOT NULL, province text, told_at timestamptz,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.crew_goals (
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE,
  week date NOT NULL, goal text NOT NULL,
  set_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, week)
);
CREATE TABLE operational.crew_goal_ticks (
  crew_id text NOT NULL, week date NOT NULL,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, week, account_id),
  FOREIGN KEY (crew_id, week) REFERENCES operational.crew_goals(crew_id, week) ON DELETE CASCADE
);
CREATE TABLE operational.crew_nudges (
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE,
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  week date NOT NULL,
  source text NOT NULL DEFAULT 'member', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (crew_id, from_id, to_id, week)
);
