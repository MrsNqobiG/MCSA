-- L609 (session C, A5: the composer's visibility pick, in the design's own words): 'room' = "Only the room you pick",
-- 'public' = "Every room's feed", 'trusted' = "Your grootman and majita you've messaged". Every post written before this
-- stays 'public' (that is how the feed showed it), and so does any write that does not say (the column default); the
-- composer sends his pick. Who sees what is decided in src/lib/server/feed.ts. Rollback: DROP the constraint and column.
ALTER TABLE operational.posts ADD COLUMN visibility text NOT NULL DEFAULT 'public';
ALTER TABLE operational.posts ADD CONSTRAINT posts_visibility_known CHECK (visibility IN ('room', 'public', 'trusted'));
