-- F167 (25 Dec 2026): N49 what a verified professional says about himself, and how he holds sessions. OPERATIONAL store; members see it on A23,
-- so it is not encrypted. Goes with his account.
-- Rollback: ALTER TABLE operational.expert_profiles DROP COLUMN bio, DROP COLUMN how, DROP COLUMN session_modes;
ALTER TABLE operational.expert_profiles
  ADD COLUMN bio text CHECK (length(bio) BETWEEN 1 AND 300),
  ADD COLUMN how text CHECK (length(how) BETWEEN 1 AND 300),
  ADD COLUMN session_modes text[] NOT NULL DEFAULT '{Call,Video,Text}' CHECK (cardinality(session_modes) >= 1 AND session_modes <@ '{Call,Video,Text}'::text[]);
