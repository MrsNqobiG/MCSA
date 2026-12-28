-- N49 (L1148, 28 Dec 2026): what a verified professional writes for men to read, and the ways to talk they offer. OPERATIONAL store, public to members.
-- Kept apart from what a person verified (profession, registration, papers), which can't change after verification (L1147).
-- Rollback: ALTER TABLE operational.expert_profiles DROP COLUMN how_i_work, DROP COLUMN modes;
ALTER TABLE operational.expert_profiles
  ADD COLUMN how_i_work text CHECK (length(how_i_work) BETWEEN 1 AND 400),
  ADD COLUMN modes text[] NOT NULL DEFAULT ARRAY['Call', 'Video', 'Text'] CHECK (cardinality(modes) BETWEEN 1 AND 3 AND modes <@ ARRAY['Call', 'Video', 'Text']);
