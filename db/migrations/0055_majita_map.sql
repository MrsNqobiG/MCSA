-- The Majita map's real count (A13; operator, 19 Oct; "a man is counted only if he opts in", 23 Dec).
-- operational: the province he chooses to give, erased when he opts out. His yes and no are consent records ('majita_map').
-- clinical: which of his check-ins was the one counted, so a second one that day is not counted again. No province here.
-- analytics: one number per province, for today only ('none' = he gave no province). No man, no mood, no time, no earlier
-- day: the first count of a new day replaces the number. Its login may add to it, never delete.
-- Rollback: DROP TABLE analytics.map_today; ALTER TABLE clinical.checkins DROP COLUMN on_map; ALTER TABLE operational.profiles DROP COLUMN province;
ALTER TABLE operational.profiles ADD COLUMN province text CHECK (province IN
  ('Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'));
ALTER TABLE clinical.checkins ADD COLUMN on_map boolean NOT NULL DEFAULT false;
CREATE TABLE analytics.map_today (
  province text PRIMARY KEY CHECK (province IN
    ('Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape', 'none')),
  day date NOT NULL,
  n integer NOT NULL CHECK (n > 0)
);
GRANT UPDATE (day, n) ON analytics.map_today TO mcsa_an_role;
