-- F62 (full build, 23 Dec 2026): ST-20 Sponsor code. OPERATIONAL store.
-- An admin (the founders, for now) adds a sponsor and issues codes. A man enters a code and that sponsor's sessions open for him.
-- The sponsor never learns who joined: there is no sponsor-facing read, and the desk shows a total only from 10 men up.
-- A code is stored as a hash, never as typed. A man's row goes with his account.
-- OPEN (operator, per contract): sessions per man per year; what happens to men already in when a code expires.
-- Rollback: DROP TABLE operational.sponsor_members; DROP TABLE operational.sponsor_codes; DROP TABLE operational.sponsors;
CREATE TABLE operational.sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 80),
  sessions_per_year int NOT NULL CHECK (sessions_per_year BETWEEN 1 AND 52),
  sessions_left int NOT NULL CHECK (sessions_left >= 0),
  created_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX sponsors_name ON operational.sponsors (lower(name));
CREATE TABLE operational.sponsor_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sponsor_id uuid NOT NULL REFERENCES operational.sponsors(id) ON DELETE CASCADE,
  code_hash text NOT NULL UNIQUE CHECK (length(code_hash) = 64),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX sponsor_codes_sponsor ON operational.sponsor_codes (sponsor_id, captured_at);
CREATE TABLE operational.sponsor_members (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  sponsor_id uuid NOT NULL REFERENCES operational.sponsors(id) ON DELETE CASCADE,
  code_id uuid REFERENCES operational.sponsor_codes(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX sponsor_members_sponsor ON operational.sponsor_members (sponsor_id);
