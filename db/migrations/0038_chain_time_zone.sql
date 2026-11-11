-- L366 (security review F6, 11 Nov; operator 11 Nov: "recommend and assume my agreement"). The chain hashes at::text,
-- which Postgres renders in the SESSION's TimeZone; a writer or checker with another setting (psql, a tool with PGTZ)
-- produced or saw different text, so an intact chain could read as BROKEN. The hashing function, the check and a new
-- export helper now carry their own TimeZone and DateStyle.
-- Which zone: the one THIS migration's session has, i.e. the database's default that the app's sessions have hashed
-- under all along, so every row already chained still verifies. Recorded in BUILD_LEDGER L366: a database whose chain
-- was written under a different default must run this migration with that zone (PGTZ) or its old rows read as broken.
-- DateStyle 'ISO' fixes the output form (the second part of DateStyle affects input only).
-- Claimed as "WS6: migration 0038" in mcsa-sA-status.txt.
-- Rollback: ALTER FUNCTION audit.compute_chain() RESET ALL; ALTER FUNCTION audit.verify_chain() RESET ALL;
--           DROP FUNCTION audit.chain_at_text(timestamptz);
CREATE OR REPLACE FUNCTION audit.chain_at_text(t timestamptz) RETURNS text
LANGUAGE sql STABLE AS $$ SELECT t::text $$;

DO $$
DECLARE tz text := current_setting('TimeZone');
DECLARE before_break bigint := audit.verify_chain();
BEGIN
  EXECUTE format('ALTER FUNCTION audit.compute_chain() SET TimeZone = %L', tz);
  EXECUTE format('ALTER FUNCTION audit.verify_chain() SET TimeZone = %L', tz);
  EXECUTE format('ALTER FUNCTION audit.chain_at_text(timestamptz) SET TimeZone = %L', tz);
  -- L366 review: if this session's zone is not the one the chain was written under, the pin would make every old row
  -- read as broken. Then stop here (the whole migration rolls back): run it again with that zone (PGTZ).
  IF before_break IS NULL AND audit.verify_chain() IS NOT NULL THEN
    RAISE EXCEPTION 'pinning the audit chain to % would break rows already chained: run this migration with the zone the chain was written under', tz;
  END IF;
END $$;
ALTER FUNCTION audit.compute_chain() SET DateStyle = 'ISO';
ALTER FUNCTION audit.verify_chain() SET DateStyle = 'ISO';
ALTER FUNCTION audit.chain_at_text(timestamptz) SET DateStyle = 'ISO';
