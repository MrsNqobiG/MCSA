-- F17 (full build, 22 Dec 2026): MS-01..MS-04 — "Can we talk?" (operator, interaction rules audit: "DMs private, via a
-- 'Can we talk?' request after an exchange"; 17 Oct: an exchange is a reply or a reaction between the two men).
--   status   the man who asked reads "waiting" until the days run out, whatever the other man did, then "closed": a "Not
--            now" or a block that closed it early would tell him. Until then the other man may still turn his "Not now" into a yes
--   note     his optional line; it becomes the first message on a yes, and is wiped when he withdraws or the days run out
-- dm_messages.client_ref: the phone's one-time reference (as 0060): a message sent twice after a lost answer lands once.
-- Rollback: DROP TABLE operational.talk_requests; DROP INDEX operational.notifications_one_per_conversation; DROP INDEX operational.dm_messages_client_ref_key;
--           ALTER TABLE operational.dm_messages DROP COLUMN client_ref;
CREATE TABLE operational.talk_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  note text CHECK (length(note) BETWEEN 1 AND 140),
  status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'yes', 'not_now', 'withdrawn', 'expired')),
  asked_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  source text NOT NULL DEFAULT 'member',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (from_id <> to_id),
  CHECK (status = 'waiting' OR ended_at IS NOT NULL),
  CHECK (status IN ('waiting', 'not_now') OR note IS NULL)
);
CREATE UNIQUE INDEX talk_requests_one_live ON operational.talk_requests (LEAST(from_id, to_id), GREATEST(from_id, to_id)) WHERE status IN ('waiting', 'not_now');
CREATE INDEX talk_requests_to_idx ON operational.talk_requests (to_id, asked_at) WHERE status = 'waiting';
CREATE INDEX talk_requests_from_idx ON operational.talk_requests (from_id, asked_at);
ALTER TABLE operational.dm_messages ADD COLUMN client_ref uuid;
CREATE UNIQUE INDEX dm_messages_client_ref_key ON operational.dm_messages (sender_id, client_ref) WHERE client_ref IS NOT NULL;
CREATE UNIQUE INDEX notifications_one_per_conversation ON operational.notifications (account_id, ref) WHERE why = 'message';
