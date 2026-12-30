-- F173 (25 Dec 2026): N12 events staff post, and who says he is coming. OPERATIONAL store. Nobody but the man himself sees that he is coming; staff
-- see a count. How long a past event's list of names is kept is OPEN (lawyer): the names go when the event is over a week old (events.ts).
-- Rollback: DROP TABLE operational.event_coming, operational.events;
CREATE TABLE operational.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('conference', 'talk', 'braai', 'watch', 'play', 'walk')),
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80),
  about text NOT NULL CHECK (char_length(about) BETWEEN 10 AND 800),
  host text NOT NULL CHECK (char_length(host) BETWEEN 2 AND 80),
  province text, -- NULL: online
  place text CHECK (char_length(place) <= 160),
  tickets_url text CHECK (tickets_url ~ '^https://' AND char_length(tickets_url) <= 300),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  posted_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  off_at timestamptz,
  off_reason text CHECK (char_length(off_reason) BETWEEN 3 AND 200),
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (ends_at > starts_at), CHECK ((province IS NULL) = (place IS NULL)), CHECK ((off_at IS NULL) = (off_reason IS NULL))
);
CREATE INDEX events_next ON operational.events (starts_at, id);
CREATE TABLE operational.event_coming (
  event_id uuid NOT NULL REFERENCES operational.events(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'member',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (event_id, account_id)
);
CREATE INDEX event_coming_man ON operational.event_coming (account_id);
