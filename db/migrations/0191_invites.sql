-- ON-31 (L1114, 27 Dec 2026): invite codes for the founding cohort (operator, 24 Dec 2026: "a link that fills in the code; he can
-- also type it; each code works once"). OPERATIONAL store. Only a hash of each code is kept. Who used a code is not recorded, and
-- neither is when, because the hour alone would tie a new account to the group he was invited with.
-- Rollback: DROP TABLE operational.invites;
CREATE TABLE operational.invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch uuid NOT NULL,
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 60), -- the group it is for, never a man's name
  code_hash text NOT NULL UNIQUE,
  used boolean NOT NULL DEFAULT false,
  made_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX invites_batch ON operational.invites (batch);
