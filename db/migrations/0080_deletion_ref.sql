-- F36 (full build, 22 Dec 2026): ST-23, the reply to "Delete everything" was lost. The phone makes a one-time code and sends it with the
-- request; its hash is kept on the account in the same change that records the deletion, so asking about the code later gives a sure
-- answer without a session. It goes when he keeps his account, and with the account when it is deleted. It is not a way to sign in.
-- Rollback: ALTER TABLE operational.accounts DROP COLUMN deletion_ref_hash;
ALTER TABLE operational.accounts ADD COLUMN deletion_ref_hash text UNIQUE;
