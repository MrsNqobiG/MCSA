-- Append-only, hash-chained audit log (CLAUDE.md §2, NODE C1).
-- Records EVENTS, never health content. Each entry stores the hash of the previous;
-- tampering breaks the chain (tested by the Tier-1 tamper test).
CREATE TABLE audit.log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  actor text NOT NULL,        -- pseudonymous account id or system component name
  event_type text NOT NULL,   -- e.g. 'ticket.created', 'consent.changed', 'clinical.decrypt'
  meta jsonb NOT NULL DEFAULT '{}'::jsonb, -- ids/reasons only — NEVER message bodies or check-in values
  prev_hash bytea NOT NULL,
  hash bytea NOT NULL
);

CREATE OR REPLACE FUNCTION audit.compute_chain() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- serialise inserts so the chain is linear
  PERFORM pg_advisory_xact_lock(hashtext('audit.log.chain'));
  SELECT COALESCE((SELECT l.hash FROM audit.log l ORDER BY l.id DESC LIMIT 1), '\x00'::bytea)
    INTO NEW.prev_hash;
  NEW.hash := digest(
    NEW.prev_hash || convert_to(NEW.actor || '|' || NEW.event_type || '|' || NEW.meta::text || '|' || NEW.at::text, 'UTF8'),
    'sha256'
  );
  RETURN NEW;
END $$;

CREATE TRIGGER audit_chain BEFORE INSERT ON audit.log
  FOR EACH ROW EXECUTE FUNCTION audit.compute_chain();

CREATE OR REPLACE FUNCTION audit.block_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'audit.log is append-only';
END $$;

CREATE TRIGGER audit_no_update BEFORE UPDATE OR DELETE ON audit.log
  FOR EACH ROW EXECUTE FUNCTION audit.block_mutation();
CREATE TRIGGER audit_no_truncate BEFORE TRUNCATE ON audit.log
  FOR EACH STATEMENT EXECUTE FUNCTION audit.block_mutation();

-- verify_chain(): returns the id of the first broken entry, or NULL if intact.
CREATE OR REPLACE FUNCTION audit.verify_chain() RETURNS bigint
LANGUAGE plpgsql STABLE AS $$
DECLARE
  r RECORD;
  expected_prev bytea := '\x00'::bytea;
BEGIN
  FOR r IN SELECT * FROM audit.log ORDER BY id LOOP
    IF r.prev_hash <> expected_prev THEN RETURN r.id; END IF;
    IF r.hash <> digest(r.prev_hash || convert_to(r.actor || '|' || r.event_type || '|' || r.meta::text || '|' || r.at::text, 'UTF8'), 'sha256')
      THEN RETURN r.id; END IF;
    expected_prev := r.hash;
  END LOOP;
  RETURN NULL;
END $$;

GRANT SELECT, INSERT ON audit.log TO mcsa_au_role;
GRANT EXECUTE ON FUNCTION audit.verify_chain() TO mcsa_au_role;
