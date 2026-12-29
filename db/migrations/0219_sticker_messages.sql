-- F442 (A6 in a DM, A20): a sticker is a message of its own: its phrase in body, the mark 'sticker' in card. No new personal data.
-- Rollback: UPDATE operational.dm_messages SET card = NULL WHERE card = 'sticker'; ALTER TABLE operational.dm_messages DROP CONSTRAINT dm_messages_card_check; ALTER TABLE operational.dm_messages ADD CONSTRAINT dm_messages_card_check CHECK (card ~ '^(help|tool:[a-z0-9-]{1,40}|pro:[A-Za-z0-9_]{3,24})$');
ALTER TABLE operational.dm_messages DROP CONSTRAINT dm_messages_card_check;
ALTER TABLE operational.dm_messages ADD CONSTRAINT dm_messages_card_check CHECK (card ~ '^(help|sticker|tool:[a-z0-9-]{1,40}|pro:[A-Za-z0-9_]{3,24})$');
