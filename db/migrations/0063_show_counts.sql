-- F4 (full build, 22 Dec 2026): MJ-11 "Show reaction counts on my post". OPERATIONAL store.
-- Operator, 25 Oct: counts are hidden by default; the author sees his own and may choose to show them. So every post, old
-- and new, starts hidden, and only the author changes it (PATCH /api/posts/[id]).
-- Rollback: ALTER TABLE operational.posts DROP COLUMN show_counts;
ALTER TABLE operational.posts ADD COLUMN show_counts boolean NOT NULL DEFAULT false;
