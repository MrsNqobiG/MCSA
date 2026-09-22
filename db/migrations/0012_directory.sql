-- Resource directory (showcase addendum v2.3, X1). Public resource data, no personal information:
-- lives in the operational store. Rows arrive ONLY through tools/directory-verify.mjs (the human
-- verification loop) — the extraction tool never writes here.
-- Provenance columns are not optional: they are what makes the accuracy claim checkable later.
CREATE TABLE operational.directory_records (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9-]+$'),
  organisation text NOT NULL,
  service_type text,
  province text[],
  languages text[],
  cost text,
  hours text,
  walk_in_or_referral text CHECK (walk_in_or_referral IN ('walk-in', 'referral')),
  -- numbers are stored for every record but SERVED only when number_state = 'dialled'
  contact_numbers jsonb NOT NULL DEFAULT '[]'::jsonb,
  number_state text NOT NULL DEFAULT 'not-dialled' CHECK (number_state IN ('dialled', 'not-dialled', 'dead')),
  source_url text NOT NULL CHECK (source_url ~ '^https?://'),
  source_content_hash text NOT NULL,
  extracted_at timestamptz NOT NULL,
  extraction_method text NOT NULL,
  field_confidence jsonb NOT NULL DEFAULT '{}'::jsonb,
  field_state jsonb NOT NULL DEFAULT '{}'::jsonb, -- per field: 'human-verified' | 'auto-accepted'
  verified_by text,
  verified_at timestamptz,
  verification_outcome text CHECK (verification_outcome IN ('correct', 'corrected', 'dead', 'wrong')),
  status text NOT NULL DEFAULT 'extracted' CHECK (status IN ('extracted', 'auto-accepted', 'human-verified', 'dead')),
  -- a human-verified record must say who and when; a dialled number must have a verifier
  CHECK (status <> 'human-verified' OR (verified_by IS NOT NULL AND verified_at IS NOT NULL)),
  CHECK (number_state <> 'dialled' OR verified_by IS NOT NULL),
  source text NOT NULL DEFAULT 'tools/directory-verify.mjs',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX directory_records_status_idx ON operational.directory_records (status);
CREATE INDEX directory_records_province_idx ON operational.directory_records USING gin (province);
