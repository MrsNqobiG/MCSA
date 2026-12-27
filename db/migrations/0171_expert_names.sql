-- F346 (27 Dec 2026): N49, the real name and council men see about a professional (operator, 24 Oct). OPERATIONAL store. He asks, a person
-- checks it against his papers, only then men see it. His number is copied to registration_shown at that moment, so showing his page never
-- opens the sealed one. says_man: he ticked that men who would rather talk to a man can find him; false is "not said", never "not a man".
-- Rollback: ALTER TABLE operational.expert_profiles DROP COLUMN real_name, DROP COLUMN council, DROP COLUMN name_asked_at, DROP COLUMN name_checked_at, DROP COLUMN name_checked_by, DROP COLUMN name_to_him, DROP COLUMN registration_shown, DROP COLUMN says_man;
ALTER TABLE operational.expert_profiles
  ADD COLUMN real_name text CHECK (length(real_name) BETWEEN 3 AND 80),
  ADD COLUMN council text CHECK (council IN ('HPCSA', 'SACSSP')),
  ADD COLUMN name_asked_at timestamptz,
  ADD COLUMN name_checked_at timestamptz,
  ADD COLUMN name_checked_by uuid REFERENCES operational.accounts(id) ON DELETE SET NULL,
  ADD COLUMN name_to_him text CHECK (length(name_to_him) <= 300),
  ADD COLUMN registration_shown text,
  ADD COLUMN says_man boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT expert_name_whole CHECK ((real_name IS NULL) = (council IS NULL) AND (real_name IS NULL) = (name_asked_at IS NULL)),
  ADD CONSTRAINT expert_name_checked CHECK ((name_checked_at IS NULL) = (registration_shown IS NULL) AND (name_checked_at IS NULL OR (real_name IS NOT NULL AND name_to_him IS NULL)));
