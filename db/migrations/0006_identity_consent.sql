-- M2 identity & consent (Data-Lifecycle types 1–3). Consent is APPEND-ONLY history:
-- a withdrawal is a new row, never an UPDATE, so "what did he agree to, in which words,
-- and when" stays provable (s11 — the burden of proof is ours). Current state for a
-- purpose = its latest row. The exact wording shown is stored once per version.
CREATE TABLE operational.consent_wordings (
  version text PRIMARY KEY,            -- sha256(purpose || wording), first 16 hex
  purpose text NOT NULL,
  wording text NOT NULL,               -- verbatim from the mock-up's consent screens
  first_seen timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE operational.consent_records (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  purpose text NOT NULL,
  granted boolean NOT NULL,
  wording_version text NOT NULL REFERENCES operational.consent_wordings(version),
  at timestamptz NOT NULL DEFAULT now(),
  -- provenance
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX consent_records_current_idx ON operational.consent_records (account_id, purpose, id DESC);

-- Avatar "recipe": enumerated choices only, never an image upload (Data-Lifecycle type 2).
CREATE TABLE operational.profiles (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  avatar_recipe jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
