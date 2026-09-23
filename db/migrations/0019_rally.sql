-- M5.3 — the majita rally (A12). A man asks for a rally on his own post from the composer ("Ask for
-- a rally on this"), or any man asks for one on a brother's post ("Ask for a rally" on the card).
-- A MODERATOR opens it ("Open words") or keeps it to stickers — a person's decision, recorded on the
-- post. Once open, the post's replies are the "Words": under the tiered timing
-- (config/rally.v0.json) words from verified staff appear at once and a peer's words wait for a
-- moderator's eyes (reviewed_at) — the design's own "In review" badge. A moderator can only REVEAL
-- a word here, never hide one (hiding is the enforcement queue's job, by a report).
-- OPERATIONAL store; nothing here reads the clinical store or the distress queue.
CREATE TABLE operational.rally_requests (
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (post_id, account_id)
);

ALTER TABLE operational.posts ADD COLUMN rally_opened_at timestamptz;      -- set only by a moderator's decision
ALTER TABLE operational.posts ADD COLUMN rally_declined_at timestamptz;
ALTER TABLE operational.posts ADD COLUMN rally_decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL;
ALTER TABLE operational.posts ADD COLUMN reviewed_at timestamptz;          -- a peer's rally word, seen by a moderator (never hides; only reveals)
ALTER TABLE operational.posts ADD COLUMN reviewed_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL;
CREATE INDEX posts_rally_idx ON operational.posts (rally_opened_at) WHERE rally_opened_at IS NOT NULL;
