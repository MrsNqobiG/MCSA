-- F38 (full build, 22 Dec 2026): ST-27 Contact us. OPERATIONAL store. A man writes to the team; an admin reads and answers in the app.
-- What both write is encrypted. Deleted when he deletes it, and with his account. How long it is kept otherwise is OPEN (lawyer).
-- Not a crisis path: nothing here is watched live, and the page says so with the help route first.
-- Rollback: DROP TABLE operational.contact_notes;
CREATE TABLE operational.contact_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  client_ref uuid NOT NULL, -- the page's own reference, so a note sent again after a lost answer counts once
  topic text NOT NULL CHECK (topic IN ('broken', 'person', 'idea', 'other')),
  body_enc bytea NOT NULL,
  answer_enc bytea,
  answered_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (account_id, client_ref),
  CHECK ((answer_enc IS NULL) = (answered_at IS NULL))
);
CREATE INDEX contact_notes_open ON operational.contact_notes (captured_at) WHERE answered_at IS NULL;
