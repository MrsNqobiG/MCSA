-- Operational store core (M0/M1 needs): accounts, sessions, recovery codes, on-call roster.
-- Provenance columns on every record (CLAUDE.md §2). No cross-schema foreign keys anywhere:
-- stores reference each other by pseudonymous uuid only, so a store can be detached/deleted
-- without touching another (and the channel store must NEVER reference any of them).
CREATE TABLE operational.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  handle text NOT NULL,
  pass_hash text NOT NULL,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','expert','moderator','admin')),
  expert_status text NOT NULL DEFAULT 'none' CHECK (expert_status IN ('none','pending','verified')),
  recovery_email_enc bytea, -- optional, opt-in (Gate 0.4 rev); encrypted; removable
  mfa_totp_enc bytea,       -- privileged roles only
  created_at timestamptz NOT NULL DEFAULT now(),
  -- provenance
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE UNIQUE INDEX accounts_handle_key ON operational.accounts (lower(handle));

CREATE TABLE operational.sessions (
  id text PRIMARY KEY,                 -- opaque CSPRNG id; cookie holds only this
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  rotated_from text
);
CREATE INDEX sessions_account_idx ON operational.sessions (account_id);

CREATE TABLE operational.recovery_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  code_hash text NOT NULL,
  used_at timestamptz
);
CREATE INDEX recovery_codes_account_idx ON operational.recovery_codes (account_id);

CREATE TABLE operational.on_call (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  is_backup boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true
);
