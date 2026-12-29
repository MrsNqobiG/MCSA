-- F446 (N12, N89): a crew link-up: a crew message with a day and time. OPERATIONAL store. The words (the place, a note) are the post's own and nowhere
-- else, so deleting the post takes them. It waits for a person like a held post (0113). Who is coming is a private mark: the man who suggested it
-- sees how many, never who. Both go with the post, and a mark goes with the man.
-- Rollback: DROP TABLE operational.crew_linkup_coming; DROP TABLE operational.crew_linkups; UPDATE operational.post_holds SET kind = 'link' WHERE kind = 'linkup';
--   ALTER TABLE operational.post_holds DROP CONSTRAINT post_holds_kind_check, ADD CONSTRAINT post_holds_kind_check CHECK (kind IN ('link', 'scam_word', 'burst'));
ALTER TABLE operational.post_holds DROP CONSTRAINT post_holds_kind_check, ADD CONSTRAINT post_holds_kind_check CHECK (kind IN ('link', 'scam_word', 'burst', 'linkup'));
CREATE TABLE operational.crew_linkups (
  post_id uuid PRIMARY KEY REFERENCES operational.posts(id) ON DELETE CASCADE,
  crew_id text NOT NULL REFERENCES operational.crews(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  off_at timestamptz, -- it is off, and the men who said they were coming were told
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX crew_linkups_next ON operational.crew_linkups (crew_id, starts_at) WHERE off_at IS NULL;
CREATE TABLE operational.crew_linkup_coming (
  post_id uuid NOT NULL REFERENCES operational.crew_linkups(post_id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (post_id, account_id)
);
CREATE INDEX crew_linkup_coming_man ON operational.crew_linkup_coming (account_id);
