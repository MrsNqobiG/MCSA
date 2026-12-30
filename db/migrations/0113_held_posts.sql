-- F196 (25 Dec 2026): MD-04 (auto-rules), MD-07, MJ-09 a room's fixed rule makes a post wait for a person. OPERATIONAL store, enforcement only:
-- it never reads or writes anything clinical, and the distress check runs on a held post like on any other. Off in every room to start.
-- No threshold for new accounts or near-copies is stored: the moderation lead has not set one.
-- Rollback: UPDATE operational.posts SET hidden = false WHERE id IN (SELECT post_id FROM operational.post_holds WHERE state = 'waiting');
--   DROP TABLE operational.post_holds; DROP TABLE operational.room_auto_rules;
CREATE TABLE operational.room_auto_rules (
  room_id text PRIMARY KEY REFERENCES operational.rooms(id) ON DELETE CASCADE,
  links boolean NOT NULL DEFAULT false,
  words text[] NOT NULL DEFAULT '{}' CHECK (cardinality(words) <= 50),
  updated_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.post_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('link', 'scam_word')),
  held_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL DEFAULT 'waiting' CHECK (state IN ('waiting', 'approved', 'removed')),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((state = 'waiting') = (decided_at IS NULL))
);
CREATE UNIQUE INDEX post_holds_one_waiting ON operational.post_holds (post_id) WHERE state = 'waiting';
CREATE INDEX post_holds_queue ON operational.post_holds (held_at) WHERE state = 'waiting';
