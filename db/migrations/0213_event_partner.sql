-- N122, N12 (F423): the community partner who runs an event, so his talks show on his page. OPERATIONAL store. Only the link is kept here: his name is
-- read from his listing each time, so it follows a change, and it is gone from the event when his listing or his account goes.
-- Rollback: DROP INDEX operational.events_partner; ALTER TABLE operational.events DROP COLUMN partner_id;
ALTER TABLE operational.events ADD COLUMN partner_id uuid REFERENCES operational.partners(id) ON DELETE SET NULL;
CREATE INDEX events_partner ON operational.events (partner_id, starts_at) WHERE partner_id IS NOT NULL;
