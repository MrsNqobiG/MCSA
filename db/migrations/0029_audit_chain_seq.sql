-- L113 — the audit chain's order is assigned INSIDE its lock (a defect found by a concurrency test, not an incident).
-- Before: the id (an identity column) was assigned before the BEFORE INSERT trigger took the advisory lock, and the
-- trigger linked to the highest id; under concurrent inserts the chain forked, and verify_chain() (walking id order)
-- reported tampering that never happened. Now each row carries chain_seq, set under the lock as (last chain_seq + 1),
-- unique; the trigger links to the row with the highest chain_seq, and verification walks chain_seq.
-- The old trigger also linked each row to the row with the HIGHEST ID, not the last one chained, so under concurrency
-- it made REAL FORKS (two rows naming the same predecessor; measured: 200 concurrent rows, 192 distinct predecessors).
-- A forked history cannot be made linear without re-hashing it, which an audit log must never do. So existing rows are
-- back-filled by FOLLOWING THE HASH LINKS from the start (first branch by id at a fork); rows on another branch keep
-- chain_seq NULL and verification honestly reports the first of them. No production database exists (no deployment
-- yet), and every local/CI database is rebuilt with this migration applied before any data is written.
-- The back-fill needs the append-only guard off for this one statement, inside this migration's transaction; it
-- changes chain_seq only, never a hashed field.
-- Rollback: ALTER TABLE audit.log DISABLE TRIGGER audit_no_update; DROP INDEX audit.audit_log_chain_seq_key;
--   ALTER TABLE audit.log DROP COLUMN chain_seq; ALTER TABLE audit.log ENABLE TRIGGER audit_no_update;
--   then re-create audit.compute_chain() and audit.verify_chain() from 0002_audit_chain.sql.
ALTER TABLE audit.log ADD COLUMN chain_seq bigint;

ALTER TABLE audit.log DISABLE TRIGGER audit_no_update;
WITH RECURSIVE walk AS (
  SELECT l.id, l.hash, 1::bigint AS seq FROM audit.log l WHERE l.prev_hash = '\x00'::bytea
    AND l.id = (SELECT min(id) FROM audit.log WHERE prev_hash = '\x00'::bytea)
  UNION ALL
  SELECT n.id, n.hash, w.seq + 1 FROM walk w
    JOIN LATERAL (SELECT x.id, x.hash FROM audit.log x WHERE x.prev_hash = w.hash ORDER BY x.id LIMIT 1) n ON true
)
UPDATE audit.log l SET chain_seq = w.seq FROM walk w WHERE l.id = w.id;
ALTER TABLE audit.log ENABLE TRIGGER audit_no_update;

CREATE UNIQUE INDEX audit_log_chain_seq_key ON audit.log (chain_seq);

CREATE OR REPLACE FUNCTION audit.compute_chain() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  last_hash bytea;
  last_seq bigint;
BEGIN
  -- serialise inserts so the chain is linear; the ORDER is taken under the lock (L113), not from the id
  PERFORM pg_advisory_xact_lock(hashtext('audit.log.chain'));
  SELECT l.hash, l.chain_seq INTO last_hash, last_seq FROM audit.log l WHERE l.chain_seq IS NOT NULL ORDER BY l.chain_seq DESC LIMIT 1;
  NEW.prev_hash := COALESCE(last_hash, '\x00'::bytea);
  NEW.chain_seq := COALESCE(last_seq, 0) + 1;
  NEW.hash := sha256(
    NEW.prev_hash || convert_to(NEW.actor || '|' || NEW.event_type || '|' || NEW.meta::text || '|' || NEW.at::text, 'UTF8')
  );
  RETURN NEW;
END $$;

-- verify_chain(): returns the id of the first broken entry in CHAIN order, or NULL if intact. A row with no chain
-- position (never reached by the links) comes last and is reported.
CREATE OR REPLACE FUNCTION audit.verify_chain() RETURNS bigint
LANGUAGE plpgsql STABLE AS $$
DECLARE
  r RECORD;
  expected_prev bytea := '\x00'::bytea;
  expected_seq bigint := 1;
BEGIN
  FOR r IN SELECT * FROM audit.log ORDER BY chain_seq NULLS LAST, id LOOP
    IF r.chain_seq IS DISTINCT FROM expected_seq THEN RETURN r.id; END IF;
    IF r.prev_hash <> expected_prev THEN RETURN r.id; END IF;
    IF r.hash <> sha256(r.prev_hash || convert_to(r.actor || '|' || r.event_type || '|' || r.meta::text || '|' || r.at::text, 'UTF8'))
      THEN RETURN r.id; END IF;
    expected_prev := r.hash;
    expected_seq := expected_seq + 1;
  END LOOP;
  RETURN NULL;
END $$;
