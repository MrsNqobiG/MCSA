-- F19 (full build, 22 Dec 2026): MS-12 Mute, and ST-06's "Show my counts on new posts" (operator, 25 Oct: counts hidden by
-- default). A mute is one man's own quiet: no notices from the other man, and his posts and replies stay out of the lists. It
-- never stops the other man doing anything, and he is never told (s23: it is in the muter's data copy only).
-- Rollback: DROP TABLE operational.mutes; ALTER TABLE operational.message_settings DROP COLUMN show_counts;
CREATE TABLE operational.mutes (
  muter_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  muted_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (muter_id, muted_id),
  CHECK (muter_id <> muted_id)
);
CREATE INDEX mutes_muted_idx ON operational.mutes (muted_id);
ALTER TABLE operational.message_settings
  ADD COLUMN show_counts boolean NOT NULL DEFAULT false;
