-- L100 — the Tier-1 alert outbox (Amendment 02 Phase 1 item 4; Master Plan §2.2 #7; pre-mortem A5). One row per
-- (ticket, recipient, step): the unique key IS the "exactly one alert per on-call expert per step" guarantee, whatever
-- number of servers run the worker. Steps (canonical 31 Oct, C-69): push → sms (still unclaimed) → escalate (clinical
-- lead and operator); 'backup' alerts the backup roster when a ticket falls back. Never an automated voice call.
-- Clinical store: it is keyed by the ticket. It holds ids, a step and a state — no content, no reason, no name; the
-- message text is a fixed neutral line composed by the worker and never stored. recipient is a pseudonymous account
-- uuid with no foreign key (store separability, as crisis_tickets.claimed_by).
-- Rollback: DROP TABLE clinical.alert_outbox;
CREATE TABLE clinical.alert_outbox (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  ticket_id uuid NOT NULL REFERENCES clinical.crisis_tickets(id) ON DELETE CASCADE,
  recipient uuid NOT NULL,
  step text NOT NULL CHECK (step IN ('push', 'sms', 'escalate', 'backup')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'cancelled')),
  attempts integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  sent_at timestamptz,
  UNIQUE (ticket_id, recipient, step)
);
CREATE INDEX alert_outbox_pending_idx ON clinical.alert_outbox (status, created_at) WHERE status = 'pending';
-- the monitor counts alerts still waiting (status and age only — never who or which ticket)
GRANT SELECT (status, created_at) ON clinical.alert_outbox TO mcsa_mon_role;
