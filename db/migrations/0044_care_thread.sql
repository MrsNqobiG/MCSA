-- #44 / A1-13 (AMENDMENT_02 item 11) — the care thread. A man's own consented Tier-1 "I'm not safe"
-- opens a thread at once (clinical, the most protected path, Data-Lifecycle type 6). The claiming
-- expert (the ticket's LIVE claimed_by, so lease and backup are reused for free) reads and answers it.
-- Staff never INITIATE a thread (F-008: staff_never_initiates); it exists only because HE raised the request.
--
-- Message bodies are field-level AES-256-GCM, APP-SIDE (seal(), purpose 'care.message.content', rowRef = the
-- message id). The key never touches the database. sender_ref is a pseudonymous uuid with NO foreign key to
-- operational (store separability), exactly as crisis_tickets.raised_by / claimed_by.
--
-- Deletion (s24): ON DELETE CASCADE from the ticket, so care_messages go when the ticket is deleted in the
-- rights.ts cascade (as ticket_events do). Retention duration is OPEN (clinician + lawyer): config/retention.v0.json
-- perTypeRetention.care is null, never invented here.
-- Rollback: DROP TABLE clinical.care_messages.
CREATE TABLE clinical.care_messages (
  id uuid PRIMARY KEY,                  -- generated APP-SIDE so the body can be sealed to it before insert
  ticket_id uuid NOT NULL REFERENCES clinical.crisis_tickets(id) ON DELETE CASCADE,
  sender_role text NOT NULL CHECK (sender_role IN ('member','expert')),
  sender_ref uuid NOT NULL,             -- pseudonymous, no FK (the man's or the expert's account uuid)
  body_enc bytea NOT NULL,              -- AES-256-GCM(MCS2), app-side key; never plaintext
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz,
  client_ref uuid,                      -- optional one-time uuid from the sender: the same ref twice is one message (as L91's tickets)
  -- provenance (CLAUDE.md §2)
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX care_messages_ticket_idx ON clinical.care_messages (ticket_id, created_at);
CREATE UNIQUE INDEX care_messages_client_ref_idx ON clinical.care_messages (client_ref) WHERE client_ref IS NOT NULL;
