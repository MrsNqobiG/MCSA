-- L839 (26 Dec 2026): MD-07, MD-08, MD-18, /moderate: one moderator has a report, or a post that waits, while he reads it. OPERATIONAL store.
-- Enforcement only: no help request and nothing from the distress queue can be in here (the two foreign keys allow nothing else).
-- A row that ran out holds nothing; the next one who opens it takes the row over. No reason is kept.
-- Rollback: DROP TABLE operational.moderation_holds;
CREATE TABLE operational.moderation_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id uuid UNIQUE REFERENCES operational.reports(id) ON DELETE CASCADE,
  hold_id uuid UNIQUE REFERENCES operational.post_holds(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  until_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (num_nonnulls(report_id, hold_id) = 1)
);
CREATE INDEX moderation_holds_account ON operational.moderation_holds (account_id);
