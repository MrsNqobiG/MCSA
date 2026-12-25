-- F55 (full build, 23 Dec 2026): BM-27 Cast a vote, BM-28 Vote saved and results. Course awards only. OPERATIONAL store.
-- An admin opens a voting period and names the courses; a man has one vote in it and may change it until it closes.
-- A vote is secret: nobody is shown who voted for what, and no man is shown a count. Votes go with his account.
-- How long a closed period's votes are kept is OPEN (lawyer). Who may vote is OPEN (operator): today, any member.
-- Rollback: DROP TABLE operational.course_votes; DROP TABLE operational.award_periods;
CREATE TABLE operational.award_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  opens_at timestamptz NOT NULL DEFAULT now(),
  closes_at timestamptz NOT NULL,
  courses text[] NOT NULL CHECK (cardinality(courses) BETWEEN 2 AND 20),
  opened_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (closes_at > opens_at)
);
CREATE INDEX award_periods_latest ON operational.award_periods (opens_at DESC);
CREATE TABLE operational.course_votes (
  period_id uuid NOT NULL REFERENCES operational.award_periods(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  course_id text NOT NULL CHECK (length(course_id) <= 80),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (period_id, account_id)
);
