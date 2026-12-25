-- F172 (25 Dec 2026): N98 what a man is working towards. OPERATIONAL store. Up to three picks from a fixed list (config/aims.v0.json), never
-- free text, and nobody sees them until he says who may. Health and faith picks are not on the list: they need their own consent (lawyer).
-- Rollback: ALTER TABLE operational.profiles DROP COLUMN aims, DROP COLUMN aims_for;
ALTER TABLE operational.profiles
  ADD COLUMN aims text[] NOT NULL DEFAULT '{}' CHECK (cardinality(aims) <= 3),
  ADD COLUMN aims_for text NOT NULL DEFAULT 'nobody' CHECK (aims_for IN ('everyone', 'crews', 'nobody'));
