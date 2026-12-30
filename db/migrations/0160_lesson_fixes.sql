-- F263 (26 Dec 2026): lessons. OPERATIONAL store. Rollback: drop the two new CHECKs and marked_by_reader, put back the old CHECKs on said and note,
-- delete partner lessons whose author_id is null, then SET NOT NULL.
-- CP-04: a partner's lesson stays when the admin who typed it in leaves. rights.ts empties the link before the account goes.
ALTER TABLE operational.pro_lessons ALTER COLUMN author_id DROP NOT NULL;
ALTER TABLE operational.pro_lessons ADD CONSTRAINT pro_lessons_somebody CHECK (author_id IS NOT NULL OR partner IS NOT NULL);
-- PR-37, AD-10: a reader marked it sensitive, so its author can't take the mark off
ALTER TABLE operational.pro_lessons ADD COLUMN marked_by_reader boolean NOT NULL DEFAULT false;
ALTER TABLE operational.pro_lessons ADD CONSTRAINT pro_lessons_mark_stays CHECK (NOT marked_by_reader OR sensitive);
ALTER TABLE operational.pro_lesson_looks DROP CONSTRAINT pro_lesson_looks_said_check;
ALTER TABLE operational.pro_lesson_looks ADD CONSTRAINT pro_lesson_looks_said_check CHECK (said IN ('approved', 'returned', 'published', 'taken_down', 'marked'));
ALTER TABLE operational.pro_lesson_looks ADD CONSTRAINT pro_lesson_looks_down_note CHECK (said <> 'taken_down' OR length(note) > 0);
