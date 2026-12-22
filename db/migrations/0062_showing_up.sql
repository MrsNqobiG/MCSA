-- F3 (full build, 22 Dec 2026): N27 Days you showed up, MJ-23 Your week, PF-06/N101 milestones. OPERATIONAL store.
--   show_up_days  one row per man per day (South African date), and nothing about what he did or where. A day counts when he
--                 posts, reacts, sends a shoutout or a message, or does a lesson. [OPEN-OPERATOR: the list; canonical 25 Oct
--                 leaves it open.] A check-in or Help NEVER counts and is never read here. Days only get added: deleting a
--                 post keeps the day ("a total that only grows").
--   milestones    the date he reached one. Worked out when he opens a page that shows them, and kept from then on.
-- Both go with his account (FK cascade, s24) and are in his data copy (rights.ts).
-- The trigger can never stop the thing he was doing: any failure in it is a warning in the database log.
-- Rollback: DROP TRIGGER showed_up on the five tables below; DROP FUNCTION operational.showed_up();
--           DROP TABLE operational.milestones, operational.show_up_days; DROP INDEX operational.posts_account_idx;
CREATE TABLE operational.show_up_days (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  day date NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, day)
);

CREATE INDEX posts_account_idx ON operational.posts (account_id, created_at DESC);

CREATE TABLE operational.milestones (
  account_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (length(kind) <= 40),
  reached_on date NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  PRIMARY KEY (account_id, kind)
);

CREATE FUNCTION operational.showed_up() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    IF COALESCE((to_jsonb(NEW) ->> 'is_demo')::boolean, false) THEN RETURN NULL; END IF;
    INSERT INTO operational.show_up_days (account_id, day)
    VALUES ((to_jsonb(NEW) ->> TG_ARGV[0])::uuid, (now() AT TIME ZONE 'Africa/Johannesburg')::date) ON CONFLICT DO NOTHING;
  EXCEPTION WHEN OTHERS THEN RAISE WARNING 'showed_up failed: %', SQLSTATE; -- the code only, never whose or what
  END;
  RETURN NULL;
END $$;

CREATE TRIGGER showed_up AFTER INSERT ON operational.posts FOR EACH ROW EXECUTE FUNCTION operational.showed_up('account_id');
CREATE TRIGGER showed_up AFTER INSERT ON operational.reactions FOR EACH ROW EXECUTE FUNCTION operational.showed_up('account_id');
CREATE TRIGGER showed_up AFTER INSERT ON operational.shoutouts FOR EACH ROW EXECUTE FUNCTION operational.showed_up('from_id');
CREATE TRIGGER showed_up AFTER INSERT ON operational.dm_messages FOR EACH ROW EXECUTE FUNCTION operational.showed_up('sender_id');
CREATE TRIGGER showed_up AFTER INSERT OR UPDATE OF done ON operational.lesson_progress FOR EACH ROW EXECUTE FUNCTION operational.showed_up('account_id');

INSERT INTO operational.show_up_days (account_id, day, source, derived_from)
SELECT account_id, (at AT TIME ZONE 'Africa/Johannesburg')::date, 'backfill', '0062' FROM (
  SELECT account_id, created_at AS at FROM operational.posts WHERE NOT is_demo
  UNION ALL SELECT account_id, created_at FROM operational.reactions
  UNION ALL SELECT from_id, created_at FROM operational.shoutouts
  UNION ALL SELECT sender_id, created_at FROM operational.dm_messages
  UNION ALL SELECT account_id, updated_at FROM operational.lesson_progress) x
ON CONFLICT DO NOTHING;
