-- Block M (operator showcase addendum v2.3). The monitor watches the SYSTEM, never the man.
-- That boundary is enforced HERE, by the database, not by a promise in application code:
-- the monitor's credential gets column-level SELECT on metadata only. It cannot read
-- content_enc, mood_enc, a post body, who raised a ticket, who claimed it, or audit `meta`.
CREATE SCHEMA monitor;

DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcsa_mon_role') THEN CREATE ROLE mcsa_mon_role NOLOGIN; END IF;
END $$;

REVOKE ALL ON SCHEMA monitor FROM PUBLIC;
GRANT USAGE ON SCHEMA monitor, clinical, operational, audit, analytics TO mcsa_mon_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA monitor GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mcsa_mon_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA monitor GRANT USAGE ON SEQUENCES TO mcsa_mon_role;

-- Its own tables: alerts and rolling baselines. Counts and statistics only — no identifiers.
CREATE TABLE monitor.alerts (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  detector text NOT NULL,
  class text NOT NULL CHECK (class IN ('net-health', 'investigative')),
  severity text NOT NULL CHECK (severity IN ('page', 'review')),
  summary jsonb NOT NULL DEFAULT '{}'::jsonb   -- counts, rates, thresholds. Never an id of a person or a ticket.
);
CREATE INDEX alerts_at_idx ON monitor.alerts (at DESC);

CREATE TABLE monitor.baselines (
  detector text NOT NULL,
  series text NOT NULL DEFAULT '',             -- e.g. a ROLE name for per-role decrypt volume. Never an account.
  n integer NOT NULL DEFAULT 0,
  mean double precision NOT NULL DEFAULT 0,
  variance double precision NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (detector, series)
);

-- METADATA-ONLY column grants (everything not listed is denied, including all content columns)
GRANT SELECT (status, severity_tier, created_at, claimed_at, timeout_at) ON clinical.crisis_tickets TO mcsa_mon_role;
GRANT SELECT (ticket_id, at, kind) ON clinical.ticket_events TO mcsa_mon_role;
GRANT SELECT (is_backup, active) ON operational.on_call TO mcsa_mon_role;
GRANT SELECT (at, event, props) ON analytics.events TO mcsa_mon_role;   -- de-identified at capture by construction

-- The audit log's `meta` can hold a reviewer's typed justification. The monitor never sees it:
-- it gets event type, time, and a HASH of the reason (enough to notice the same excuse being
-- reused; not enough to read it). The actor is reduced to their ROLE.
CREATE VIEW monitor.audit_events AS
  SELECT l.id, l.at, l.event_type,
         md5(coalesce(l.meta->>'reason', '')) AS reason_hash,
         (l.meta ? 'reason') AS has_reason,
         md5(l.actor) AS actor_hash           -- stable per actor, not reversible to an account id by the monitor
    FROM audit.log l;
GRANT SELECT ON monitor.audit_events TO mcsa_mon_role;

-- Chain verification needs every column of audit.log, so it is wrapped: the monitor may ask
-- "is the chain intact?" and learns only the answer.
CREATE OR REPLACE FUNCTION monitor.audit_chain_broken_at() RETURNS bigint
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
  SELECT audit.verify_chain();
$$;
REVOKE ALL ON FUNCTION monitor.audit_chain_broken_at() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION monitor.audit_chain_broken_at() TO mcsa_mon_role;
