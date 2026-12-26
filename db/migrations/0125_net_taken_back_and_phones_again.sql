-- Second reading of the crisis review fixes (26 Dec 2026).
-- taken_back_at: he took his own request back. A row that a block hid has none, so his download never blames him for it, or hints at a block.
ALTER TABLE operational.net_members ADD COLUMN taken_back_at timestamptz;
-- phones_again_at: a waiting request below Tier 1 whose alert no phone took is tried again then (Tier 1 has its own ladder). NULL = nothing to try.
ALTER TABLE clinical.crisis_tickets ADD COLUMN phones_again_at timestamptz;
CREATE INDEX crisis_tickets_phones_again ON clinical.crisis_tickets (phones_again_at) WHERE phones_again_at IS NOT NULL;
-- Rollback: ALTER TABLE operational.net_members DROP COLUMN taken_back_at; ALTER TABLE clinical.crisis_tickets DROP COLUMN phones_again_at;
