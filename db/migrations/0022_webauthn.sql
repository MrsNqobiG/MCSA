-- L74 — passkeys (WebAuthn) for STAFF as a second factor beside TOTP (operator, 1 Oct 2026: dependency
-- approved; staff only — members wait for the shared-phone review, audit plan U26). Verification is done
-- by the pinned @simplewebauthn/server (CLAUDE.md §4: never hand-rolled auth). Operational store: a
-- credential is an authentication fact about an account, never health data. The PUBLIC key only is
-- stored; the private key never leaves his device.
--
-- ROLLBACK: DROP TABLE operational.webauthn_challenges; DROP TABLE operational.webauthn_credentials;
-- (accounts that enrolled ONLY a passkey would then have no second factor and be sent to enrolment again.)
CREATE TABLE operational.webauthn_credentials (
  id text PRIMARY KEY,                               -- the credential id (base64url), as the authenticator gives it
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  public_key bytea NOT NULL,                         -- COSE public key
  counter bigint NOT NULL DEFAULT 0,                 -- signature counter; a regression is refused
  transports text[] NOT NULL DEFAULT '{}',
  label text NOT NULL DEFAULT 'Passkey' CHECK (char_length(label) <= 40),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX webauthn_credentials_account_idx ON operational.webauthn_credentials (account_id);

-- one row per ceremony in progress: single use (deleted when consumed), expires in five minutes
CREATE TABLE operational.webauthn_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('register', 'authenticate')),
  challenge text NOT NULL,
  expires_at timestamptz NOT NULL DEFAULT now() + interval '5 minutes'
);
CREATE INDEX webauthn_challenges_account_idx ON operational.webauthn_challenges (account_id, purpose);
