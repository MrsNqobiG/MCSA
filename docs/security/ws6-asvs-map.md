# Workstream 6 against OWASP ASVS 5.0.0

*Written 11 Nov 2026 by session A (WS6). Source: the OWASP ASVS 5.0.0 chapters read from the official repository (github.com/OWASP/ASVS, folder `5.0/en`): V3 Web Frontend Security, V8 Authorization, V11 Cryptography, V14 Data Protection, V16 Security Logging and Error Handling. V2 (Validation and Business Logic) was not read, so rate-limit requirements there are not mapped. ASVS is in the MCSA Resource Catalogue as **Adopted**. This is an engineering self-assessment, not an audit or a certification: nothing here says the app "is secure" or "complies".*

Each row gives the requirement, its ASVS level, what WS6 built against it, and the test that shows it. "Gap" means the build does not meet it yet.

## 1. "Who has seen my record" (N33, `/privacy/access`, L350)

| ASVS | Level | What WS6 does | Evidence |
|---|---|---|---|
| V16.3.2: log authorization decisions, including access to sensitive data, without logging the data | L2/L3 | Every staff screen that shows a man's data writes one `record.read` audit entry naming the men on it; help-request reads, documents viewed and registration reveals are logged as their own events. No content is logged. | `tests/tier1/access-log.test.ts` |
| V14.2.4: access controls over sensitive data in logs | L2 | His list is built server-side from the audit log and shows only role, purpose and time: never the reader's id, the typed reason or another man. | `tests/tier1/access-log.test.ts`; `tests/e2e/access-log.spec.ts` (checks the page data too) |

ASVS has no requirement for a subject-facing access view; this goes beyond it.

## 2. Hash-chained audit log and "Check the chain" (N73, `/admin/chain`, L351)

| ASVS | Level | What WS6 does | Evidence |
|---|---|---|---|
| V16.4.2: logs protected from unauthorized access and modification | L2 | The chain itself predates WS6 (append-only, database triggers). WS6 adds an admin check that walks it and reports intact or broken, with no content. | `tests/tier1/chain-check.test.ts` (a changed entry and a gap in the order are both caught) |
| V16.2.1: each entry has when, where, who and what | L2 | The `audit.chain_checked` entry carries who pressed, the count, the time and the result. | same |

## 3. Decryption hold, lockdown and break-glass (AD-18, S5, L352, L358)

| ASVS | Level | What WS6 does | Evidence |
|---|---|---|---|
| V14.2.6: return only the minimum sensitive data | L3 | One help request or one registration number per read, each logged before it is shown. | `tests/tier1/decrypt-guard.test.ts`; `tests/tier1/verify-reveal.test.ts` |
| V8.4.2: admin interfaces need more than one layer | L3 | Admin pages need the admin role checked server-side, plus a second factor. A hold is released by a different admin; a lockdown ends only when two different admins agree (enforced by a database trigger). | `tests/tier1/lockdown.test.ts`; `tests/e2e/admin-*.spec.ts`; `tests/e2e/lockdown.spec.ts` |
| V16.5.3: fail securely | L2 | **Deliberate exception:** if the guard cannot count (a store down), an expert's read of a help request goes ahead, logged, and is counted as a fail-open. This keeps a man's care reachable (CLAUDE.md §2). Since L365 the exception is narrow: a known hold still refuses, this process's own count still holds an account past the rate and still starts the all-staff lockdown, break-glass stays once per ticket, and a registration number (not care) is refused until the guard can count. | `tests/tier1/decrypt-guard.test.ts`; `tests/tier1/guard-blind.test.ts` |

The rate itself is the auditor's to set (still OPEN). ASVS's rate-limit requirements are in V2, which this map does not cover.

## 4. Evidence export (S6, L357)

| ASVS | Level | What WS6 does | Evidence |
|---|---|---|---|
| V16.4.3: logs sent to a logically separate system | L2 | Partly: an admin exports a range of the chain as a file that can be checked with no server or database — on the command line (`tools/verify-evidence.mjs`) or, since L370, in the admin's own browser (`/admin/security/verify`); both share one rule module. Since L365 the checker refuses a file whose stated count does not match, says PARTIAL for a capped export, and prints both ends to compare with the live chain; a file alone still cannot show entries cut from its ends. There is no continuous shipping to a separate system. **Gap.** | `tests/tier1/evidence.test.ts`; `tests/unit/verify-evidence-cut.test.ts` |
| V16.1.1: a log inventory (storage, access, retention) | L2 | **Gap:** retention is OPEN for the lawyer (`docs/legal/s22-breach-notice-template.md`). | — |

## 5. Watchers S1–S4 (`/admin/security`)

ASVS puts alerting and correlation out of scope (V16.3, introduction). The nearest requirements are V16.3.3 (log attempts to bypass controls) and V16.3.4 (log security-control failures); both are met by the audit events the watchers read. Their thresholds are proposals tested on synthetic traffic only.

## 6. Security headers (L359)

| ASVS | Level | What WS6 does | Evidence |
|---|---|---|---|
| V3.4.1: HSTS on all responses, at least a year | L1 | Every response from the app, including the busy page and the cross-origin refusal. | `tests/e2e/help-csp.spec.ts` |
| V3.4.3: CSP with `object-src 'none'` and `base-uri 'none'`, using hashes or nonces | L2 | `/help`: `default-src 'none'`, `script-src 'none'`, its one style block by hash, and `object-src`, `base-uri`, `form-action` and `frame-ancestors` all `'none'`. App pages: SvelteKit nonce-based CSP (`base-uri 'self'`). | `tests/unit/help-csp.test.ts`; `tests/e2e/help-csp.spec.ts` |
| V3.4.4: nosniff on all responses | L2 | Yes, including the worker's own answers. | same |
| V3.4.5: Referrer-Policy | L2 | `same-origin` on every response from the app. | — (set in `secure()`, `src/hooks.server.ts`; no test of its own) |
| V3.4.6: `frame-ancestors` on every response | L2 | Pages and `/help` in their own policy. Since L365, any answer with no policy of its own (the JSON API, refusals and errors included) gets `Content-Security-Policy: frame-ancestors 'none'`. | `tests/e2e/help-csp.spec.ts` |
| V3.4.7: a CSP violation report location | L3 | Not built: no third-party service, by design. | — |
| V3.4.8: Cross-Origin-Opener-Policy | L3 | Not built. | — |

## 7. Registration numbers, one at a time (L362–L364)

| ASVS | Level | What WS6 does | Evidence |
|---|---|---|---|
| V14.2.6: show a sensitive value only when the user asks | L3 | The queue decrypts nothing; one number is revealed per press. | `tests/e2e/verify-reveal.spec.ts` |
| V16.3.2 and V16.2.5: log the read, never the value | L2/L3 | `registration.decrypt` holds the expert, the reason and the role, never the number. | `tests/tier1/verify-reveal.test.ts` |
| V8.2.3: field-level permissions | L2 | Only moderators and admins, only for an expert still in review, and never without the queue's reason. | same |
| V14.3.2: `Cache-Control: no-store` on sensitive responses | L2 | Every answer that does not set its own cache header is `private, no-store` (L941); staff pages and the privacy centre always, whatever they set, redirects included (L365). These pages say `no-cache`, so that Back keeps what he typed; their own HTML is the same for everyone: `/`, `/tools`, `/welcome/…`, `/settings/contact`, `/better-man/lookback`, `/goals`, `/goodbye`, `/wins/new`, `/bookings/share`, `/bookings/questions` (L949). What such a page fetched for him afterwards can come back with it on the same phone while nobody has logged out there: a sign-in that ended by itself is noticed only when the page asks again. `/help` keeps its public cache: it holds no personal data. | `tests/unit/every-answer.test.ts`, `tests/e2e/help-csp.spec.ts` |

## What this map does not cover

- V2 (Validation and Business Logic), including its rate limits.
- Every chapter outside V3, V8, V11, V14 and V16.
- Whether code that WS6 did not write meets ASVS.
- Anything a penetration test would find. No pen-test has been done.
