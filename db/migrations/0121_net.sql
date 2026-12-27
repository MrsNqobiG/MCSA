-- N15 to N18, HP-16 to HP-18: his Net. The people a man chose, each of whom said yes. Not a crisis service.
-- 'no' is kept so that he can't be asked again and again; the man who asked only ever sees "not yet" (hidden = he took the ask back).
-- A call's line is encrypted; nothing about a check-in, a post or a help request is ever here.
-- Deleted with either man's account. How long a call is kept otherwise is OPEN (lawyer).
-- Rollback: DROP TABLE operational.net_call_to, operational.net_calls, operational.net_members;
CREATE TABLE operational.net_members (
  owner_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'asked' CHECK (status IN ('asked', 'yes', 'no')),
  hidden boolean NOT NULL DEFAULT false,
  asked_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (owner_id, member_id),
  CHECK (owner_id <> member_id),
  CHECK ((status = 'asked') = (answered_at IS NULL)),
  CHECK (NOT hidden OR status <> 'yes')
);
CREATE INDEX net_members_member ON operational.net_members (member_id);
CREATE TABLE operational.net_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  client_ref uuid NOT NULL,
  line_enc bytea,
  at timestamptz NOT NULL DEFAULT now(),
  helped text CHECK (helped IN ('yes', 'a_bit', 'not_really', 'skipped')),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (owner_id, client_ref)
);
CREATE INDEX net_calls_owner ON operational.net_calls (owner_id, at DESC);
CREATE TABLE operational.net_call_to (
  call_id uuid NOT NULL REFERENCES operational.net_calls(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  stepped_back boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (call_id, member_id)
);
CREATE INDEX net_call_to_member ON operational.net_call_to (member_id, at DESC);
