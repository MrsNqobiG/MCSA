-- F23 (full build, 22 Dec 2026): N14 a man may show his province and the languages he speaks on his profile. Fixed choices only,
-- never free text (Data-Lifecycle type 2); empty until he picks, and empty again when he takes them off. They go with his account.
-- The app checks each value against the lists in config/crews-community.v0.json; the size limits here are the backstop.
-- F104: the column is shown_province, not province. main's 0055 (Majita map) made profiles.province the province he gives for the
-- map count, erased when he says no to the map. What he shows on his profile is a different choice and must not be erased by that.
-- Rollback: ALTER TABLE operational.profiles DROP COLUMN shown_province, DROP COLUMN languages;
ALTER TABLE operational.profiles
  ADD COLUMN shown_province text CHECK (length(shown_province) <= 40),
  ADD COLUMN languages text[] NOT NULL DEFAULT '{}' CHECK (cardinality(languages) <= 10);
