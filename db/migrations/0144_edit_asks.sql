-- F227 (25 Dec 2026): PR-31, PR-32, MD-16 a professional asks for the earlier versions of a post, and a moderator sends them or says no. OPERATIONAL store.
-- The versions are never copied: this row only says that he may read them where they already are, up to the last one the moderator saw, until `ends_at`.
-- Rollback: DROP TABLE operational.edit_asks;
CREATE TABLE operational.edit_asks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  reason_enc bytea NOT NULL,
  asked_at timestamptz NOT NULL DEFAULT now(),
  outcome text CHECK (outcome IN ('sent', 'refused')),
  decided_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  decided_at timestamptz,
  note_enc bytea,
  up_to timestamptz,
  ends_at timestamptz,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((outcome IS NULL) = (decided_at IS NULL) AND (outcome IS NULL) = (note_enc IS NULL)),
  CHECK ((outcome IS NOT DISTINCT FROM 'sent') = (up_to IS NOT NULL AND ends_at IS NOT NULL))
);
CREATE UNIQUE INDEX edit_asks_one_waiting ON operational.edit_asks (account_id, post_id) WHERE outcome IS NULL;
CREATE INDEX edit_asks_post ON operational.edit_asks (post_id);
CREATE INDEX edit_asks_open ON operational.edit_asks (asked_at) WHERE outcome IS NULL;
