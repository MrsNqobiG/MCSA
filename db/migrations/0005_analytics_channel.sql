-- Analytics store: de-identified AT CAPTURE (Data-Lifecycle type 10). The schema itself
-- refuses identity: there is no user column at all. Channel store: WhatsApp opt-in state
-- ONLY, and by rule NO foreign key to any other store — the FK-absence check in
-- scripts/audit/store-isolation.mjs enforces this forever.
CREATE TABLE analytics.events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  event text NOT NULL,          -- e.g. 'screen_view', 'feature_used'
  props jsonb NOT NULL DEFAULT '{}'::jsonb,  -- schema-validated app-side to exclude identifiers
  -- provenance proves de-identification-at-capture
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);

CREATE TABLE channel.optins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_e164 text NOT NULL,     -- lives ONLY here; never joins to a PWA identity
  opted_in boolean NOT NULL DEFAULT true,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX optins_phone_key ON channel.optins (phone_e164);
