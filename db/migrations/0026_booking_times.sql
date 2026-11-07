-- L97 — Step-up item 6, booking times (operator 29 Oct; pre-mortem B11): a booking gets the real moment the SERVER chose
-- (starts_at), and one expert — or one member — can hold only one active booking per moment. The design's own day and
-- time text stays for display. Older rows have no starts_at (NULL) and take part in no clash check; they are synthetic.
-- Discrete slots only: sessions of different lengths overlapping is not modelled (no expert calendar exists yet, P23).
-- Rollback: DROP INDEX operational.bookings_expert_moment_key, operational.bookings_member_moment_key;
--           ALTER TABLE operational.bookings DROP COLUMN starts_at;
ALTER TABLE operational.bookings ADD COLUMN starts_at timestamptz;
CREATE UNIQUE INDEX bookings_expert_moment_key ON operational.bookings (expert_account_id, starts_at)
  WHERE status IN ('requested', 'confirmed') AND starts_at IS NOT NULL;
CREATE UNIQUE INDEX bookings_member_moment_key ON operational.bookings (member_account_id, starts_at)
  WHERE status IN ('requested', 'confirmed') AND starts_at IS NOT NULL;
