-- M3.4 — multi-factor authentication on privileged roles (CLAUDE.md §2 [LOCKED]: MFA on
-- privileged/admin/on-call roles). TOTP (RFC 6238) via the pinned `otplib` dependency (§12.3 lifted
-- by the operator, 23 Sep 2026). The secret lives in accounts.mfa_totp_enc (migration 0003),
-- field-encrypted. These two columns make a replayed code refusable and the enrolment auditable.
ALTER TABLE operational.accounts ADD COLUMN mfa_enrolled_at timestamptz;
ALTER TABLE operational.accounts ADD COLUMN mfa_last_step bigint; -- the last accepted 30 s time-step; a code from that step is never accepted twice
