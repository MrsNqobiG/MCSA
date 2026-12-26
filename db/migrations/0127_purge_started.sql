-- F269: his deletion has begun (operator, 8 Dec: "Refuse sign-in"). From here he cannot sign in, recover or keep the account: part of his records may be gone.
ALTER TABLE operational.accounts ADD COLUMN purge_started_at timestamptz;
-- Rollback: ALTER TABLE operational.accounts DROP COLUMN purge_started_at;
