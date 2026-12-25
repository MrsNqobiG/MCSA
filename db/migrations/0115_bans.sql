-- F200 (25 Dec 2026): MD-10 a ban: a moderator asks, one admin agrees (operator, 25 Dec), and the man gets a second look by another admin.
-- OPERATIONAL store. The database itself refuses a yes by the one who asked, and a second look answered by the one who agreed.
-- until_at stays empty (no end date) until the moderation lead decides lengths. It goes with his account.
-- Rollback: DROP TABLE operational.bans;
CREATE TABLE operational.bans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300),       -- the rule's words, which he reads
  to_him text CHECK (length(to_him) BETWEEN 1 AND 300),
  staff_note text NOT NULL CHECK (length(staff_note) BETWEEN 1 AND 300),
  asked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  outcome text CHECK (outcome IN ('agreed', 'refused', 'withdrawn')),
  decision_note text CHECK (length(decision_note) BETWEEN 1 AND 300),
  until_at timestamptz,
  lifted_at timestamptz,
  lifted_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  look_enc bytea,
  look_at timestamptz,
  look_outcome text CHECK (look_outcome IN ('stays', 'lifted')),
  look_reason text CHECK (length(look_reason) BETWEEN 1 AND 300),
  look_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  look_decided_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (decided_at IS NULL)),
  CHECK (outcome IS DISTINCT FROM 'agreed' OR decided_by IS NULL OR decided_by IS DISTINCT FROM asked_by),
  CHECK (outcome <> 'refused' OR decision_note IS NOT NULL),
  CHECK (outcome = 'agreed' OR (until_at IS NULL AND lifted_at IS NULL AND look_at IS NULL)),
  CHECK (look_outcome IS NULL OR (look_at IS NOT NULL AND look_reason IS NOT NULL)),
  CHECK (look_by IS NULL OR look_by IS DISTINCT FROM decided_by)
);
-- one that waits or holds at a time
CREATE UNIQUE INDEX bans_one_at_a_time ON operational.bans (account_id) WHERE outcome IS NULL OR (outcome = 'agreed' AND lifted_at IS NULL);
CREATE INDEX bans_by_man ON operational.bans (account_id, asked_at DESC);
