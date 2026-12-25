-- F199 (25 Dec 2026): ON-21, ON-22, ON-23 a man asks the brothers for a new avatar; three different men say yes within 7 days (operator, 25 Dec).
-- OPERATIONAL store. No words are kept: he is asked for none. Who voted is never shown to him. Both tables go with the accounts in them;
-- passed_at stays when a man who said yes later deletes his account.
-- Rollback: DROP TABLE operational.avatar_yes; DROP TABLE operational.avatar_asks; DELETE FROM operational.notifications WHERE why = 'avatar_vote';
CREATE TABLE operational.avatar_asks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  asked_at timestamptz NOT NULL DEFAULT now(),
  closes_at timestamptz NOT NULL,
  passed_at timestamptz,
  ended_at timestamptz,          -- the days ran out, and he was told
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (passed_at IS NULL OR ended_at IS NULL)
);
CREATE UNIQUE INDEX avatar_asks_one_open ON operational.avatar_asks (account_id) WHERE ended_at IS NULL;
CREATE INDEX avatar_asks_waiting ON operational.avatar_asks (closes_at) WHERE ended_at IS NULL AND passed_at IS NULL;
CREATE TABLE operational.avatar_yes (
  ask_id uuid NOT NULL REFERENCES operational.avatar_asks(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (ask_id, account_id)
);
CREATE INDEX avatar_yes_by_man ON operational.avatar_yes (account_id);
