-- F155 (full build, 25 Dec 2026): N28 and ST-18, a man shares his real name and area with one professional he has booked
-- (operator, 25 Dec: "Build it that way"). OPERATIONAL store, the only one where real identity may live. One sealed value
-- (AES-256-GCM, bound to this row); no phone number, no emergency contact. One copy for each man and professional.
-- It cannot outlive his booking: when the last live one is cancelled or declined, the database itself takes the copy away.
-- Gone with either account.
-- Rollback: DROP TRIGGER bookings_end_shared_details ON operational.bookings; DROP FUNCTION operational.end_shared_details();
--           DROP TABLE operational.shared_details;
CREATE TABLE operational.shared_details (
  id uuid PRIMARY KEY,
  member_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  expert_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  details_enc bytea NOT NULL CHECK (octet_length(details_enc) <= 2048),
  shared_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (member_account_id, expert_account_id),
  CHECK (member_account_id <> expert_account_id)
);
CREATE INDEX shared_details_expert ON operational.shared_details (expert_account_id);

CREATE FUNCTION operational.end_shared_details() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM operational.shared_details d
   WHERE d.member_account_id = NEW.member_account_id AND d.expert_account_id = NEW.expert_account_id
     AND NOT EXISTS (SELECT 1 FROM operational.bookings b WHERE b.member_account_id = NEW.member_account_id
                        AND b.expert_account_id = NEW.expert_account_id AND b.status IN ('requested', 'confirmed'));
  RETURN NULL;
END $$;
CREATE TRIGGER bookings_end_shared_details AFTER UPDATE OF status ON operational.bookings
  FOR EACH ROW WHEN (NEW.status IN ('cancelled', 'declined')) EXECUTE FUNCTION operational.end_shared_details();
