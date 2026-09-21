-- A sensitive room's posts never surface on the HOME feed of men who are not in that room
-- (support-room membership can imply health status — CLAUDE.md §2).
ALTER TABLE operational.rooms ADD COLUMN sensitive boolean NOT NULL DEFAULT false;
