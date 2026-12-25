-- F2 (full build, 22 Dec 2026): N96 Wins wall, MJ-17 Post a win, N97 Pass it down, N102/N103 shoutouts. OPERATIONAL store.
-- A win, a question and an answer ARE posts (posting, pre-sort, reports, blocks, edit, delete, export all come with that),
-- kept in two places that are walls, not rooms: nobody joins them, and they stay out of the room list and the home feed.
--   post_wins      the theme, and his "Others can try this" tick
--   win_tries      who started a Plan from a win: the author is shown the number, never who
--   helpful_marks  the man who asked marks an answer (never counted or ranked in public)
--   shoutouts      private to the receiver until he shows one; the words go with either account (FK cascade, s24)
--   shoutout_sends  how many he sent in a day, to hold the daily cap even when he takes one back; no name, no words; gone
--                   after a day (hourly sweep)
-- Rollback: DROP TABLE operational.shoutout_sends, operational.shoutouts, operational.helpful_marks, operational.win_tries, operational.post_wins;
--           DELETE FROM operational.rooms WHERE wall; ALTER TABLE operational.rooms DROP COLUMN wall;
--           put back reports_target_kind_check with ('post', 'member', 'dm') after deleting 'shoutout' reports.
ALTER TABLE operational.rooms ADD COLUMN wall boolean NOT NULL DEFAULT false;

CREATE TABLE operational.post_wins (
  post_id uuid PRIMARY KEY REFERENCES operational.posts(id) ON DELETE CASCADE,
  theme text NOT NULL,
  others_can_try boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);

CREATE TABLE operational.win_tries (
  post_id uuid NOT NULL REFERENCES operational.posts(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (post_id, account_id)
);
CREATE INDEX win_tries_account_idx ON operational.win_tries (account_id);

CREATE TABLE operational.helpful_marks (
  answer_id uuid PRIMARY KEY REFERENCES operational.posts(id) ON DELETE CASCADE,
  marked_by uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX helpful_marks_by_idx ON operational.helpful_marks (marked_by);

CREATE TABLE operational.shoutouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  to_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  line text NOT NULL CHECK (length(line) BETWEEN 1 AND 200),
  reason text,
  shown_on text NOT NULL DEFAULT 'private' CHECK (shown_on IN ('private', 'profile', 'wall')),
  shown_at timestamptz,
  removed boolean NOT NULL DEFAULT false, -- a moderator's decision on a report (reports.ts)
  deleted_at timestamptz, -- either man took it away while a report on it was open; the hourly sweep deletes it after
  created_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK (from_id <> to_id)
);
CREATE INDEX shoutouts_to_idx ON operational.shoutouts (to_id, created_at DESC);
CREATE INDEX shoutouts_from_idx ON operational.shoutouts (from_id, created_at DESC);
CREATE INDEX shoutouts_wall_idx ON operational.shoutouts (shown_at DESC) WHERE shown_on = 'wall';

CREATE TABLE operational.shoutout_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  from_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  client_ref uuid, -- the phone's one-time reference, so one sent again after a lost answer lands once
  at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  UNIQUE (from_id, client_ref)
);
CREATE INDEX shoutout_sends_from_idx ON operational.shoutout_sends (from_id, at);

ALTER TABLE operational.reports DROP CONSTRAINT reports_target_kind_check;
ALTER TABLE operational.reports ADD CONSTRAINT reports_target_kind_check CHECK (target_kind IN ('post', 'member', 'dm', 'shoutout'));
