-- ST5 (staff-trust addendum v1) — claim leases. A claimed Tier-1 ticket carries lease_until; a
-- progress event from the expert holding it (first contact made, or "still with him") renews it; a
-- lapsed lease returns the ticket to the fallback state so the backup roster is alerted exactly as
-- for an unclaimed ticket. The lease length is config (claimLeaseSeconds, CLINICIAN-UNSIGNED), never
-- schema. Rollback: DROP COLUMN lease_until and restore the previous ticket_events kind list.
ALTER TABLE clinical.crisis_tickets ADD COLUMN lease_until timestamptz;
CREATE INDEX crisis_tickets_lease_idx ON clinical.crisis_tickets (lease_until) WHERE status = 'claimed';

ALTER TABLE clinical.ticket_events DROP CONSTRAINT IF EXISTS ticket_events_kind_check;
ALTER TABLE clinical.ticket_events ADD CONSTRAINT ticket_events_kind_check
  CHECK (kind IN ('created','presorted','broadcast','claimed','timeout','fallback','decrypted','closed','progress','lease_lapsed'));
