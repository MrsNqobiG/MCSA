-- F340 (27 Dec 2026): N45, the hours a professional holds sessions. OPERATIONAL store; members see it only as times they can't pick.
-- What is kept is what he CLOSED ('mon 08:00'), so everyone who never opened the page stays as he was: every time open.
-- Rollback: ALTER TABLE operational.expert_profiles DROP COLUMN closed_times;
ALTER TABLE operational.expert_profiles
  ADD COLUMN closed_times text[] NOT NULL DEFAULT '{}' CHECK (cardinality(closed_times) <= 42 AND array_to_string(closed_times, ',') ~ '^(((mon|tue|wed|thu|fri|sat|sun) [0-2][0-9]:[0-5][0-9])(,|$))*$');
