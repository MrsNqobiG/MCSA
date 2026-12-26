-- L835 (operator, 26 Dec 2026): a man whose shared Plan or goal has ended without him is told "no longer shared", in the same
-- words whatever ended it. OPERATIONAL store. When the OTHER man asks for his account to be deleted the copy still goes at once
-- (0180, 0181); what stays is this row: the owner's own title, field-encrypted, so his page can say it on the right Plan.
-- It never holds the other man, the reason or when it ended: captured_at is when the owner shared it. It goes when he asks someone
-- else, clears it, deletes the Plan or asks for his own account to be deleted.
-- Rollback: run the two CREATE FUNCTION bodies of 0180 and 0181 again as CREATE OR REPLACE, then
-- DROP TRIGGER zz_ended_shares_go ON operational.accounts; DROP FUNCTION operational.ended_shares_go(); DROP TABLE operational.ended_shares;
CREATE TABLE operational.ended_shares (
  id uuid PRIMARY KEY, -- the share's own number, so clearing it works like taking a copy back
  -- no foreign key: it would make the other man's deletion wait for the owner's, and two men leaving at once blocked each other.
  -- The trigger below removes these rows with the account instead.
  owner_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('plan', 'goal')),
  plan_ref uuid, -- a Plan sent to a brother is found by this; a goal shared with a grootman by its title
  title_enc bytea NOT NULL,
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL,
  derived_from text NOT NULL,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CHECK ((kind = 'plan') = (plan_ref IS NOT NULL))
);
CREATE INDEX ended_shares_owner ON operational.ended_shares (owner_id);

-- Runs after the cascades (triggers run in name order), so a row written while his account was going is seen and goes too.
CREATE FUNCTION operational.ended_shares_go() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  DELETE FROM operational.ended_shares WHERE owner_id = OLD.id;
  RETURN NULL;
END $$;
CREATE TRIGGER zz_ended_shares_go AFTER DELETE ON operational.accounts FOR EACH ROW EXECUTE FUNCTION operational.ended_shares_go();

CREATE OR REPLACE FUNCTION operational.shares_stop_on_deletion() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE said text;
BEGIN
  -- one order for every caller, so a man and his grootman leaving at the same moment never wait for each other
  PERFORM 1 FROM operational.goal_shares s
    WHERE s.member_id = NEW.id OR s.mentorship_id IN (SELECT m.id FROM operational.mentorship m WHERE m.grootman_id = NEW.id)
    ORDER BY s.id FOR UPDATE;
  SELECT c.wording_version INTO said FROM operational.goal_shares s JOIN operational.consent_records c ON c.id = s.consent_record_id
    WHERE s.member_id = NEW.id ORDER BY c.id DESC LIMIT 1;
  IF said IS NOT NULL THEN
    INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version, derived_from)
      VALUES (NEW.id, 'grootman_share', false, said, 'account_deletion');
  END IF;
  INSERT INTO operational.ended_shares (id, owner_id, kind, title_enc, captured_at, derived_from)
    SELECT s.id, s.member_id, 'goal', s.title_enc, s.captured_at, 'goal_shares' FROM operational.goal_shares s
     WHERE s.member_id <> NEW.id AND s.mentorship_id IN (SELECT m.id FROM operational.mentorship m WHERE m.grootman_id = NEW.id);
  DELETE FROM operational.goal_shares s
    WHERE s.member_id = NEW.id OR s.mentorship_id IN (SELECT m.id FROM operational.mentorship m WHERE m.grootman_id = NEW.id);
  DELETE FROM operational.ended_shares e WHERE e.owner_id = NEW.id AND e.kind = 'goal';
  RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION operational.plan_asks_stop_on_deletion() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- one order for every caller, so two men leaving at the same moment never wait for each other
  PERFORM 1 FROM operational.plan_backers p WHERE NEW.id IN (p.owner_id, p.backer_id) ORDER BY p.id FOR UPDATE;
  INSERT INTO operational.ended_shares (id, owner_id, kind, plan_ref, title_enc, captured_at, derived_from)
    SELECT p.id, p.owner_id, 'plan', p.plan_ref, p.title_enc, p.captured_at, 'plan_backers' FROM operational.plan_backers p
     WHERE p.backer_id = NEW.id AND p.owner_id <> NEW.id;
  DELETE FROM operational.plan_backers p WHERE NEW.id IN (p.owner_id, p.backer_id);
  DELETE FROM operational.ended_shares e WHERE e.owner_id = NEW.id AND e.kind = 'plan';
  RETURN NULL;
END $$;
