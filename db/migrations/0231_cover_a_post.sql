-- L977 (the operator, 27 Dec 2026: "Yes, cover it"): a post the review queue has can be covered. OPERATIONAL store.
--   posts.covered_at   other men can't see it; he still can. NOT posts.hidden: that one is a removal with a rule, and feeds notices and second looks.
--                      It holds no reason and no name: who covered it is in the audit log, and why stays with the review queue (clinical store).
--   reports 'care'     the report was closed without a decision about the man: it is with the review queue.
-- Rollback: UPDATE operational.posts SET hidden = true WHERE covered_at IS NOT NULL (or they show again); ALTER TABLE operational.posts DROP COLUMN covered_at;
--           UPDATE operational.reports SET status = 'kept' WHERE status = 'care'; then put the old check back.
ALTER TABLE operational.posts ADD COLUMN covered_at timestamptz;
CREATE INDEX posts_covered_idx ON operational.posts (covered_at) WHERE covered_at IS NOT NULL;
ALTER TABLE operational.reports DROP CONSTRAINT reports_status_check;
ALTER TABLE operational.reports ADD CONSTRAINT reports_status_check CHECK (status IN ('open', 'kept', 'removed', 'care'));
