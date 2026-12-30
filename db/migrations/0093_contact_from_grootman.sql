-- F161 (25 Dec 2026): GM-30 My support. A grootman's note to the team says it is about walking with a man, so an admin can see that first. OPERATIONAL store, encrypted as before.
-- Rollback: UPDATE operational.contact_notes SET topic = 'other' WHERE topic = 'grootman'; then put the old CHECK back.
ALTER TABLE operational.contact_notes DROP CONSTRAINT contact_notes_topic_check;
ALTER TABLE operational.contact_notes ADD CONSTRAINT contact_notes_topic_check CHECK (topic IN ('broken', 'person', 'idea', 'other', 'grootman'));
