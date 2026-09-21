-- Four stores + one (CLAUDE.md §2): schema-per-store, group-role-per-store.
-- A credential for one store must be UNABLE to read another — enforced here, proven
-- by scripts/audit/store-isolation.mjs against a live database.
-- No extensions needed: sha256() and gen_random_uuid() are PostgreSQL built-ins (pg_catalog),
-- so store roles never need access to the public schema.

CREATE SCHEMA operational;
CREATE SCHEMA clinical;
CREATE SCHEMA analytics;
CREATE SCHEMA audit;
CREATE SCHEMA channel;

-- Group roles (NOLOGIN). Login users are created by tools/provision-db.mjs and
-- GRANTed exactly one of these.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcsa_op_role') THEN CREATE ROLE mcsa_op_role NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcsa_cl_role') THEN CREATE ROLE mcsa_cl_role NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcsa_an_role') THEN CREATE ROLE mcsa_an_role NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcsa_au_role') THEN CREATE ROLE mcsa_au_role NOLOGIN; END IF;
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mcsa_ch_role') THEN CREATE ROLE mcsa_ch_role NOLOGIN; END IF;
END $$;

-- Deny-by-default: strip PUBLIC everywhere, then grant each role ONLY its own schema.
REVOKE ALL ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA operational, clinical, analytics, audit, channel FROM PUBLIC;

GRANT USAGE ON SCHEMA operational TO mcsa_op_role;
GRANT USAGE ON SCHEMA clinical    TO mcsa_cl_role;
GRANT USAGE ON SCHEMA analytics   TO mcsa_an_role;
GRANT USAGE ON SCHEMA audit       TO mcsa_au_role;
GRANT USAGE ON SCHEMA channel     TO mcsa_ch_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA operational GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mcsa_op_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA operational GRANT USAGE ON SEQUENCES TO mcsa_op_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA clinical    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mcsa_cl_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA clinical    GRANT USAGE ON SEQUENCES TO mcsa_cl_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA analytics   GRANT SELECT, INSERT ON TABLES TO mcsa_an_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA analytics   GRANT USAGE ON SEQUENCES TO mcsa_an_role;
-- audit is append-only at the grant level: INSERT + SELECT, never UPDATE/DELETE
ALTER DEFAULT PRIVILEGES IN SCHEMA audit       GRANT SELECT, INSERT ON TABLES TO mcsa_au_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA audit       GRANT USAGE ON SEQUENCES TO mcsa_au_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA channel     GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO mcsa_ch_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA channel     GRANT USAGE ON SEQUENCES TO mcsa_ch_role;
