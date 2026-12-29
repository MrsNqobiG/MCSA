-- F434 (GM-33, GM-44): a man whose grootman role a person ended asks once for a second look; an admin who did not end it answers, with a reason.
-- OPERATIONAL store. A row for each time his role was ended (ended_at is that ending's own time), kept after the role is given back so that he can
-- still read the answer. His words and the reason are encrypted, never in a log, and in his own data copy. Goes with his account.
-- How long it is kept is OPEN (lawyer).
-- Rollback: DROP TABLE operational.grootman_looks;
CREATE TABLE operational.grootman_looks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  grootman_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  ended_at timestamptz NOT NULL,
  words_enc bytea NOT NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('stays', 'changes')),
  reason_enc bytea,
  answered_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (grootman_id, ended_at),
  CHECK (answered_by IS DISTINCT FROM grootman_id),
  CHECK ((outcome IS NULL) = (reason_enc IS NULL) AND (outcome IS NULL) = (answered_at IS NULL))
);
