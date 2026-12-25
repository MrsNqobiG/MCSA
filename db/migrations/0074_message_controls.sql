-- F18 (full build, 22 Dec 2026): MS-06..MS-09, MS-25 — change or delete a message, delivered and read marks, and taking a
-- conversation out of his own inbox. Operator: "delete any time; short edit window; edit history staff-only"; "read receipts
-- on by default, two-way"; 7 Nov: Sent, Delivered, Read.
--   edited_at     shows "Edited"
--   deleted_at    gone for both; the words are wiped at once and "Message deleted" stands in their place
--                 ⟦LAWYER: retention is OPEN; nothing is held back for a report, because moderators cannot read messages⟧
--   delivered_at  his phone fetched his inbox or the conversation after it was sent
--   read_shown    he had read receipts ON when he read it: one read while they were off stays private for good
--   dm_edits      the words before each edit: his own (s23 export). Kept for staff moderators by the operator's rule, but no
--                 staff page reads it: moderators cannot open private messages today
--   dm_removed    he took the conversation out of his inbox: he sees only what came after; the other man keeps his copy
--   message_settings  his read-receipts switch; No row: on
-- Rollback: DROP TABLE operational.dm_edits, operational.dm_removed, operational.message_settings; DELETE FROM operational.dm_messages WHERE deleted_at IS NOT NULL;
--           ALTER TABLE operational.dm_messages DROP COLUMN edited_at, DROP COLUMN deleted_at, DROP COLUMN delivered_at, DROP COLUMN read_shown, ADD CONSTRAINT dm_messages_body_check CHECK (length(body) BETWEEN 1 AND 2000);
ALTER TABLE operational.dm_messages
  ADD COLUMN edited_at timestamptz,
  ADD COLUMN deleted_at timestamptz,
  ADD COLUMN delivered_at timestamptz,
  ADD COLUMN read_shown boolean NOT NULL DEFAULT false,
  DROP CONSTRAINT dm_messages_body_check,
  ADD CONSTRAINT dm_messages_body_check CHECK (CASE WHEN deleted_at IS NULL THEN length(body) BETWEEN 1 AND 2000 ELSE body = '' END);
CREATE INDEX dm_messages_undelivered_idx ON operational.dm_messages (thread_id) WHERE delivered_at IS NULL;

CREATE TABLE operational.dm_edits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES operational.dm_messages(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  old_body text NOT NULL,
  edited_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX dm_edits_message_idx ON operational.dm_edits (message_id);
CREATE INDEX dm_edits_account_idx ON operational.dm_edits (account_id);

CREATE TABLE operational.dm_removed (
  thread_id uuid NOT NULL REFERENCES operational.dm_threads(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  removed_at timestamptz NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (thread_id, account_id)
);
CREATE INDEX dm_removed_account_idx ON operational.dm_removed (account_id);

CREATE TABLE operational.message_settings (
  account_id uuid PRIMARY KEY REFERENCES operational.accounts(id) ON DELETE CASCADE,
  read_receipts boolean NOT NULL DEFAULT true,
  changed_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
