-- F246 (26 Dec 2026): PR-39 a professional proposes a live talk; an admin gives it a time and a link. OPERATIONAL store. Nothing about any man.
-- Rollback: ALTER TABLE operational.events DROP COLUMN talk_id; DROP TABLE operational.pro_talks;
CREATE TABLE operational.pro_talks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(title) BETWEEN 3 AND 80), -- as long as an event's
  about text NOT NULL CHECK (char_length(about) BETWEEN 10 AND 800),
  starts_at timestamptz NOT NULL,
  minutes int NOT NULL CHECK (minutes BETWEEN 15 AND 180),
  kind text NOT NULL CHECK (kind IN ('audio', 'video')),
  words_plan text NOT NULL CHECK (char_length(words_plan) BETWEEN 3 AND 300), -- how a man who can't hear follows it
  questions boolean NOT NULL, -- men may ask, through a moderator
  may_record boolean NOT NULL,
  status text NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'scheduled', 'returned')),
  note text CHECK (char_length(note) BETWEEN 1 AND 1000),
  source text NOT NULL DEFAULT 'expert',
  captured_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (status <> 'returned' OR note IS NOT NULL)
);
CREATE INDEX pro_talks_author ON operational.pro_talks (author_id, starts_at DESC);
CREATE INDEX pro_talks_waiting ON operational.pro_talks (updated_at) WHERE status = 'proposed';
-- the event men see; it goes when his account goes, so his name does not stay behind on it
ALTER TABLE operational.events ADD COLUMN talk_id uuid UNIQUE REFERENCES operational.pro_talks(id) ON DELETE CASCADE;
