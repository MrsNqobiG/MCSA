-- F12 (N116, N117, BM-07, BM-08): a brother from his crew backs a Plan. OPERATIONAL store. The Plan itself stays on his
-- phone; only the three things he agreed to send are here, the words field-encrypted, for the one man he picked.
-- His grootman's co-sign stays in goal_shares (0045). Cancelling deletes the row; so does either man leaving.
-- Rollback: DROP TABLE operational.plan_backers;
CREATE TABLE operational.plan_backers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  backer_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  plan_ref uuid NOT NULL, -- a random number his phone keeps with the Plan, so two Plans of one name are never mixed up
  title_enc bytea NOT NULL,
  step_enc bytea NOT NULL,
  days_showed_up integer NOT NULL CHECK (days_showed_up >= 0),
  agreed_at timestamptz NOT NULL DEFAULT now(),
  wording_version text NOT NULL,
  seen_at timestamptz,
  answer text CHECK (answer IN ('cosigned', 'tweak', 'declined')),
  tweak_enc bytea,
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (owner_id, plan_ref),
  CHECK (owner_id <> backer_id),
  CHECK ((answer IS NULL) = (answered_at IS NULL))
);
CREATE INDEX plan_backers_backer ON operational.plan_backers (backer_id, captured_at DESC);
