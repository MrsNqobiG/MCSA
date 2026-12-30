-- F176 (25 Dec 2026): N107 whether men see him as new, once he is checked. OPERATIONAL store. NULL: not answered yet.
-- Rollback: ALTER TABLE operational.expert_profiles DROP COLUMN announce, DROP COLUMN announced_at;
ALTER TABLE operational.expert_profiles ADD COLUMN announce boolean, ADD COLUMN announced_at timestamptz, ADD CONSTRAINT expert_announced CHECK ((announce IS TRUE) = (announced_at IS NOT NULL));
