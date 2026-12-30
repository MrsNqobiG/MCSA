-- L945 (27 Dec 2026): the monitor asks for the last quarter or half hour of phone reports every 30 seconds, and this table only grows.
-- Without an index each of those reads goes through all of it. One index, nothing else changes.
-- Rollback: DROP INDEX analytics.events_event_at_idx;
CREATE INDEX events_event_at_idx ON analytics.events (event, at);
-- The same table: the app's own role only ever writes here. The number and the source of a row say in which order it came in, and so about when
-- a stuck request was reported. This narrows it, no more: whoever can read the table (this role and the monitor's: event, props, at) gets the rows
-- in the order they came, and by watching it can work out about when.
-- Rollback of this part: GRANT SELECT ON analytics.events TO mcsa_an_role;
REVOKE SELECT ON analytics.events FROM mcsa_an_role;
GRANT SELECT (at, event, props) ON analytics.events TO mcsa_an_role;
