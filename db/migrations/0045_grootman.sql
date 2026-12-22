-- L433 — Grootman (mentorship) and goal co-signing (post-demo workstream 3; operator 11 Nov 2026: build the grootman
-- screens (§12.6 design approved) and goal sharing, opt-in only). Goals themselves live encrypted on the man's phone
-- (L431); NOTHING here holds a goal unless he explicitly opts to share THAT goal with his grootman. A shared goal is
-- aspiration/profile data (Data-Lifecycle type 2: operational store, not special-category), but its words are
-- field-encrypted here anyway (defence in depth), and the share is gated by his own explicit consent, like a private
-- Fireside join (0031). There is NO 'grootman' role: a grootman is authorised by a mentorship row, never by the role
-- enum. The roster (who mentors whom) is an operations task; the demo seeds it synthetically.
-- Rollback: drop the trigger, the function, goal_shares, then mentorship (nothing else depends on them).

-- who is a grootman to whom. Both sides are real accounts; the link is identified operational data.
CREATE TABLE operational.mentorship (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  grootman_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  created timestamptz NOT NULL DEFAULT now(),
  -- provenance
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0',
  CONSTRAINT mentorship_not_self CHECK (member_id <> grootman_id),
  CONSTRAINT mentorship_one_pair UNIQUE (member_id, grootman_id)
);
CREATE INDEX mentorship_grootman ON operational.mentorship (grootman_id) WHERE status = 'active';

-- a goal the man chose to share with his grootman, so the grootman can co-sign it. Minimal fields only: the title and
-- the if-then step (field-encrypted) and the "days he showed up" count. "Stop sharing" DELETEs the row (server copy
-- gone). The grootman's one-line tweak suggestion is field-encrypted too. He can never edit or block the goal.
CREATE TABLE operational.goal_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentorship_id uuid NOT NULL REFERENCES operational.mentorship(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES operational.accounts(id) ON DELETE CASCADE, -- the sharer, for the consent check
  consent_record_id bigint NOT NULL REFERENCES operational.consent_records(id) ON DELETE CASCADE,
  title_enc bytea NOT NULL,
  step_enc bytea NOT NULL,
  days_showed_up int NOT NULL DEFAULT 0 CHECK (days_showed_up >= 0),
  created timestamptz NOT NULL DEFAULT now(),
  cosigned_at timestamptz,
  tweak_enc bytea,
  -- provenance
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
CREATE INDEX goal_shares_mentorship ON operational.goal_shares (mentorship_id);

-- the DATABASE refuses a share without the man's own granted consent for this purpose, so no code path can skip it
-- (same guarantee as 0031's private-Fireside join). The consent is specific to sharing a goal with a grootman.
CREATE FUNCTION operational.goal_share_needs_consent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.consent_record_id IS NOT DISTINCT FROM OLD.consent_record_id
     AND NEW.member_id = OLD.member_id AND NEW.mentorship_id = OLD.mentorship_id THEN RETURN NEW; END IF;
  -- the share must belong to the sharer's OWN mentorship: a man can never share under someone else's link
  IF NOT EXISTS (SELECT 1 FROM operational.mentorship m WHERE m.id = NEW.mentorship_id AND m.member_id = NEW.member_id) THEN
    RAISE EXCEPTION 'a goal share must belong to the sharer''s own mentorship' USING ERRCODE = 'check_violation';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM operational.consent_records c
     WHERE c.id = NEW.consent_record_id AND c.account_id = NEW.member_id
       AND c.purpose = 'grootman_share' AND c.granted
  ) THEN
    RAISE EXCEPTION 'sharing a goal with a grootman needs his own granted consent record' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER goal_shares_consent
  BEFORE INSERT OR UPDATE ON operational.goal_shares
  FOR EACH ROW EXECUTE FUNCTION operational.goal_share_needs_consent();
