-- F387 (28 Dec 2026): BM-16, MD-28. A man sends a question ahead of a live talk. A moderator reads it first, without his name; the professional sees
-- only the ones let through. OPERATIONAL store. His words are encrypted. They go a week after the talk, with the list of who came (events.ts).
-- Rollback: DROP TABLE operational.talk_questions;
CREATE TABLE operational.talk_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES operational.events(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  words_enc bytea NOT NULL,
  client_ref uuid NOT NULL, -- the same question sent twice lands once
  asked_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('through', 'held', 'help')), -- NULL: nobody has read it yet
  why text CHECK (why IN ('person', 'topic', 'same', 'rules')),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'member',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (account_id, client_ref),
  CHECK ((outcome IS NULL) = (decided_at IS NULL)), CHECK ((why IS NOT NULL) = (outcome IS NOT DISTINCT FROM 'held'))
);
CREATE INDEX talk_questions_event ON operational.talk_questions (event_id, asked_at);
CREATE INDEX talk_questions_waiting ON operational.talk_questions (asked_at) WHERE outcome IS NULL;
