-- HP-06 / PR-12 (operator, 19 Oct): "Someone from MCSA would like to check in. Open to it?", sent by the professional holding a worry.
-- One question per case (0056), so it lives on the case. ask_id is the only id his side ever sees: the case's own id stays with staff.
-- ticket_id = the private thread his yes opened (clinical.crisis_tickets, derived_from 'check_in_ask'). No foreign key: either may be deleted first.
-- Rollback: DROP INDEX operational.consent_check_in_yes_idx; ALTER TABLE clinical.worries DROP COLUMN ask_id, DROP COLUMN asked_at,
--   DROP COLUMN seen_at, DROP COLUMN answer, DROP COLUMN answered_at, DROP COLUMN ticket_id;
ALTER TABLE clinical.worries
  ADD COLUMN ask_id uuid UNIQUE,
  ADD COLUMN asked_at timestamptz,
  ADD COLUMN seen_at timestamptz,
  ADD COLUMN answer text CHECK (answer IN ('yes', 'no')),
  ADD COLUMN answered_at timestamptz,
  ADD COLUMN ticket_id uuid,
  ADD CHECK ((ask_id IS NULL) = (asked_at IS NULL)),
  ADD CHECK (asked_at IS NOT NULL OR (seen_at IS NULL AND answer IS NULL)),
  ADD CHECK ((answer IS NULL) = (answered_at IS NULL)),
  ADD CHECK ((answer IS NOT DISTINCT FROM 'yes') = (ticket_id IS NOT NULL));

-- his yes is one consent record per question, however often it is sent (as 0030 for a help request)
CREATE UNIQUE INDEX consent_check_in_yes_idx ON operational.consent_records (account_id, purpose, derived_from)
  WHERE purpose = 'check_in_yes' AND derived_from IS NOT NULL;
