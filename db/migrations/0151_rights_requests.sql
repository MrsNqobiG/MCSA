-- F239 (26 Dec 2026): N65 the queue of data requests that came in outside the app. OPERATIONAL store.
-- A request record only: no name, no number, no address and no link to an account. Words are scrambled in the app before they come here.
-- Nothing here deletes or hands out data. Rollback: DROP TABLE operational.rights_steps, operational.rights_requests;
CREATE TABLE operational.rights_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref text NOT NULL UNIQUE CHECK (ref ~ '^[A-Z2-9]{6}$'),
  kind text NOT NULL CHECK (kind IN ('copy', 'correct', 'delete', 'stop')),
  came_by text NOT NULL CHECK (came_by IN ('contact', 'email', 'letter', 'person')),
  came_on date NOT NULL,
  opened_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  taken_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  outcome text CHECK (outcome IN ('done', 'refused', 'not_proved', 'taken_back')),
  closed_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (closed_at IS NULL))
);
CREATE INDEX rights_open ON operational.rights_requests (came_on) WHERE closed_at IS NULL;
CREATE TABLE operational.rights_steps (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id uuid NOT NULL REFERENCES operational.rights_requests(id) ON DELETE CASCADE,
  at timestamptz NOT NULL DEFAULT now(),
  by_id uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  kind text NOT NULL CHECK (kind IN ('opened', 'taken', 'note', 'closed', 'reopened')),
  words_enc bytea,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX rights_steps_of ON operational.rights_steps (request_id, id);
REVOKE DELETE ON operational.rights_requests FROM mcsa_op_role;
REVOKE UPDATE, DELETE ON operational.rights_steps FROM mcsa_op_role;
