# Gate 0.4 — Sign-in & recovery design [CC-DECIDES → APPROVAL]

The mock-up has no sign-in screen and Journey NODE A2 assumes an account already exists — this is a genuine gap (CLAUDE.md Appendix #2), designed fresh here. Constraints: pseudonymous, no phone/email requirement, recovery that does not destroy anonymity, rate-limited, httpOnly sessions (CLAUDE.md §3.4); the help path never touches any of it.

## Sign-up

1. Man picks or accepts a generated **handle** (the pseudonym; uniqueness enforced; profanity/impersonation list applied). No real name, phone, or email — ever required [DL t1.1, NODE A2].
2. Sets a **passphrase** (min 8 chars, zxcvbn-style strength meter, no composition rules) → stored as **argon2id** hash.
3. **AGE_POLICY = 18_PLUS** attestation: a single "I am 18 or older" confirmation. Deliberately **no date of birth collected** — under 18_PLUS, a DOB would be data we don't need (s10 minimality). If the policy ever widens to INCLUDE_16_17, age capture + competent-person consent path switch on (NODE A2) — mechanism configured, path not enabled.
4. **Recovery code shown exactly once**: 16 random chars in 4 groups (≈80 bits, CSPRNG), displayed with "screenshot or write this down — we cannot recover your account without it". Stored server-side as an argon2id hash only. No security questions, no email reset — those would de-anonymise.
5. Consent screens (A2/A2b) follow sign-up; declining everything still leaves the app usable and help always reachable (NODE A4).

## Sign-in

- Handle + passphrase → argon2id verify. Sessions: **httpOnly, Secure, SameSite=Lax cookie** holding an opaque ID into a server-side `sessions` table (operational store). **Never** a token in localStorage/JS-readable storage (CLAUDE.md §4).
- **Rotation**: new session ID minted on every sign-in and on any privilege change (expert verification, role grant); old ID invalidated server-side.
- Expert/moderator/admin roles additionally require **MFA (TOTP)** before privileged surfaces load [CLAUDE.md §2]; enrolment happens at verification time (E2/E3), not at member sign-up.

## Recovery

- "Forgot passphrase" → handle + recovery code → verify hash → set new passphrase → **a new recovery code is issued and shown once** (old one invalidated). All existing sessions revoked.
- Lost passphrase **and** recovery code = account unrecoverable, **by design** — stated plainly at sign-up. Support cannot restore it (nothing links the account to a reachable human). The man can create a new pseudonym; s24 deletion of the orphaned account remains available in person via ⟦NEEDS-SOURCE: operator policy for orphaned-account deletion claims⟧.

## Rate limiting & abuse

- Per-handle: 5 failed attempts → exponential backoff (2^n s, cap 15 min). Per-IP: token bucket on `/auth/*`. Both **fail-open on nothing** — auth has no crisis-path dependency; the help button and crisis card work signed-out, offline, rate-limited or not (CLAUDE.md §4).
- Recovery attempts rate-limited harder (3/hour/handle). All auth events (success, failure, lockout, recovery) → audit log as events, never contents.

## What this deliberately does not do

No OAuth/social login (identity linkage), no email/SMS verification (channel linkage), no device fingerprinting, no CAPTCHA service (third-party script; §4 goal is zero) — a proof-of-work challenge can be added later if bot pressure demands, flagged for approval then.
