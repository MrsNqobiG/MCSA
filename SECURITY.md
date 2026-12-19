# Security Policy

*Drafted by Gemini (batch 00), checked 19 Dec 2026 against the repo (L714): every claim names its source or carries a marker; worklist #120 (S-032, P1-20). The contact address is the operator's to set.*

> **Need personal support right now?** This mailbox is for technical security reports only and is not monitored as a crisis line. Open `/help` in the app for South African crisis and emergency contacts (works offline, without an account, and without JavaScript).

> **Status:** Men's Conference SA (MCSA; company registration in progress, per `docs/submission/HONESTY_REPORT.md`) is in pre-launch development using **synthetic data only**. Nothing here is deployed for real members yet. ⟦COPY-UNREVIEWED⟧

## Reporting a vulnerability

Report security, privacy, or system-safety issues privately to:

- **Email:** ⟦OPEN-OPERATOR: security contact address⟧

Please do **not** open a public GitHub issue, pull request, or discussion for an unpatched vulnerability.

Include what you can so we can reproduce and fix the issue quickly:
- Affected route, file, workflow, or component (for example `/help`, service worker, API route, database role, or CI workflow)
- Clear step-by-step reproduction instructions or a minimal proof of concept against synthetic data
- Impact assessment (which safety or privacy boundary is affected)
- Any suggested fix or mitigation, if you have one

Do **not** include any real person's personal information, health information, passphrase, recovery code, or live credential in your report.

## Response and remediation timeframes

⟦OPEN-OPERATOR: set and approve acknowledgement, triage, and remediation timeframes per severity tier. ASVS 5.0 15.1.1 (remediation time frames for vulnerable components) is recorded as a GAP in `docs/standards/asvs-5.0-map.md`; these timeframes would close it⟧

Until those timeframes are formally signed off by the operator, reports to ⟦OPEN-OPERATOR: security contact address⟧ are triaged on a best-effort basis with crisis-path and data-isolation issues handled first.

## Highest-priority scope

Reports affecting the following invariants are treated as top priority:

1. **Crisis-path availability and fail-open behaviour (STPA / system safety):** anything that blocks, rate-limits, delays, corrupts, or puts AI/ML on `/help`, the offline crisis card (≤50 KB, zero JS), A7/A8 crisis routing, or `/api/crisis/tickets`.
2. **Store isolation and clinical confidentiality:** any cross-store read/write across the four-plus-one database schemas (`operational`, `clinical`, `analytics`, `audit`, `channel`) or the metadata-only `monitor` schema (`db/migrations/0011_monitor.sql`), any bypass of clinical AES-256-GCM field encryption or decryption holds/lockdowns, or any leakage of message bodies, check-in values, tokens, or sensitive-room membership into logs, analytics, or client caches.
3. **Authentication, authorisation, and POPIA controls:** any bypass of deny-by-default staff RBAC, MFA/passkey enforcement, session rotation, CSRF/origin checks, explicit special-information consent gates, or s23/s24 access and deletion cascades.
4. **Audit-log integrity:** any way to alter, reorder, fork, or suppress entries in the append-only hash-chained `audit.log`.
5. **Communications and offline resilience:** service-worker cache poisoning, stale crisis-card pinning, host/proxy error pages served in place of `/help`, or offline-queue leakage on shared devices.
6. **Cryptography and post-quantum readiness:** weaknesses in key management, key rotation (`CLINICAL_FIELD_KEY`), session/cookie cryptography, or edge TLS configuration once hosted (a hybrid post-quantum key exchange is a planned check, S-544 in `docs/plan/v2-worklist.md`; nothing is configured yet).
7. **Supply chain and CI/CD (SLSA ⟦NEEDS-SOURCE: NIST SSDF is named in no project document⟧):** unpinned actions/images, install-script execution, dependency vulnerabilities, SBOM/provenance tampering, or workflow permission escalation.

## Rules of engagement

- Test **only** against a local build or an explicitly authorised synthetic test environment.
- **Never** test against real people's accounts or personal data.
- **Never** run denial-of-service, volumetric flood, or resource-exhaustion tests against `/help`, crisis-ticket endpoints, or shared infrastructure.
- **Never** use social engineering, phishing, or physical attacks against MCSA team members, moderators, or clinicians.
- Avoid automated high-volume scanning against hosted demo environments.

⟦LAWYER-UNSIGNED: formal safe-harbour language and alignment with South African law, including POPIA section 22 breach-notification procedures and the Cybercrimes Act⟧

## Supported versions

MCSA has not made a production release yet. Security fixes apply to the active development branches prior to launch; once a production release is cut, supported release lines will be listed here.

## Out of scope

- Missing security controls already listed openly in `docs/submission/HONESTY_REPORT.md` and `docs/standards/asvs-5.0-map.md` (unless you have found a new exploit path or a regression against a claimed control).
- Browser limitations outside a PWA's control (such as Android `FLAG_SECURE` screenshot blocking).
- Findings that rely solely on self-XSS or physical access to an already-unlocked device with valid credentials, unless they bypass MCSA's explicit log-out/deletion wipe rules.
