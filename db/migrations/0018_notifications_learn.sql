-- M5.1 notifications + M5.2 learn progress (23 Sep 2026). OPERATIONAL store.
-- Notifications are the design's three kinds (Rooms / Mentions / System) with a short line of text
-- the SERVER composes from ids and counts — never a man's post body, never a check-in, never anything
-- clinical (a verification or booking decision is operational). No push, no e-mail: "Batched once a
-- day. Twelve majita, one ping." is a client rule; the server just keeps the list.
CREATE TABLE operational.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('Rooms', 'Mentions', 'System')),
  text text NOT NULL CHECK (length(text) BETWEEN 1 AND 200),
  ref text,                                   -- a post id, a booking id — by value, no cross-store key
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX notifications_account_idx ON operational.notifications (account_id, created_at DESC);

-- Learn (L1/L2): the tracks are the design's own content; only HOW FAR he got is stored — a count per
-- track. Completion "unlocks nothing — it's just yours" (the design's line), so nothing reads this
-- but his own Learn screen.
CREATE TABLE operational.lesson_progress (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  track_id text NOT NULL CHECK (length(track_id) <= 24),
  done integer NOT NULL DEFAULT 0 CHECK (done >= 0 AND done <= 50),
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, track_id)
);
