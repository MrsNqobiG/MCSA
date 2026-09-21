-- Posts, rooms and the human-review queue (Data-Lifecycle type 5; NODE A6; GBV addendum G1–G3).
-- Public post content lives in OPERATIONAL. What the lexicon INFERRED about a post
-- (distress / GBV categories) is health-adjacent → it lives in CLINICAL, referenced by
-- uuid only (no cross-store FK). Room membership can imply health status, so it stays in
-- operational and is never copied to analytics.
CREATE TABLE operational.rooms (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL,
  minors boolean NOT NULL DEFAULT true,       -- may 16–17 accounts see/join if AGE_POLICY ever widens
  sticker_categories text[],                  -- NULL = all categories allowed
  source text NOT NULL DEFAULT 'config',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);

CREATE TABLE operational.room_members (
  room_id text NOT NULL REFERENCES operational.rooms(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, account_id)
);

CREATE TABLE operational.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  room_id text NOT NULL REFERENCES operational.rooms(id),
  parent_id uuid REFERENCES operational.posts(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 5000),
  hidden boolean NOT NULL DEFAULT false,      -- ENFORCEMENT only (M6). The lexicon can never set this.
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,                     -- author deletion (s24)
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX posts_room_idx ON operational.posts (room_id, created_at DESC);

-- The human-review queue. `queue` separates distress from enforcement (M6: abuse ≠ distress;
-- enforcement logic never touches a distress disclosure). `automated_action` exists to make
-- the rule testable: for lexicon-created items it is always 'none'.
CREATE TABLE clinical.review_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  post_ref uuid NOT NULL,                     -- operational.posts.id — by value, no FK across stores
  account_ref uuid NOT NULL,
  queue text NOT NULL CHECK (queue IN ('distress','enforcement')),
  categories text[] NOT NULL,
  legal_open boolean NOT NULL DEFAULT false,
  lexicon_version text NOT NULL,
  automated_action text NOT NULL DEFAULT 'none' CHECK (automated_action = 'none'),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  source text NOT NULL DEFAULT 'lexicon',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX review_items_open_idx ON clinical.review_items (queue, status, created_at);
