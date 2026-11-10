-- L608 (session C, W7: A6 Sticker picker). A sent sticker is saved on the post: placeholder art, real mechanics (M4).
-- One per man per post ("a sticker is a full stop"): a new one replaces his last. Who may send (members and moderators,
-- never experts) and which categories a room allows (the Better Man Journey room keeps its own set) are checked in
-- src/lib/server/stickers.ts. Operational store; no health content. Deleted with his account or the post (FK cascade);
-- exported (s23). Rollback: DROP TABLE operational.post_stickers (nothing else references it).
CREATE TABLE operational.post_stickers (
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  category text NOT NULL CHECK (char_length(category) BETWEEN 1 AND 40),
  number smallint NOT NULL CHECK (number BETWEEN 1 AND 8),
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (post_id, account_id)
);
CREATE INDEX post_stickers_account_idx ON operational.post_stickers (account_id, created_at DESC);
