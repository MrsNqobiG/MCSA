-- L613 (session C, step 3: Firesides). Screens List v1 N7, MJ-04, N11; operator decisions Δ077 (staff assign a room
-- moderator), Δ138 (life-and-interest names, moderators approve them). Operational store; no health content.
--  * fireside_requests: "Start a Fireside" is a request; staff decide with a note; an approval opens a room held by the
--    moderator they assign (rooms.held_by, migration 0031).
--  * rooms.community: a room opened from an approved request (the design's rooms and the config Firesides are not).
--  * room_rules: the room moderator's own rules (house rules until he writes them).
--  * room_pins: a post of the room or a titled resource (an http/https link at most); moderators and verified experts.
--  * fireside_rituals: the weekly Fireside (N11): a weekday, a time (South African time) and three opening questions.
-- Rollback: DROP TABLE fireside_rituals, room_pins, room_rules, fireside_requests; ALTER TABLE rooms DROP COLUMN community.
ALTER TABLE operational.rooms ADD COLUMN community boolean NOT NULL DEFAULT false;

CREATE TABLE operational.fireside_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 40),
  purpose text NOT NULL CHECK (char_length(purpose) BETWEEN 1 AND 300),
  language text NOT NULL CHECK (char_length(language) BETWEEN 1 AND 20),
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'declined')),
  reason text CHECK (reason IS NULL OR char_length(reason) <= 300),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  room_id text REFERENCES operational.rooms(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  -- a decision says when and why; who decided is kept until that staff account is deleted (SET NULL above). The safety
  -- review of L616: requiring decided_by here made deleting a staff account that had decided a request fail (s24).
  CHECK (status = 'requested' OR (decided_at IS NOT NULL AND reason IS NOT NULL))
);
CREATE INDEX fireside_requests_open_idx ON operational.fireside_requests (status, created_at);

CREATE TABLE operational.room_rules (
  room_id text PRIMARY KEY REFERENCES operational.rooms(id) ON DELETE CASCADE,
  rules text[] NOT NULL CHECK (cardinality(rules) BETWEEN 1 AND 10),
  updated_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);

CREATE TABLE operational.room_pins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id text NOT NULL REFERENCES operational.rooms(id) ON DELETE CASCADE,
  post_id uuid REFERENCES operational.posts(id) ON DELETE CASCADE,
  title text CHECK (title IS NULL OR char_length(title) BETWEEN 1 AND 120),
  url text CHECK (url IS NULL OR (url ~ '^https?://' AND char_length(url) <= 500)),
  pinned_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((post_id IS NOT NULL) <> (title IS NOT NULL))
);
CREATE INDEX room_pins_room_idx ON operational.room_pins (room_id, created_at);

CREATE TABLE operational.fireside_rituals (
  room_id text PRIMARY KEY REFERENCES operational.rooms(id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  time text NOT NULL CHECK (time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  questions text[] NOT NULL CHECK (cardinality(questions) = 3),
  updated_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
