-- F245 (26 Dec 2026): PR-36, N120, PR-37, AD-10 the lessons a professional writes, the second look, and publishing. OPERATIONAL store.
-- Content and authorship only: nothing about any man. Rollback: DROP TABLE operational.pro_lesson_looks, operational.pro_lessons;
CREATE TABLE operational.pro_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (length(title) BETWEEN 1 AND 80),
  body text NOT NULL DEFAULT '' CHECK (length(body) <= 6000),
  sources text NOT NULL DEFAULT '' CHECK (length(sources) <= 1500),
  goals text[] NOT NULL DEFAULT '{}' CHECK (cardinality(goals) <= 3), -- N120: what a man can start a Plan from
  sensitive boolean NOT NULL DEFAULT false, -- anger, alcohol, debt: never published before a clinician has looked
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'waiting', 'returned', 'approved', 'live')),
  version int NOT NULL DEFAULT 1, -- goes up with every change of the words, so a yes is for the words that were read
  signed_at timestamptz,
  live_at timestamptz,
  source text NOT NULL DEFAULT 'expert',
  captured_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (status IN ('draft', 'returned') OR signed_at IS NOT NULL),
  CHECK (status <> 'live' OR (live_at IS NOT NULL AND NOT sensitive))
);
CREATE INDEX pro_lessons_author ON operational.pro_lessons (author_id, updated_at DESC);
CREATE INDEX pro_lessons_status ON operational.pro_lessons (status, updated_at);
CREATE TABLE operational.pro_lesson_looks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES operational.pro_lessons(id) ON DELETE CASCADE,
  version int NOT NULL,
  looked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  as_role text NOT NULL CHECK (as_role IN ('expert', 'admin')),
  said text NOT NULL CHECK (said IN ('approved', 'returned', 'published')),
  note text NOT NULL DEFAULT '' CHECK (length(note) <= 1000),
  source text NOT NULL DEFAULT 'staff',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (said <> 'returned' OR length(note) > 0)
);
CREATE INDEX pro_lesson_looks_lesson ON operational.pro_lesson_looks (lesson_id, captured_at);
REVOKE UPDATE, DELETE ON operational.pro_lesson_looks FROM mcsa_op_role;
