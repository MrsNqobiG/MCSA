-- F203 (25 Dec 2026): GM-48, PR-53, X-42 the staff huddles: what the people who serve write to each other. OPERATIONAL store. Never about a man by name.
-- When words come down they are erased, not hidden: the reason is usually that they point to a man. How long they are kept is OPEN.
-- A skip is his own: nobody else is ever shown who skipped a month or who answered none (operator, 26 Oct).
-- Rollback: DROP TABLE operational.staff_huddle_skips, operational.staff_huddle_words;
CREATE TABLE operational.staff_huddle_words (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  huddle text NOT NULL CHECK (huddle IN ('moderators', 'grootmen', 'pros', 'all')),
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  body text CHECK (char_length(body) BETWEEN 1 AND 1000), -- null once taken down
  round_month date CHECK (round_month IS NULL OR (huddle <> 'all' AND extract(day FROM round_month) = 1)),
  client_ref uuid,
  taken_down text CHECK (taken_down IN ('self', 'other')),
  source text NOT NULL DEFAULT 'staff', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((body IS NULL) = (taken_down IS NOT NULL)),
  UNIQUE (account_id, client_ref)
);
CREATE INDEX staff_huddle_words_page ON operational.staff_huddle_words (huddle, captured_at DESC, id DESC);
CREATE TABLE operational.staff_huddle_skips (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  huddle text NOT NULL CHECK (huddle IN ('moderators', 'grootmen', 'pros')), month date NOT NULL,
  source text NOT NULL DEFAULT 'staff', captured_at timestamptz NOT NULL DEFAULT now(), derived_from text, pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, huddle, month)
);
