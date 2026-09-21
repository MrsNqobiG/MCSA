-- Recognition (NODE A9): the two NAMED reactions only — additive, counted, no downvote.
-- The CHECK constraint makes any other kind impossible at the database level.
CREATE TABLE operational.reactions (
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('respect', 'solidarity')),
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (post_id, account_id, kind)
);
CREATE INDEX reactions_post_idx ON operational.reactions (post_id, kind);
