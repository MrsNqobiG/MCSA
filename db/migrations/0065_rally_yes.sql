-- F6 (full build, 22 Dec 2026): MJ-16, the author's yes. "A public rally needs the author's yes" (operator, 25 Oct 2026).
-- OPERATIONAL store. Asking for a rally on his own post is his yes. When a brother asks, he is asked once, privately; his
-- answer is never shown to the man who asked. Only a moderator still opens one (0019), and now only after a yes.
-- Rollback: ALTER TABLE operational.posts DROP COLUMN rally_asked_at, DROP COLUMN rally_answer, DROP COLUMN rally_answered_at;
ALTER TABLE operational.posts ADD COLUMN rally_asked_at timestamptz;       -- when he was asked, once per post
ALTER TABLE operational.posts ADD COLUMN rally_answer text CHECK (rally_answer IN ('yes', 'no'));
ALTER TABLE operational.posts ADD COLUMN rally_answered_at timestamptz;
UPDATE operational.posts p SET rally_answer = 'yes', rally_answered_at = q.created_at
  FROM operational.rally_requests q WHERE q.post_id = p.id AND q.account_id = p.account_id;
-- brothers' asks still waiting when this runs: he is asked now, with the same line the app uses (notifications.ts rallyAsk)
WITH asked AS (
  UPDATE operational.posts p SET rally_asked_at = now()
   WHERE p.rally_answer IS NULL AND p.rally_opened_at IS NULL AND p.rally_declined_at IS NULL AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo
     AND EXISTS (SELECT 1 FROM operational.rally_requests q WHERE q.post_id = p.id) RETURNING p.id, p.account_id)
INSERT INTO operational.notifications (account_id, kind, text, ref, why)
  SELECT account_id, 'System', 'Brothers want to back you on something you posted. Nothing happens unless you say yes.', id::text, 'rally_ask' FROM asked;
