-- U9 (Screens and look, 8 Dec 2026; supervisor relaying the operator's 6 Dec order "make the mock-up screens fully
-- work"): A17 Saved. A man keeps a post to read again. Private to him ("Only you can see this. Nobody is told you saved
-- it." — the mock-up's own A17 line): no count, no notification, never read by the feed's order, never in analytics.
-- A saved post from a support room can imply health interest, so it is treated like room membership (MDR): operational
-- store only, never profiled. Deleted with his account or the post (FK cascade, s24); exported as post ids (s23).
-- Rollback: DROP TABLE operational.saved_posts (nothing else references it).
CREATE TABLE operational.saved_posts (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  saved_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, post_id)
);
CREATE INDEX saved_posts_account_idx ON operational.saved_posts (account_id, saved_at DESC);
