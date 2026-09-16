-- Clinical store: crisis tickets (Data-Lifecycle type 6, the most protected path).
-- Free-text content is field-level AES-256-GCM encrypted APP-SIDE (content_enc);
-- the key never touches the database. raised_by is a pseudonymous uuid with NO foreign
-- key to operational (store separability; identity link lives only in operational).
-- Every numeric threshold that routes severity is clinician-unsigned config, not schema.
CREATE TABLE clinical.crisis_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  raised_by uuid,                      -- NULL: the help path needs no account
  source text NOT NULL CHECK (source IN ('composer','checkin','help','dm','manual')),
  severity_tier int,                   -- from ⟦CLINICIAN-UNSIGNED⟧ config; NULL until assessed
  reachability text NOT NULL DEFAULT 'unknown' CHECK (reachability IN ('unknown','in_app','offline_suspected')),
  content_enc bytea,                   -- AES-256-GCM(iv||tag||ct), app-side key
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','broadcast','claimed','fallback','closed')),
  claimed_by uuid,                     -- pseudonymous expert uuid, no FK
  claimed_at timestamptz,
  timeout_at timestamptz,
  -- provenance
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX crisis_tickets_status_idx ON clinical.crisis_tickets (status, timeout_at);

-- Routing/event trail for a ticket — ids and states only, no health content.
CREATE TABLE clinical.ticket_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES clinical.crisis_tickets(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  kind text NOT NULL CHECK (kind IN ('created','presorted','broadcast','claimed','timeout','fallback','decrypted','closed')),
  meta jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX ticket_events_ticket_idx ON clinical.ticket_events (ticket_id);

-- Daily check-ins (Data-Lifecycle type 4): a single declared value, no trajectories.
CREATE TABLE clinical.checkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_ref uuid NOT NULL,           -- pseudonymous, no FK
  at timestamptz NOT NULL DEFAULT now(),
  mood_enc bytea NOT NULL,             -- even the mood value is field-encrypted
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
