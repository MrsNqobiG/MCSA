-- L945 (27 Dec 2026): the monitor asks for the last quarter or half hour of phone reports every 30 seconds, and this table only grows.
-- Without an index each of those reads goes through all of it. One index, nothing else changes.
-- Rollback: DROP INDEX analytics.events_event_at_idx;
CREATE INDEX events_event_at_idx ON analytics.events (event, at);
