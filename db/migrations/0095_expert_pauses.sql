-- F166 (25 Dec 2026): PR-45 a professional pauses for a while. OPERATIONAL store. A row that is there means he is paused: men don't see him
-- in the list, and can't ask him for a session or a question. No reason is asked or kept. Coming back takes the row away (the log keeps the event).
-- It never touches the on-call switch, a ticket he holds, or a session already agreed.
-- Rollback: DROP TABLE operational.expert_pauses;
CREATE TABLE operational.expert_pauses (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  since timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
