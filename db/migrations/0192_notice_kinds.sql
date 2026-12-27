-- N32 (L1116, 27 Dec 2026): the kinds of notification a man switched off (config/notification-kinds.v0.json). OPERATIONAL store.
-- Empty until he switches one off. Goes with his account. Staff decisions, bookings and anything waiting for his answer are not kinds.
-- Rollback: ALTER TABLE operational.profiles DROP COLUMN notices_off;
ALTER TABLE operational.profiles ADD COLUMN notices_off text[] NOT NULL DEFAULT '{}' CHECK (cardinality(notices_off) <= 10);
