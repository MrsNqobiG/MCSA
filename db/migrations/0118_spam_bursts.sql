-- F207 (25 Dec 2026): MD-27 a moderator holds a whole spam burst with one press. OPERATIONAL store, enforcement only: no health data, and no words are copied.
-- The app only points a burst out (config/spam-burst.v0.json); a person holds it, lets posts through, or removes them.
-- Rollback: UPDATE operational.posts SET hidden = false WHERE id IN (SELECT post_id FROM operational.post_holds WHERE state = 'waiting' AND kind = 'burst');
--   DELETE FROM operational.post_holds WHERE kind = 'burst'; ALTER TABLE operational.post_holds DROP COLUMN burst_id;
--   ALTER TABLE operational.post_holds DROP CONSTRAINT post_holds_kind_check, ADD CONSTRAINT post_holds_kind_check CHECK (kind IN ('link', 'scam_word'));
--   DROP TABLE operational.spam_bursts;
CREATE TABLE operational.spam_bursts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  held_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  held_at timestamptz NOT NULL DEFAULT now(),
  source text NOT NULL DEFAULT 'app',
  captured_at timestamptz NOT NULL DEFAULT now(),
  derived_from text,
  pipeline_version text NOT NULL DEFAULT 'v0'
);
ALTER TABLE operational.post_holds ADD COLUMN burst_id uuid REFERENCES operational.spam_bursts(id);
ALTER TABLE operational.post_holds DROP CONSTRAINT post_holds_kind_check;
ALTER TABLE operational.post_holds ADD CONSTRAINT post_holds_kind_check CHECK (kind IN ('link', 'scam_word', 'burst'));
ALTER TABLE operational.post_holds ADD CONSTRAINT post_holds_burst_named CHECK ((kind = 'burst') = (burst_id IS NOT NULL));
CREATE INDEX post_holds_burst ON operational.post_holds (burst_id) WHERE burst_id IS NOT NULL;
