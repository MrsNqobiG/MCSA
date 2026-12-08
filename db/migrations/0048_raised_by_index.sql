-- L402 gate 8 (finding #45): the admin's unreachable list (raised_by IS NULL, not closed) runs on every load, and the
-- deletion purge reads his tickets by raised_by up to five times per account (two passes of up to four statements).
-- No index covered raised_by. One partial index for the open anonymous ones, one for a man's own tickets. No data change.
-- Rollback: DROP INDEX clinical.crisis_tickets_raised_by; DROP INDEX clinical.crisis_tickets_anon_open;
CREATE INDEX crisis_tickets_raised_by ON clinical.crisis_tickets (raised_by) WHERE raised_by IS NOT NULL;
CREATE INDEX crisis_tickets_anon_open ON clinical.crisis_tickets (created_at DESC) WHERE raised_by IS NULL AND status <> 'closed';
