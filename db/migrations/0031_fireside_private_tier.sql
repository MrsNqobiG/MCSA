-- L407 — the private Fireside tier (post-demo workstream 4; operator 10 Nov 2026: four new Firesides, the LGBTQ+ one 18+).
-- Membership of these rooms can reveal special personal information (health, sex life or orientation: POPIA s26; the
-- lawyer confirms), so: a private room is ALSO sensitive (every existing sensitive-room rule applies: never on another
-- man's home feed, never named in a notification line); joining needs his explicit consent, recorded first and linked
-- from the membership row; the DATABASE refuses a private membership without a granted consent of his own, so no code
-- path can skip it. Rooms open only once a room moderator holds them (Δ077): held_by. Rollback: drop the trigger, the
-- function, the constraints and the four columns (no data elsewhere depends on them).

ALTER TABLE operational.rooms ADD COLUMN tier text NOT NULL DEFAULT 'open';
UPDATE operational.rooms SET tier = 'sensitive' WHERE sensitive;
-- code written before the tier existed (posts.ts ensureRooms) still upserts rooms by `sensitive` alone: a sensitive room
-- written as 'open' becomes 'sensitive'; nothing can quietly make a private room open (the constraint below refuses it)
CREATE FUNCTION operational.rooms_tier_from_sensitive() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- a private room stays private: no update, by any code or by hand, can make it open or merely sensitive (L407 review)
  IF TG_OP = 'UPDATE' AND OLD.tier = 'private' AND NEW.tier <> 'private' THEN
    RAISE EXCEPTION 'a private Fireside cannot be made non-private' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.tier = 'open' AND NEW.sensitive THEN NEW.tier := 'sensitive'; END IF;
  IF NEW.tier = 'sensitive' AND NOT NEW.sensitive AND TG_OP = 'UPDATE' AND OLD.tier = 'sensitive' THEN NEW.tier := 'open'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER rooms_tier_normalise BEFORE INSERT OR UPDATE ON operational.rooms
  FOR EACH ROW EXECUTE FUNCTION operational.rooms_tier_from_sensitive();
ALTER TABLE operational.rooms ADD CONSTRAINT rooms_tier_known CHECK (tier IN ('open', 'sensitive', 'private'));
ALTER TABLE operational.rooms ADD CONSTRAINT rooms_tier_matches_sensitive CHECK ((tier = 'open') = (NOT sensitive));
ALTER TABLE operational.rooms ADD COLUMN adults_only boolean NOT NULL DEFAULT false;
ALTER TABLE operational.rooms ADD COLUMN held_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL;

ALTER TABLE operational.room_members ADD COLUMN consent_record_id bigint REFERENCES operational.consent_records(id) ON DELETE CASCADE;
-- CASCADE (L407 review): a consent record only goes when his account goes (s24), and its membership goes with it, so a
-- private membership can never be left standing without the consent it rests on, and the trigger never meets a cascade.

CREATE FUNCTION operational.private_join_needs_consent() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  -- every INSERT, and every UPDATE that changes the room, the man or the link, must point at his own granted consent
  IF TG_OP = 'UPDATE' AND NEW.consent_record_id IS NOT DISTINCT FROM OLD.consent_record_id AND NEW.room_id = OLD.room_id AND NEW.account_id = OLD.account_id THEN RETURN NEW; END IF;
  IF (SELECT tier FROM operational.rooms WHERE id = NEW.room_id) = 'private' THEN
    IF NEW.consent_record_id IS NULL OR NOT EXISTS (
      SELECT 1 FROM operational.consent_records c
       WHERE c.id = NEW.consent_record_id AND c.account_id = NEW.account_id AND c.purpose = 'fireside_private' AND c.granted
    ) THEN
      RAISE EXCEPTION 'joining a private Fireside needs his own granted consent record' USING ERRCODE = 'check_violation';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER room_members_private_consent
  BEFORE INSERT OR UPDATE ON operational.room_members
  FOR EACH ROW EXECUTE FUNCTION operational.private_join_needs_consent();
