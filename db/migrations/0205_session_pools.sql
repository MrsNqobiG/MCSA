-- F384 (28 Dec 2026): HP-24, HP-25, SP-04. Which pool pays for a man's session, the general pool, and the list to wait for a free one. OPERATIONAL store.
-- A booking's payer is its own row, so nothing a professional or the sponsor desk reads carries it. When the booking goes, the row stays with no booking and no man, so the count stays right.
-- Rollback: DROP TRIGGER booking_funding_unused ON operational.bookings; DROP FUNCTION operational.forget_unused_funding(); DROP TABLE operational.session_waits, operational.booking_funding, operational.general_pool; ALTER TABLE operational.sponsors DROP COLUMN pool_set_at;
ALTER TABLE operational.sponsors ADD COLUMN pool_set_at timestamptz NOT NULL DEFAULT now();
-- one row at most. No row: no pool is set up, and no booking is ever refused for want of a paid session.
CREATE TABLE operational.general_pool (
  one boolean PRIMARY KEY DEFAULT true CHECK (one),
  sessions int NOT NULL CHECK (sessions BETWEEN 0 AND 100000),
  per_man int NOT NULL CHECK (per_man BETWEEN 1 AND 52),
  pool_set_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE operational.booking_funding (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid UNIQUE REFERENCES operational.bookings(id) ON DELETE SET NULL,
  sponsor_id uuid REFERENCES operational.sponsors(id) ON DELETE CASCADE, -- none: the general pool
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX booking_funding_pool ON operational.booking_funding (sponsor_id, captured_at);
CREATE TABLE operational.session_waits (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  told_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX session_waits_next ON operational.session_waits (captured_at) WHERE told_at IS NULL;
-- a booking that never became a session gives its place back even when the booking itself is deleted
CREATE FUNCTION operational.forget_unused_funding() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF NOT (OLD.status = 'confirmed' OR (OLD.status = 'requested' AND OLD.starts_at > now())) THEN
    DELETE FROM operational.booking_funding WHERE booking_id = OLD.id;
  END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER booking_funding_unused BEFORE DELETE ON operational.bookings FOR EACH ROW EXECUTE FUNCTION operational.forget_unused_funding();
