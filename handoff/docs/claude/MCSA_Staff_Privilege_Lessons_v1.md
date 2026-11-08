# Staff and professional access: privilege levels, information access and lessons applied (v1, 3 Oct 2026)

**Question (operator):** "Any lessons applied to varying levels of staff/professional accounts, information, info access and privilege?"

**Builds on:**
- `MCSA_APS_Security_Lessons_v1.md`
- `MCSA_Arc_VoiceNote_FactCheck_v1.md`
- `CLAUDE_CODE_BRIEF_Security_Hardening_APS_Lessons.md` (crypto and audit work packages WP-1 to WP-8)
- pro spec P16 (records controls C1–C14)
- the moderator and grootman specs

This doc covers **who can do and see what**, which those don't.

## Limitations first
- **The code facts come from snapshot `0b0dd837`** (read and quoted). The live repo may have moved on.
- **The tier model and the access matrix are my design proposal (judgment).** They need your decisions and, for clinical access, a clinician's.
- **Legal points are an engineering reading.** ⟦LAWYER⟧ items must be confirmed: HPCSA, NHA s17, POPIA s19/s23.
- **NIST standards are US benchmarks, not SA law.** We use them as the state-of-the-art yardstick.
- **Confidence:**
  - **High** on the code facts and quoted standards.
  - **Medium** on the tier design and priorities.

---

## 1. What the build does today (verified in the code)

| Role | What it can reach | Evidence |
|---|---|---|
| **Member** | His own data; his own export (`/api/me/export`) | `rights.ts` |
| **Pending expert** | **Nothing staff-side.** "A pending expert holds an expert role and nothing else: no ticket, no queue, no clinical record" | `authz.ts` header and `isStaff()` |
| **Verified expert (pro)** | `/expert`: on-call, bookings, claim tickets. **Decrypting ticket text needs a claim plus a typed reason**, and is audited | `routes/expert/+page.server.ts:84–92` (`claimed_by !== me` → 403; `clinical.decrypt` audited with the reason) |
| | **Also the distress review queue `/review`** | `review/+page.server.ts:15`: `REVIEWERS = ['moderator','expert','admin']` |
| **Moderator** | `/moderate` (enforcement), `/review` (distress), `/verify` (expert credentials) | `moderate`, `review`, `verify` routes; `api/verify/credentials` = `['moderator','admin']` |
| **Admin** | **Everything moderators can reach** (`/moderate`, `/review`, `/verify`) | Same files |
| **Grootman** | Not built. Proposed with no privileges | Grootman spec / bigbro proposal |
| **System roles** (database) | Monitor: **column-level grants only**. Audit: `SELECT, INSERT` on `audit.log` | `0011_monitor.sql:39–42`; `0002_audit_chain.sql:57` |

**Already strong:**
- **Server-side checks on every staff surface**, with a build audit (`scripts/audit/staff-authz.mjs`) that fails if a staff route skips `requireStaff`.
- **MFA enrolment is forced** for all staff (`needsMfaEnrolment` → `/mfa/enrol`).
- **Role and verification status are read live on every request** (`auth.ts:58–61` joins `accounts`), so demoting someone takes effect on their next click.
- **No in-app screen can change a role.** Moderator and admin accounts are created only by seed or DB tools. The one in-app privilege grant is **verifying an expert** on `/verify` (moderator or admin), which turns a pending pro into a verified one. That's the grant that most needs a second approver (P-7).
- **Justification checkpoints** apply before clinical content is decrypted and before the distress queue opens.
- **Store isolation:** one database credential per store, and the monitor is limited to specific columns.

## 2. Gaps found (verified, each with its evidence)

| # | Gap | Evidence | Why it matters |
|---|---|---|---|
| **P-1** | **Staff sessions are the same as members': 12-hour absolute expiry, no inactivity timeout** | `auth.ts:12`: `SESSION_TTL_MS = 1000*60*60*12`; no idle check in `getSession` | NIST SP 800-63B-4 (26 Aug 2025): at **AAL2**, inactivity timeout "SHOULD be no more than 1 hour" and overall reauthentication "SHOULD be no more than 24 hours". At **AAL3**, "SHALL be no more than 12 hours" and inactivity "SHOULD be no more than 15 minutes". A pro's laptop left open in a shared clinic stays signed in to crisis tickets for up to 12 hours |
| **P-2** | **Staff second factor is TOTP only** (an authenticator-app code) | `mfa.ts` (otplib); `/mfa` | NIST: "OTP authentication is not phishing-resistant", and at AAL2 "Verifiers SHALL offer at least one phishing-resistant authentication option". Impersonation is our top launch threat (voice-note lesson 7) |
| **P-3** | **Admin is a superset** of moderator and verifier. One person can verify experts, moderate, read distress and run the system | Route role lists above | NIST SP 800-53 AC-5 (separation of duties): "no single person should be able to … abuse privileges without someone else being in a position to detect it" |
| **P-4** | **Every verified pro can open the whole distress queue**, not just men he's responsible for | `REVIEWERS` includes `'expert'` | Least privilege (AC-6: access only to what's "necessary to accomplish assigned … tasks"). It may be intended (pros as backup reviewers), so **your decision** |
| **P-5** | **Opening the distress queue logs one event for up to 50 posts** (`review.queue_viewed` with a reason), not one per post read | `review/+page.server.ts:21–28` (`LIMIT 50`) | The man's "who has seen my data" view (`rights.ts:51–54`) can't show that a reviewer read **his** post. That weakens POPIA s23(1) "identity of all third parties … who have, or had, access" (quoted in P16) |
| **P-6** | **No governed process for joining, moving and leaving.** Staff are created by tools, and there's no periodic review of who still holds which role | `tools/seed-demo.mjs`; no role-review job | AC-6(7) "Review of User Privileges"; HPCSA status can change (erased or suspended) after verification |
| **P-7** | **Dangerous actions need no second person:** bulk export, re-identification (WP-1's tool needs only a reason), key operations, future role grants | WP-1 design; no dual-control code | Threshold control is the core APS lesson (L5) |
| **P-8** | **One app process holds all six store credentials** | `db.ts:12–31`: one pool per store, all in one process | Store isolation stops SQL mistakes and the monitor reaching across stores. It **does not** contain a full app-server compromise. That's an honest limit for `docs/security/limits.md` (WP-8) |

## 3. Lessons from Arc/APS applied to privilege

| Arc/APS idea (verified in the earlier docs) | Applied to MCSA staff and pro access |
|---|---|
| **Default-deny isolation;** contracts interact only through explicit "trust domains" | **Relationship-based access:** a pro sees a man's data **only while a care relationship exists** (claimed ticket, confirmed booking, consented referral), and only for its duration. Already true for ticket decryption (claim required); extend it to records (P16), bookings and the distress queue (P-4) |
| **Permissioned, vetted validators** | **Vetting tiers:** access follows verification. Human-verified HPCSA iRegister / SACSSP status (M9), **re-checked periodically**, suspended automatically if a check fails (P-6) |
| **Threshold key held 2-of-3** | **Two-person rule** for the most dangerous powers: role grants, bulk exports, re-identification, key rotation or destruction, and break-glass (P-7) |
| **Policy-limited agent wallets** (spend caps, allow-lists) | **Velocity limits on sensitive reads:** e.g. more than N decrypts or queue opens per shift → alert the clinical lead, and pause the account at a hard cap pending review. Numbers are ⟦CLINICIAN⟧/⟦OPERATOR⟧ to set |
| **Per-purpose keys** (WP-3) | **Purpose-bound code paths:** moderator and admin code never imports the clinical decrypt purposes. Enforce it with an import-boundary audit, like the existing `monitor-boundary` audit |
| **Selective disclosure** (which APS *doesn't* have; we must design it) | **Scoped, time-limited disclosure** to outside parties (auditor, lawyer, Regulator, court): an export of exactly the requested items, redacted, watermarked with the recipient, and logged; access expires |
| **Irreversibility moves controls earlier** | **Step-up re-authentication** (passkey) right before high-risk actions: decrypt, export, role change, approving a sanction, re-identification |
| **Single-issuer dependency** | **No god account:** at least 2 admins; **admin doesn't automatically include clinical access**; a sealed break-glass account (see §4) |
| **Honest stated limits** | **Two-way transparency:** staff see "what the system watches you for" (moderator spec ST1). Men see "who has seen my record" (P16 C7), with **per-item** logging to feed it (P-5) |

## 4. Proposed privilege tiers (my design; needs your decisions)

| Tier | Who | Can see | Can't see | Sign-in and session | Vetting |
|---|---|---|---|---|---|
| **T0 Member** | Men | Own data; own access log | Anyone else's private data | Passphrase; 12 h (unchanged; friction is a mission decision, per Risk Plan §7.4) | Age attestation |
| **T1 Grootman** | Peer mentors | Own pairing threads only | Clinical data, tickets, queues | Member-level + MFA | Screening and training (grootman spec G2–G3) |
| **T2 Moderator** | Moderators | Posts and reports in their queues; **distress items one at a time, each logged** | Identity documents, clinical records, ticket text | **AAL2+:** passkey preferred, TOTP as fallback; **inactivity ≤ 1 h**, overall ≤ 12 h | Screening (M1) |
| **T3 Pending pro** | Unverified professionals | Own onboarding only | Everything else (as built) | MFA | Credentials submitted |
| **T4 Verified pro** | GPs, psychologists, psychiatrists, social workers | **Only men in an active care relationship;** ticket text after claim + reason (as built) | Other pros' patients (distress queue: **allowed**, operator 3 Oct; each item logged) | **AAL3-style:** passkey required; **inactivity ≤ 15 min**; overall ≤ 12 h | HPCSA/SACSSP verified by a person; **re-checked periodically** |
| **T5 Clinical lead** | Supervising clinician | Case review **with reason**; samples of pros' access for quality checks | Bulk exports without a second approver | As T4 | As T4, plus appointment by the operator |
| **T6 Admin** | Operations (at least 2 people) | Accounts, configuration, metrics, the **pseudonymised** audit log | **Clinical content by default**; can't approve their own role change | As T4 | Background check ⟦LAWYER⟧ |
| **T7 Break-glass** | Sealed emergency account | Anything, **time-boxed** | — | Credential split 2-of-3; every use alerts all admins and the clinical lead; reviewed within 24 h; tested quarterly | Ceremony documented |
| **System** | Monitor, audit | As granted by column (as built) | Content | No interactive sign-in | — |

**Data classes × tiers (summary):**
- Identity: T0 own; T7.
- Clinical content: T4 only within a care relationship; T5 with reason; T7.
- Post text: T2, T5.
- Distress items: T2, T5, plus T4 only on the rota.
- Audit log: T6 pseudonymised only; re-identification needs 2 people.
- Credentials: T2/T6 verifiers; never the pro himself.

## 5. What to build, in order

| # | Change | Fixes | New dependency? | When |
|---|---|---|---|---|
| 1 | **Per-item logging on the distress queue:** log each item a reviewer actually opens (expand-to-read), with item ID and account reference, so it appears in the man's access log | P-5 | No | **Now** (fits F-008's `/review` rework) |
| 2 | **Role-specific sessions:** inactivity timeout for staff (moderator ≤ 1 h, pro and admin ≤ 15 min), overall ≤ 12 h; sign out of all sessions on role or status change | P-1 | No | **Now** |
| 3 | **Separation of duties in code:** admin no longer implies `/review` or clinical access; a verifier can't verify a pro they recruited (record who recruited them) | P-3 | No | Pilot |
| 4 | **Two-person approval** for role grants, bulk export, re-identification and key operations (a pending request that a different admin approves; both audited) | P-7 | No | Pilot |
| 5 | **Joiner/mover/leaver and quarterly access review:** a report listing every staff role, last use and verification date; remove unused access; scheduled HPCSA/SACSSP re-check | P-6 | No | Pilot |
| 6 | **Velocity alerts** on decrypts and queue opens per shift | Lesson 4 | No | Pilot (numbers ⟦CLINICIAN⟧) |
| 7 | **Passkeys (WebAuthn) for staff,** required for pros and admins, plus step-up before high-risk actions | P-2 | **Probably yes** (a WebAuthn library, CLAUDE.md §12.3) | Before real users |
| 8 | **Break-glass account** with a split credential and a documented ceremony | Lesson 8 | Maybe (key vault, §12.2) | Before real users |
| 9 | **Distress-queue access for pros:** kept (operator, 3 Oct); safeguards #1, #6 and #7 are mandatory | P-4 | No | Decided |
| 10 | **Document the limit** that one app process holds all store credentials; long-term option: split services | P-8 | — | Now (WP-8 text); split later |

Each becomes its own Claude Code brief (one job per brief, tests first), the same way as the crisis-path briefs.

## 6. Operator decisions (3 Oct 2026)
1. **Verified pros keep access to the distress queue, as today.** Read as "yes, as now". Tell me if you meant "only on a rota". Safeguards that become mandatory because of this: per-item logging (#1), velocity alerts (#6) and step-up before opening items (#7).
2. **Admins:** two people, still to be found. **Admins have no clinical access by default.** Clinical access only through T5 or T7.
3. **Clinical lead (T5):** yes, in the pilot; person still to be found.
4. **Timeouts accepted:** pros and admins 15 minutes idle; moderators 1 hour; everyone 12 hours overall.
5. **Passkey dependency approved** under CLAUDE.md §12.3. Library checked below.

### Passkey library check (verified 3 Oct 2026)
**Recommended: SimpleWebAuthn** (`@simplewebauthn/server` 14.0.3 + `@simplewebauthn/browser` 14.0.0).

| Check | Result | How verified |
|---|---|---|
| Current and maintained | Server 14.0.3, published **25 Sept 2026**; releases 13.3.3 (26 Aug), 14.0.0 (2 Sept), 14.0.1, 14.0.2, 14.0.3 | `npm view … time` |
| Licence | **MIT** (browser package too). All 26 installed packages are MIT, BSD-3-Clause, Apache-2.0 or 0BSD, compatible with our MIT/ISC set | `npm view`; scratch `package-lock.json` |
| Size | **26 packages** in total, including transitive dependencies (server + browser) | Scratch install |
| Known vulnerabilities | **`npm audit`: 0** (info 0 / low 0 / moderate 0 / high 0 / critical 0) at 14.0.3. The past advisory **GHSA-6hxq-p678-4hr2** (LOW 3.5: attestation chain not checked against a trust anchor) affected older versions, reported as "<=13.3.1" in a public issue; the patched version was not confirmed from the advisory page itself | `npm audit --json` in scratch; GitLab advisory DB |
| Node support | `engines: node >=20`; the v14 release notes say "Node LTS 22.x and higher". Our Docker image is `node:22-bookworm-slim` | `npm view`; GitHub release notes; Dockerfile |
| API | `generateRegistrationOptions`, `verifyRegistrationResponse`, `generateAuthenticationOptions`, `verifyAuthenticationResponse` | `require()` in scratch |
| Post-quantum | v14 adds ML-DSA-44/65/87 passkey support "for compatible runtimes" | Release notes |
| **Risk** | **One npm maintainer** (`iamkale`): a single-maintainer dependency on the sign-in path | `npm view … maintainers` |

**Mitigations for the risk:**
- pin exact versions;
- commit the lockfile;
- Dependabot/OpenSSF Scorecard checks (B8);
- keep TOTP as the fallback for moderators;
- review each upgrade's changelog before merging.

**Note:** I installed it only in a throwaway scratch folder to check it. Nothing has been added to the MCSA repo; that happens in the Claude Code brief.

## Sources
- NIST SP 800-63B-4 (updated 26 Aug 2025): https://pages.nist.gov/800-63-4/sp800-63b.html
- NIST SP 800-53 r5 AC-6 (least privilege and enhancements): https://csf.tools/reference/nist-sp-800-53/r5/ac/ac-6/
- NIST SP 800-53 r5 AC-5 (separation of duties; secondary summary): https://www.upguard.com/compliance/nist-sp-800-53/ac/ac-5
- Project docs: Pro spec P16 (NHA s17, POPIA s23 quotes); `MCSA-Risk-Mitigation-Action-Plan-v2.docx` §7.4, §8; Moderator spec (ST1, M1, M9); Grootman spec (G2–G3); APS lessons; voice-note fact-check; security hardening brief
- Repo snapshot `0b0dd837`: `src/lib/server/authz.ts`, `auth.ts:12, 58–61`, `db.ts:12–31`, `mfa.ts`, `rights.ts:51–54`, `src/routes/expert/+page.server.ts:84–92`, `src/routes/review/+page.server.ts:15, 21–28`, `src/routes/verify/+page.server.ts:13`, `src/routes/api/verify/credentials/[id]/+server.ts`, `db/migrations/0002_audit_chain.sql:57`, `0011_monitor.sql:39–42`
