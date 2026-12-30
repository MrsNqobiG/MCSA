-- F192 (25 Dec 2026): AD-04 the record of when an admin opened the distress queue, or somebody read a ticket during a lockdown. OPERATIONAL store.
-- The uses themselves stay in the audit log, which nobody can change; here is only who has been told, and which uses another admin has looked at.
-- upto / told_to: the id of an audit entry, by value (no link between stores). Rollback: DROP TABLE operational.break_glass_reviews, operational.break_glass_told;
CREATE TABLE operational.break_glass_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('distress_queue', 'lockdown')),
  upto bigint NOT NULL,
  uses int NOT NULL CHECK (uses > 0),
  note text NOT NULL CHECK (length(note) BETWEEN 1 AND 300),
  reviewed_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (reviewed_by IS NULL OR reviewed_by <> actor_id),
  UNIQUE (actor_id, kind, upto)
);
CREATE TABLE operational.break_glass_told (
  actor_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('distress_queue', 'lockdown')),
  told_to bigint NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (actor_id, kind)
);
