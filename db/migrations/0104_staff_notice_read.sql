-- F180 (25 Dec 2026): MD-01 that a staff member has read the staff notice. OPERATIONAL store.
-- Which wording (its content hash) and when, his latest only: changed wording asks again. Goes with his account.
-- Rollback: DROP TABLE operational.staff_notice_read;
CREATE TABLE operational.staff_notice_read (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  version int NOT NULL,
  wording text NOT NULL CHECK (wording ~ '^[0-9a-f]{64}$'),
  read_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
