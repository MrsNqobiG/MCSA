-- F1 (full build, 22 Dec 2026): N8, MJ-10..MJ-13 — one post, its replies, and what its author may do with it.
-- Operator, interaction rules audit (decisions file, "Interactions"): "delete any time; short edit window; edit history
-- staff-only"; "replies open except in the sensitive room and on heavy-words posts".
--   edited_at       shows the "Edited" mark
--   replies_closed  one flag, no reason: a member must not be able to tell "he turned them off" from "his words were heavy"
--   wiped_at        his words were removed after he deleted the post (at once, or when an open review of it ended)
--   post_edits      the words before each edit: his own (s23 export) and staff moderators', never another member's.
--                   Goes with the post or the account (FK cascade, s24), and when he deletes the post.
--   presort_due     his words still have to go through the pre-sort (the clinical store did not answer); retried until done
--   client_ref      the phone's one-time reference (as 0024): the same post sent twice after a lost answer lands once
-- Rollback: DROP TABLE operational.post_edits;
--           ALTER TABLE operational.posts DROP COLUMN edited_at, DROP COLUMN replies_closed, DROP COLUMN wiped_at, DROP COLUMN presort_due, DROP COLUMN client_ref;
--           DROP INDEX clinical.review_items_post_idx, operational.reports_target_idx;
ALTER TABLE operational.posts
  ADD COLUMN edited_at timestamptz,
  ADD COLUMN replies_closed boolean NOT NULL DEFAULT false,
  ADD COLUMN wiped_at timestamptz,
  ADD COLUMN presort_due boolean NOT NULL DEFAULT false,
  ADD COLUMN client_ref uuid;
CREATE INDEX posts_presort_due_idx ON operational.posts (created_at) WHERE presort_due;
CREATE UNIQUE INDEX posts_client_ref_key ON operational.posts (account_id, client_ref) WHERE client_ref IS NOT NULL;
CREATE INDEX review_items_post_idx ON clinical.review_items (post_ref);
CREATE INDEX reports_target_idx ON operational.reports (target_kind, target_ref);
CREATE INDEX posts_parent_idx ON operational.posts (parent_id, created_at, id) WHERE parent_id IS NOT NULL;
CREATE INDEX posts_to_wipe_idx ON operational.posts (deleted_at) WHERE deleted_at IS NOT NULL AND wiped_at IS NULL;

CREATE TABLE operational.post_edits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  old_body text NOT NULL,
  edited_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX post_edits_post_idx ON operational.post_edits (post_id, edited_at);
CREATE INDEX post_edits_account_idx ON operational.post_edits (account_id);
