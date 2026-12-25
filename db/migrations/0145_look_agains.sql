-- F228 (25 Dec 2026): N57 one moderator reads a post again that another decided on, and says what he would do. Training only. OPERATIONAL store.
-- It never touches the report, the post or the man. One row per decision; `same` is worked out by the database from the two answers.
-- Rollback: DROP TABLE operational.look_agains;
CREATE TABLE operational.look_agains (
  report_id uuid PRIMARY KEY REFERENCES operational.reports(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  would text NOT NULL CHECK (would IN ('kept', 'removed')),
  was text NOT NULL CHECK (was IN ('kept', 'removed')),
  same boolean GENERATED ALWAYS AS (would = was) STORED,
  reason_enc bytea NOT NULL,
  said_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX look_agains_by ON operational.look_agains (account_id, said_at DESC);
