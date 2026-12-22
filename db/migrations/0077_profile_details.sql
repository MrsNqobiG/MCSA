-- F23 (full build, 22 Dec 2026): N14 a man may show his province and the languages he speaks on his profile. Fixed choices only,
-- never free text (Data-Lifecycle type 2); empty until he picks, and empty again when he takes them off. They go with his account.
-- The app checks each value against the lists in config/crews-community.v0.json; the size limits here are the backstop.
-- Rollback: ALTER TABLE operational.profiles DROP COLUMN province, DROP COLUMN languages;
ALTER TABLE operational.profiles
  ADD COLUMN province text CHECK (length(province) <= 40),
  ADD COLUMN languages text[] NOT NULL DEFAULT '{}' CHECK (cardinality(languages) <= 10);
