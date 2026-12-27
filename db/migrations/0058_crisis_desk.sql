-- PR-18 and PR-10: how a professional's part in a request ends (closed with an outcome, or handed to another professional who
-- accepts it), and what a reviewer decided about a distress item. Notes are sealed app-side to the row's own id.
-- Rollback: DROP TABLE clinical.ticket_notes; ALTER TABLE clinical.review_items DROP COLUMN outcome, DROP COLUMN outcome_note_enc,
--   DROP COLUMN follow_up_at, DROP COLUMN ticket_ref; then drop ticket_events_kind_check and add it back with the list in
--   0052_care_thread_closed.sql (first delete the rows whose kind is 'reopened' or 'handed_over').
ALTER TABLE clinical.ticket_events DROP CONSTRAINT IF EXISTS ticket_events_kind_check;
ALTER TABLE clinical.ticket_events ADD CONSTRAINT ticket_events_kind_check
  CHECK (kind IN ('created','presorted','broadcast','claimed','timeout','fallback','decrypted','closed','progress','lease_lapsed','thread_closed','thread_reopened','reopened','handed_over'));

CREATE TABLE clinical.ticket_notes (
  id uuid PRIMARY KEY,                  -- made app-side, so the note can be sealed to it before the insert
  ticket_id uuid NOT NULL REFERENCES clinical.crisis_tickets (id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('handover', 'close')),
  by_ref uuid NOT NULL,                 -- pseudonymous professional, no FK across stores
  to_ref uuid,
  outcome text,                         -- an id from config/crisis-desk.v0.json
  note_enc bytea NOT NULL,
  at timestamptz NOT NULL DEFAULT clock_timestamp(),
  answer text CHECK (answer IN ('accepted', 'declined', 'withdrawn')),
  answered_at timestamptz,
  source_system text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((kind = 'handover') = (to_ref IS NOT NULL)),
  CHECK ((kind = 'close') = (outcome IS NOT NULL)),
  CHECK (by_ref IS DISTINCT FROM to_ref),
  CHECK ((answer IS NULL) = (answered_at IS NULL)),
  CHECK (kind = 'handover' OR answer IS NULL)
);
CREATE INDEX ticket_notes_ticket_idx ON clinical.ticket_notes (ticket_id, at);
CREATE UNIQUE INDEX ticket_notes_one_offer ON clinical.ticket_notes (ticket_id) WHERE kind = 'handover' AND answer IS NULL;
CREATE INDEX ticket_notes_to_idx ON clinical.ticket_notes (to_ref) WHERE kind = 'handover' AND answer IS NULL;
CREATE INDEX ticket_notes_by_idx ON clinical.ticket_notes (by_ref, answered_at);

-- "Invite him to talk" goes to the on-call team the same way as a worry (0056), sent by staff
ALTER TABLE clinical.worry_reports DROP CONSTRAINT worry_reports_sent_as_check;
ALTER TABLE clinical.worry_reports ADD CONSTRAINT worry_reports_sent_as_check CHECK (sent_as IN ('brother', 'grootman', 'crew', 'staff'));

ALTER TABLE clinical.review_items
  ADD COLUMN outcome text CHECK (outcome IN ('professional', 'invite', 'refer', 'waiting', 'none')),
  ADD COLUMN outcome_note_enc bytea,
  ADD COLUMN follow_up_at timestamptz,
  ADD COLUMN ticket_ref uuid,           -- the request "Bring in a professional" opened; no FK: either may be deleted first
  ADD CHECK ((outcome IS NOT DISTINCT FROM 'waiting') = (follow_up_at IS NOT NULL)),
  ADD CHECK (outcome IS DISTINCT FROM 'none' OR outcome_note_enc IS NOT NULL);
