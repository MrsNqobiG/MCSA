-- F386 (28 Dec 2026): N110. A private message can carry a professional's card: 'pro:<handle>', the name men already see. Posts and crews can't.
-- Rollback: UPDATE operational.dm_messages SET card = NULL WHERE card LIKE 'pro:%'; ALTER TABLE operational.dm_messages DROP CONSTRAINT dm_messages_card_check; ALTER TABLE operational.dm_messages ADD CONSTRAINT dm_messages_card_check CHECK (card ~ '^(help|tool:[a-z0-9-]{1,40})$');
ALTER TABLE operational.dm_messages DROP CONSTRAINT dm_messages_card_check;
ALTER TABLE operational.dm_messages ADD CONSTRAINT dm_messages_card_check CHECK (card ~ '^(help|tool:[a-z0-9-]{1,40}|pro:[A-Za-z0-9_]{3,24})$');
