-- F34 (full build, 22 Dec 2026): N104, one optional question on the way out: "Anything we could do better?"
-- The answer is kept without his identity: no account id, no handle, and the month only. A row is made when he asks for deletion, and
-- holds the hash of a one-time ticket, so only a man who is leaving can answer, once. When he answers, the ticket's hash goes too.
-- Because nothing links it to him it can't be found again for him (s23, s24); the page tells him so before he writes.
-- Known limits: somebody who holds the whole database could line up the order in which rows were written; and if only one man leaves
-- in a month, the month plus the audit log's deletion events point to him. So staff are never told that nobody can know.
-- How long an answer is kept is OPEN (lawyer): an admin removes it once it is read; unused tickets go in the hourly sweep once the next month is over.
-- Rollback: DROP TABLE operational.goodbye_answers;
CREATE TABLE operational.goodbye_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_hash text UNIQUE,
  body text CHECK (length(body) BETWEEN 1 AND 1000),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT date_trunc('month', now()),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (ticket_hash IS NULL OR body IS NULL)
);
