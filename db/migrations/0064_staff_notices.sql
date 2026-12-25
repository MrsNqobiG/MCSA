-- F5 (full build, 22 Dec 2026): MS-18/MS-19 staff notices, MJ-06 one-room timeout, MS-20/MS-21/N56 "Ask for a second look".
-- OPERATIONAL store, enforcement only: nothing here comes from or points to the clinical store. A heavy-words check is not a
-- decision against him, so it never makes a notice and has no second look (two queues never mix, M6).
--   staff_notices  one decision about one man: his post or shoutout was removed, or he can't post in one room until a time.
--                  reason/note are the words HE reads; the moderator's private note stays on the report.
--   second_looks   he asks once per decision; a moderator who did not make it answers, with a reason.
-- Both go with his account (FK cascade, s24) and are in his data copy (rights.ts). The staff columns empty themselves when
-- that person's account goes (0039).
-- notifications.why: which of his own actions or choices brought a line, for MS-24. Never a guess about him.
-- Rollback: DROP TABLE operational.second_looks, operational.staff_notices; ALTER TABLE operational.notifications DROP COLUMN why;
CREATE TABLE operational.staff_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('removal', 'timeout')),
  target_kind text NOT NULL CHECK (target_kind IN ('post', 'shoutout')),
  target_ref uuid NOT NULL,                    -- by value: his post may be deleted, the decision stays
  room_id text REFERENCES operational.rooms(id) ON DELETE CASCADE,
  reason text NOT NULL CHECK (length(reason) BETWEEN 1 AND 300),
  note text CHECK (length(note) BETWEEN 1 AND 300),
  until_at timestamptz,
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  undone_at timestamptz,                       -- a second look changed it
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,                           -- the report's id
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (kind <> 'timeout' OR (until_at IS NOT NULL AND room_id IS NOT NULL))
);
CREATE INDEX staff_notices_account_idx ON operational.staff_notices (account_id, created_at DESC);

CREATE TABLE operational.second_looks (
  notice_id uuid PRIMARY KEY REFERENCES operational.staff_notices(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  answers text[] NOT NULL DEFAULT '{}',
  note text CHECK (length(note) BETWEEN 1 AND 400),
  created_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('kept', 'changed')),
  outcome_reason text CHECK (length(outcome_reason) BETWEEN 1 AND 300),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (decided_at IS NULL) AND (outcome IS NULL) = (outcome_reason IS NULL))
);
CREATE INDEX second_looks_account_idx ON operational.second_looks (account_id);
CREATE INDEX second_looks_open_idx ON operational.second_looks (created_at) WHERE outcome IS NULL;

ALTER TABLE operational.notifications ADD COLUMN why text;
