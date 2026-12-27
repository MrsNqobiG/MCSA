-- F344 (27 Dec 2026): N49, what a professional says he can help with. OPERATIONAL store, public to members on his card. Ids from
-- config/expert-topics.v0.json, checked by the server when he saves. Rollback: ALTER TABLE operational.expert_profiles DROP COLUMN topics;
ALTER TABLE operational.expert_profiles ADD COLUMN topics text[] NOT NULL DEFAULT '{}' CHECK (cardinality(topics) <= 5);
