-- F26 (full build, 22 Dec 2026): ON-13 the backdrop a man picked behind his avatar, one of ten fixed choices (never free text).
-- Empty until he picks. It goes with his account. The app checks the value against config/avatar-flow.v0.json.
-- Rollback: ALTER TABLE operational.profiles DROP COLUMN scene;
ALTER TABLE operational.profiles ADD COLUMN scene text CHECK (length(scene) <= 40);
