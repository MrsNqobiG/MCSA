# Security baseline and POPIA in code

Moved word for word from `CLAUDE.md` §4 and §5 (operator approval, 28 Nov 2026). These rules are as binding as when they sat in `CLAUDE.md`; only their location changed. `CLAUDE.md` keeps the crisis-path lines inline and points here.

## 4. Security baseline (front + back) — enforced by audit scripts, not intentions

- Secrets: env vars only, validated at startup, `.env` git-ignored, no secret ever in client code or in any `PUBLIC_`/client-exposed variable. Session tokens: httpOnly, Secure, SameSite cookies — never browser storage.
- Every input validated at the boundary with a schema; parameterised queries only; user text rendered as text always (any raw-HTML rendering path = build failure); URLs from user/directory data allowlisted to http/https/mailto/tel and external links get `rel="noopener noreferrer"`.
- CSRF protection on all state-changing routes; security headers (CSP without unsafe-inline scripts, HSTS, nosniff, frame-ancestors none, Referrer-Policy, Permissions-Policy denying camera/mic/geolocation); SRI on any third-party script (goal: zero third-party scripts).
- Rate limiting on auth and write endpoints, **fail-open on the crisis path**: no limiter, outage or error may ever stand between a man and the numbers — the client falls back to the cached card on any failure or timeout (every network call has an explicit timeout).
- Logging: structured, server-side; **no message bodies, no check-in values, no tokens, no cookies, no auth headers ever logged**, front or back. No third-party error/analytics service in this build. Errors surface in UI state.
- Uploads (expert credentials only): validate type/size/extension, store in the access-controlled credential area (Data-Lifecycle type 7), pending experts can reach no user content, verification is a logged human decision.
- Background jobs (broadcast, timeouts, syncs) treat their inputs as untrusted; destructive migrations need a rollback path.
- Dependencies: minimal, pinned, maintainer-checked before adding; one full `npm audit`-equivalent pass before submission. Never write your own crypto/auth — established libraries for password hashing (if passwords exist), field encryption, and the audit hash chain.
- Your own tool hygiene: never use a skip-permissions flag; local MCP servers only; no memory/proxy/hosted-browser MCPs; if any installed hook blocks work these rules allow, STOP and report it — never disable safety tooling yourself.

## 5. POPIA compliance in code (reasoned reading, not legal advice)

Implement, sourced from Data-Lifecycle:
- Consent screens exactly as mocked (A2/A2b): plain-language notice (s18), per-purpose opt-ins recorded as retrievable consent records with timestamp + wording version (s11; burden of proof is ours), **explicit specific consent before any health/special data** — check-ins, presenting issue, crisis features (s26/s27). Withdrawal (s11(2)(b)) recorded and propagates to stop the processing.
- Data-subject rights endpoints: access (s23), correction/deletion (s24) with provenance-based cascade + eligibility check; account deletion genuinely removes the identity link (s13 retention tie).
- De-identify at capture for analytics (s1/s6) — provable via provenance; posts deletable by author; crisis data never reused commercially (s15) and never leaves the clinical firewall.
- Retention durations for clinical/crisis/DM/recording data are **OPEN (clinician + lawyer)** — build retention as per-type config with a visible "retention policy pending sign-off" note in the privacy centre (S2). Do not invent durations.
- Surface in S2: Information Officer contact, right to complain to the Information Regulator, full notice link — copy from the mock-up's consent screen verbatim.
- Organisational items you cannot code (IO registration, s22 breach notification via eServices, PIA, operator agreements, pen-test): list them in the final report as required-before-launch, sourced to Data-Lifecycle.
