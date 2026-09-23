-- M3 experts (23 Sep 2026). OPERATIONAL store — the identified store is the only place an
-- expert's registration number may live, and it lives there ENCRYPTED (field-level AES-256-GCM,
-- src/lib/server/crypto.ts). The design's promise on E3 — "Your name and registration stay off
-- the profile" — is a rule here: no member-visible query selects registration_number_enc
-- (tests/tier1/experts.test.ts proves it on every member-facing response).
-- Credentials: the FILES live outside the database under CREDENTIAL_DIR (never under static/),
-- served only to verification staff through an audited route (Data-Lifecycle type 7). No
-- deletion column, on purpose: the operator chose (SC5, 23 Sep) to keep credentials for
-- accountability with retention pending sign-off; the E2 copy was changed to say so.
-- Verification is a logged HUMAN decision (verification_decisions), never a flag flipped by code.
CREATE TABLE operational.expert_profiles (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  profession text NOT NULL CHECK (length(profession) BETWEEN 1 AND 40),
  years_band text NOT NULL CHECK (length(years_band) BETWEEN 1 AND 10),
  languages text[] NOT NULL DEFAULT '{}',
  registration_number_enc bytea,           -- encrypted; never selected by a member-visible query
  submitted_at timestamptz,                -- when he pressed "Submit for review"
  updated_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);

CREATE TABLE operational.expert_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('certificate', 'id_document', 'proof_of_practice')), -- the three the design names
  original_name text NOT NULL CHECK (length(original_name) <= 200),
  mime text NOT NULL CHECK (mime IN ('application/pdf', 'image/jpeg', 'image/png')),
  bytes integer NOT NULL CHECK (bytes > 0 AND bytes <= 5242880),
  sha256 text NOT NULL CHECK (length(sha256) = 64),
  storage_path text NOT NULL,              -- relative to CREDENTIAL_DIR; never a public URL
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (account_id, kind)                -- one current document per kind; a re-upload replaces it
);
CREATE INDEX expert_credentials_account_idx ON operational.expert_credentials (account_id);

CREATE TABLE operational.verification_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  decided_by uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decision text NOT NULL CHECK (decision IN ('verified', 'declined')),
  note text NOT NULL CHECK (length(note) BETWEEN 1 AND 300),
  decided_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX verification_decisions_account_idx ON operational.verification_decisions (account_id, decided_at);

-- 'declined' joins the status set: a person said no; the wall says so plainly and he may resubmit
ALTER TABLE operational.accounts DROP CONSTRAINT IF EXISTS accounts_expert_status_check;
ALTER TABLE operational.accounts ADD CONSTRAINT accounts_expert_status_check CHECK (expert_status IN ('none', 'pending', 'verified', 'declined'));
