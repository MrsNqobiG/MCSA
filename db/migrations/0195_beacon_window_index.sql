-- L945 (27 Dec 2026): the monitor asks for the last quarter or half hour of phone reports every 30 seconds, and this table only grows.
-- Without an index each of those reads goes through all of it. One index, nothing else changes.
-- Rollback: DROP INDEX analytics.events_event_at_idx;
CREATE INDEX events_event_at_idx ON analytics.events (event, at);
-- The same table: the app's own role only ever writes here. Reading whole rows would also show in which order they came in, and so about when a
-- stuck request was reported, which its rounded time and random number are there to hide. The owner of the database can still see it.
-- Rollback of this part: GRANT SELECT ON analytics.events TO mcsa_an_role;
REVOKE SELECT ON analytics.events FROM mcsa_an_role;
GRANT SELECT (at, event, props) ON analytics.events TO mcsa_an_role;
