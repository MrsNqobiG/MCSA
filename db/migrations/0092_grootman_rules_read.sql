-- F158 (full build, 25 Dec 2026): GM-27, that a grootman has read the grootman rules. OPERATIONAL store.
-- Which version and when, his latest only: a changed version asks again. Goes with his account.
-- Rollback: DROP TABLE operational.grootman_rules_read;
CREATE TABLE operational.grootman_rules_read (
  grootman_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  version int NOT NULL,
  read_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
