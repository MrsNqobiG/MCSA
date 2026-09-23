-- M5.4 — direct messages (A19–A21), shipped WITH the Master Decision Record's safety design
-- (Option B, "human safeguarding by design"): one-tap Report in every thread (exists), an easy
-- Block, rate limits, age constraints (AGE_POLICY = 18_PLUS: every account attests 18+ at sign-up,
-- so no minor can hold a thread), the crisis floor inside every thread (the design's nudge + the
-- help route first on every screen), expert-first (a member opens a thread with a verified expert;
-- an expert never initiates — an OPEN safety decision in the MDR, so it is not built), and
-- user↔user only after the earned unlock and only with a man he has already talked with in a room.
-- OPERATIONAL store. Message bodies never reach analytics, logs or the crisis layer ("DMs are
-- invisible to the crisis layer by design" — MDR), which is exactly why Report and the help route
-- are mandatory in the thread.
CREATE TABLE operational.dm_threads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  a_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  b_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  opened_by uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_at timestamptz NOT NULL DEFAULT now(),
  CHECK (a_id < b_id),                       -- one thread per pair, whichever way round
  UNIQUE (a_id, b_id),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);

CREATE TABLE operational.dm_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id uuid NOT NULL REFERENCES operational.dm_threads(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (length(body) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX dm_messages_thread_idx ON operational.dm_messages (thread_id, created_at);

CREATE TABLE operational.dm_blocks (
  blocker_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id)
);
