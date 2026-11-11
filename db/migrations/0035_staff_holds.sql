-- L352 (post-demo workstream 6 item 3; screen AD-18 "Decryption monitor"). A staff account that reads help-request
-- content past the rate is HELD: its further reads are refused until a different admin releases the hold with a typed
-- reason. One field at a time is care; many at once is something else. A person decides every release; no AI.
-- The rate itself is the auditor's (OPEN); the app reads it from config. Holds stop READING only: a held expert can
-- still claim and answer a ticket, and nothing on the man's help path reads this table.
-- Claimed as "WS6: migration 0035" in mcsa-sA-status.txt (0031-0034 left for the other sessions).
-- Rollback: DROP TABLE operational.staff_holds;
CREATE TABLE operational.staff_holds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL,                 -- the staff account held (pseudonymous; no FK, like every cross-store ref)
  held_at timestamptz NOT NULL DEFAULT now(),
  reason text NOT NULL CHECK (reason IN ('decrypt_rate')),
  reads_in_window integer NOT NULL CHECK (reads_in_window >= 0),
  released_at timestamptz,
  released_by uuid,
  release_note text CHECK (release_note IS NULL OR length(release_note) BETWEEN 1 AND 300),
  -- provenance (CLAUDE.md §2)
  source text NOT NULL DEFAULT 'decrypt-guard',
  pipeline_version text NOT NULL DEFAULT 'v0',
  -- two people: the held account can never release itself, and a release always says who and why
  CHECK (released_by IS NULL OR released_by <> account_id),
  CHECK ((released_at IS NULL) = (released_by IS NULL) AND (released_at IS NULL) = (release_note IS NULL))
);
-- one open hold per account at a time
CREATE UNIQUE INDEX staff_holds_one_open ON operational.staff_holds (account_id) WHERE released_at IS NULL;
-- Review fix (10 Nov): the app may add a hold and release it, nothing else. No DELETE (a hold cannot vanish without
-- a trace), and UPDATE only on the release columns (the reads count and the time held never change).
REVOKE DELETE, UPDATE ON operational.staff_holds FROM mcsa_op_role;
GRANT UPDATE (released_at, released_by, release_note) ON operational.staff_holds TO mcsa_op_role;
