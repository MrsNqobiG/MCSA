# Gate 0.4 — Sign-in & recovery design [APPROVED 16 Sep with revision]

> **Revision (operator: "fix this")**: the single-code, unrecoverable-by-design cliff was rejected. v2 below replaces it with a **set of five one-time recovery codes** plus an **optional, off-by-default recovery email**. Anonymity remains the default; permanent lockout is now a residual edge case, not the design.

The mock-up has no sign-in screen and Journey NODE A2 assumes an account already exists — this is a genuine gap (CLAUDE.md Appendix #2), designed fresh here. Constraints: pseudonymous, no phone/email requirement, recovery that does not destroy anonymity, rate-limited, httpOnly sessions (CLAUDE.md §3.4); the help path never touches any of it.

## Sign-up

1. Man picks or accepts a generated **handle** (the pseudonym; uniqueness enforced; profanity/impersonation list applied). No real name, phone, or email — ever required [DL t1.1, NODE A2].
2. Sets a **passphrase** (min 8 chars, zxcvbn-style strength meter, no composition rules) → stored as **argon2id** hash.
3. **AGE_POLICY = 18_PLUS** attestation: a single "I am 18 or older" confirmation. Deliberately **no date of birth collected** — under 18_PLUS, a DOB would be data we don't need (s10 minimality). If the policy ever widens to INCLUDE_16_17, age capture + competent-person consent path switch on (NODE A2) — mechanism configured, path not enabled.
4. **Five one-time recovery codes shown exactly once** (each 16 random chars in 4 groups, ≈80 bits, CSPRNG), displayed as a card with "screenshot or write these down". Any single code resets the passphrase and is then burned; when only one remains, the app prompts to regenerate a fresh set. Stored server-side as argon2id hashes only. No security questions.
4b. **Optional recovery email — off by default.** A man *may* add an email for passphrase reset, behind a plain-language warning that it links his pseudonym to a real-world identifier. Stored encrypted in the operational store only (never analytics, never clinical), used solely for reset links, removable any time (removal is immediate and logged as an event). This is an offer, never a requirement — the constitution forbids *requiring* phone/email linkage, and this doesn't.
5. Consent screens (A2/A2b) follow sign-up; declining everything still leaves the app usable and help always reachable (NODE A4).

## Sign-in

- Handle + passphrase → argon2id verify. Sessions: **httpOnly, Secure, SameSite=Lax cookie** holding an opaque ID into a server-side `sessions` table (operational store). **Never** a token in localStorage/JS-readable storage (CLAUDE.md §4).
- **Rotation**: new session ID minted on every sign-in and on any privilege change (expert verification, role grant); old ID invalidated server-side.
- Expert/moderator/admin roles additionally require **MFA (TOTP)** before privileged surfaces load [CLAUDE.md §2]; enrolment happens at verification time (E2/E3), not at member sign-up.

## Recovery

- "Forgot passphrase" → handle + any unused recovery code → set new passphrase → that code is burned, remaining count shown, regeneration offered. All existing sessions revoked.
- If a recovery email is on file: reset link (single-use, 15-min expiry) as an alternative path; also revokes all sessions.
- Lost passphrase **and** all five codes **and** no email on file = account unrecoverable — now a residual edge case, stated plainly at sign-up ("add an email if you want a safety net; it links your identity"). The man can create a new pseudonym; s24 deletion of the orphaned account remains ⟦NEEDS-SOURCE: operator policy for orphaned-account deletion claims⟧.

## Rate limiting & abuse

- Per-handle: 5 failed attempts → exponential backoff (2^n s, cap 15 min). Per-IP: token bucket on `/auth/*`. Both **fail-open on nothing** — auth has no crisis-path dependency; the help button and crisis card work signed-out, offline, rate-limited or not (CLAUDE.md §4).
- Recovery attempts rate-limited harder (3/hour/handle). All auth events (success, failure, lockout, recovery) → audit log as events, never contents.

## What this deliberately does not do

No OAuth/social login (identity linkage), no *mandatory* email/SMS (the optional recovery email above is opt-in and removable), no device fingerprinting, no CAPTCHA service (third-party script; §4 goal is zero) — a proof-of-work challenge can be added later if bot pressure demands, flagged for approval then.
