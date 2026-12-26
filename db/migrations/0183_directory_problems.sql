-- L838 (26 Dec 2026): HP-32, "Report a problem with this entry". OPERATIONAL store.
-- Nothing about who reported it: no account, no address, no words of his. The same open problem with one entry is one row with a count,
-- so a flood of presses can't fill the table. A row changes nothing in the directory (src/lib/generated/directory.json).
-- Rollback: DROP TABLE operational.directory_problems;
CREATE TABLE operational.directory_problems (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entry_id text NOT NULL CHECK (length(entry_id) BETWEEN 1 AND 200),
  entry_name text NOT NULL CHECK (length(entry_name) BETWEEN 1 AND 300),
  what text NOT NULL CHECK (what IN ('number', 'closed', 'details', 'other')),
  times int NOT NULL DEFAULT 1 CHECK (times > 0),
  last_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('right', 'fix')), -- the admin's own check: the entry is right, or it must be corrected
  checked_how text NOT NULL DEFAULT '' CHECK (length(checked_how) <= 300),
  checked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  checked_at timestamptz,
  source text NOT NULL DEFAULT 'directory',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (checked_at IS NULL)),
  CHECK (outcome IS NULL OR checked_how <> '')
);
CREATE UNIQUE INDEX directory_problems_open ON operational.directory_problems (entry_id, what) WHERE outcome IS NULL;
