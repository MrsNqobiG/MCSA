-- F21 (full build, 22 Dec 2026): HP-28 a booking can be moved in place, HP-27 a line in the app before a session he asked
-- to be reminded of, HP-29 "How was it?" (staff-only), HP-31 "asked once". No phone number and no reason for a session is stored.
-- An answer about a professional is counted once, in a closed group of ten men, as plain totals with no link to any man.
-- HP-31's answers: no name, no booking and no time at all, under a random id (analytics store). Known limit: somebody who holds
-- the whole database (not either store's own role) could still line up the order in which rows were written.
-- Rollback: DROP INDEX operational.bookings_due_idx; DROP TABLE analytics.first_groups, analytics.first_answers, operational.rating_groups, operational.asked_once, operational.booking_ratings; ALTER TABLE operational.bookings DROP COLUMN moved_at,
--   DROP COLUMN remind_day, DROP COLUMN remind_hour, DROP COLUMN reminded_day_at, DROP COLUMN reminded_hour_at;
ALTER TABLE operational.bookings
  ADD COLUMN moved_at timestamptz,
  ADD COLUMN remind_day boolean NOT NULL DEFAULT false,
  ADD COLUMN remind_hour boolean NOT NULL DEFAULT false,
  ADD COLUMN reminded_day_at timestamptz,
  ADD COLUMN reminded_hour_at timestamptz;
CREATE INDEX bookings_due_idx ON operational.bookings (starts_at) WHERE status = 'confirmed';
CREATE TABLE operational.booking_ratings (
  booking_id uuid PRIMARY KEY REFERENCES operational.bookings(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  expert_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  rating text CHECK (rating IN ('good', 'okay', 'not_good')),
  chips text[] NOT NULL DEFAULT '{}' CHECK (cardinality(chips) <= 6),
  counted boolean NOT NULL DEFAULT false, -- already in a closed group: changing or taking it back no longer moves a total. Taken back after that, the row stays with an empty rating, so he is never counted twice
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX booking_ratings_account_idx ON operational.booking_ratings (account_id);
CREATE INDEX booking_ratings_expert_idx ON operational.booking_ratings (expert_account_id);
CREATE TABLE operational.rating_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expert_account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  men int NOT NULL, good int NOT NULL, okay int NOT NULL, not_good int NOT NULL,
  chips jsonb NOT NULL DEFAULT '{}',
  source text NOT NULL DEFAULT 'sweep',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text DEFAULT 'operational.booking_ratings',
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX rating_groups_expert_idx ON operational.rating_groups (expert_account_id);
CREATE TABLE operational.asked_once (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  what text NOT NULL CHECK (what IN ('first_session')),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT date_trunc('month', now()), -- the month only: a moment could be matched to an answer
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, what)
);
CREATE TABLE analytics.first_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first boolean,
  stopped text CHECK (length(stopped) <= 20),
  source text NOT NULL DEFAULT 'app',
  derived_from text NOT NULL DEFAULT 'HP-31, de-identified when captured; no time is kept',
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE TABLE analytics.first_groups ( -- the answers in a closed group of ten; this store may only add rows, never change one
  answer_id uuid PRIMARY KEY REFERENCES analytics.first_answers(id),
  source text NOT NULL DEFAULT 'sweep',
  derived_from text NOT NULL DEFAULT 'analytics.first_answers; no time is kept',
  pipeline_version text NOT NULL DEFAULT 'v0'
);
