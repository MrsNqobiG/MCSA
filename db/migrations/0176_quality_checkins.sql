-- F358 (27 Dec 2026): PR-44, a quality check-in. An admin asks a professional how it goes, in the admin's own words; he answers once. OPERATIONAL store, both
-- texts encrypted (AES-256-GCM, as report_accounts). It changes nothing about him. Rollback: DROP TABLE operational.quality_checkins;
CREATE TABLE operational.quality_checkins (
  id uuid PRIMARY KEY,                         -- made when the form was opened: a second press is the same one
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  asked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  ask_enc bytea NOT NULL,
  answer_enc bytea,
  answered_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (asked_by <> account_id),
  CHECK ((answer_enc IS NULL) = (answered_at IS NULL))
);
CREATE UNIQUE INDEX quality_checkins_one_open ON operational.quality_checkins (account_id) WHERE answered_at IS NULL;
CREATE INDEX quality_checkins_his ON operational.quality_checkins (account_id, asked_at DESC);
CREATE INDEX quality_checkins_asker ON operational.quality_checkins (asked_by) WHERE asked_by IS NOT NULL;
