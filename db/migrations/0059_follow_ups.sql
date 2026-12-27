-- PR-16, PR-17: which of a professional's messages was the one gentle message after a silence, or the first one the morning after.
-- NULL = an ordinary message. Nothing sends these by itself.
-- Rollback: ALTER TABLE clinical.care_messages DROP COLUMN kind;
ALTER TABLE clinical.care_messages
  ADD COLUMN kind text CHECK (kind IN ('gentle', 'morning')),
  ADD CHECK (kind IS NULL OR sender_role = 'expert');
