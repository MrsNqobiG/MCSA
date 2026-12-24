-- F108 (HP-30, Δ177): "Share how it went" posts a card that links to Help or to the tool he used.
-- Only a fixed mark is stored, never an address he typed: 'help', or 'tool:<id of a tool in the Better Man kit>'.
-- The page that shows it turns the mark into the link; a mark it does not know shows nothing.
ALTER TABLE operational.posts ADD COLUMN card text CHECK (card ~ '^(help|tool:[a-z0-9-]{1,40})$');
ALTER TABLE operational.dm_messages ADD COLUMN card text CHECK (card ~ '^(help|tool:[a-z0-9-]{1,40})$');
