# OWASP ASVS 5.0.0 — requirement-by-requirement evidence map

*Drafted 2 Oct 2026 by the build (a Claude Code agent) for the operator. Code state: branch `build/st5` at commit `e3942a1`; the uncommitted working-tree changes at the time (`package.json`, `package-lock.json`, `.gitignore`, `.github/workflows/mutation.yml`, `tools/mutation-run.mjs` and two docs) are mutation-testing tooling and documentation, not app code.*

## Read this first

- **This is the build's self-assessment. It is not an audit, a penetration test or a certification.** Nobody independent has checked it. It must not be quoted as "MCSA meets ASVS Level 1/2/3".
- **MET means only this: evidence in the repository shows the requirement is satisfied.** It does not mean the deployed system behaves that way, that the evidence is complete, or that a tester would agree. Where the evidence is a test, MET also assumes that test runs green in CI.
- **How the evidence was gathered:** by reading the code, configuration, migrations, tests, audit scripts and docs on 2 Oct, and by targeted searches (grep) for patterns and for their absence. Every cited path was checked to exist. Line numbers are for `e3942a1` and will drift. Nothing was run against a deployment. A few claims rest on a library's behaviour, read from `node_modules` on that day (e.g. the WebAuthn challenge length, otplib's CSPRNG, adapter-node serving static files before the hooks run); those rows say so.
- **"N/A" claims were checked by search, not assumed.** A search can miss what it was not written to find.
- **Requirement texts are summarised in at most 12 words**, not reproduced. The ID links each row to the official wording.

## Source and scope

- **Standard:** OWASP Application Security Verification Standard 5.0.0, `github.com/OWASP/ASVS`, commit `cdc8a0f`, directory `5.0/en` (the 17 chapter files), fetched 2 Oct 2026.
- **Scope:** every Level 1 and Level 2 requirement in all 17 chapters (70 + 183 = 253 rows), plus every Level 3 requirement in V6 Authentication, V7 Session Management and V8 Authorization (19 rows), at the operator's request (auth and the crisis path). **272 rows in all.** Other Level 3 requirements are out of scope and not listed.
- **The level column** is the requirement's own ASVS level, copied from the source.

## Status vocabulary (exactly one per row)

| Status | Meaning |
|---|---|
| **MET** | Evidence in the repo (file:line, test or audit script) shows the requirement is satisfied. |
| **PARTIAL** | Some evidence; the row says what is missing. |
| **GAP** | No evidence, or contrary evidence; the row says what would close it. |
| **N/A** | Genuinely not applicable to this app; the row says why (with the search that shows absence). |
| **ORG** | An organisational or deployment control the code cannot show (hosting TLS, egress rules, clock sync…); the row names who must evidence it. |

## Summary

| Chapter | Rows | MET | PARTIAL | GAP | N/A | ORG |
|---|---:|---:|---:|---:|---:|---:|
| V1 Encoding and Sanitization | 27 | 9 | 0 | 0 | 18 | 0 |
| V2 Validation and Business Logic | 11 | 3 | 7 | 1 | 0 | 0 |
| V3 Web Frontend Security | 19 | 10 | 5 | 1 | 3 | 0 |
| V4 API and Web Service | 10 | 1 | 2 | 0 | 6 | 1 |
| V5 File Handling | 9 | 6 | 1 | 1 | 1 | 0 |
| V6 Authentication | 47 | 16 | 9 | 12 | 10 | 0 |
| V7 Session Management | 19 | 8 | 3 | 6 | 2 | 0 |
| V8 Authorization | 13 | 6 | 3 | 3 | 1 | 0 |
| V9 Self-contained Tokens | 7 | 4 | 1 | 0 | 2 | 0 |
| V10 OAuth and OIDC | 29 | 0 | 0 | 0 | 29 | 0 |
| V11 Cryptography | 14 | 9 | 1 | 3 | 1 | 0 |
| V12 Secure Communication | 9 | 1 | 2 | 0 | 2 | 4 |
| V13 Configuration | 13 | 6 | 6 | 0 | 0 | 1 |
| V14 Data Protection | 9 | 3 | 6 | 0 | 0 | 0 |
| V15 Secure Coding and Architecture | 13 | 5 | 5 | 2 | 1 | 0 |
| V16 Security Logging and Error Handling | 16 | 5 | 8 | 3 | 0 | 0 |
| V17 WebRTC | 7 | 0 | 0 | 0 | 7 | 0 |
| **Level 1** | **70** | **43** | **11** | **3** | **11** | **2** |
| **Level 2** | **183** | **43** | **45** | **21** | **70** | **4** |
| **L1 + L2** | **253** | **86** | **56** | **24** | **81** | **6** |
| **Level 3 subset (V6–V8)** | **19** | **6** | **3** | **8** | **2** | **0** |
| **All rows in scope** | **272** | **92** | **59** | **32** | **83** | **6** |

Of the 172 Level 1 + Level 2 rows that apply (everything except N/A), **86 are MET on repo evidence**. The rest are PARTIAL, GAP or ORG. That ratio is not a compliance score: ASVS has no partial credit, and a single GAP at a level means the level is not met.

## Found while mapping

A keyword search of `docs/submission/HONESTY_REPORT.md`, `BUILD_LEDGER.md` and `SESSION_STATE.md` on 2 Oct found **none of these recorded as a gap**. Some of the features are recorded (for example the SBOM step and the `?why=` reason), but not the weakness. They are listed here so they reach the ledger:

1. **A stolen session can become a permanent takeover.** Recovery codes can be regenerated with nothing but the current session (`src/routes/recover/+page.server.ts:29-33`). New codes then reset the passphrase (7.5.1). A member of staff can likewise add a passkey with only a session.
2. **Per-IP limits are global in production.** Behind Fly's proxy `ADDRESS_HEADER` is not set, so every client shares one address: the sign-up limit (60 per hour) applies to the whole country at once (15.3.4). The PROPOSED Render blueprint sets `ADDRESS_HEADER=CF-Connecting-IP` (L930), unproven until the first-deploy check (`docs/deploy/render-setup.md` §5).
3. **Some responses skip the security headers.** Static assets are served before `hooks.server.ts` runs, and SvelteKit 3 answers a cross-site form post (its own CSRF 403) before the hook too; neither carries HSTS, nosniff, X-Frame-Options or a CSP. The hook's own 503 and API-CSRF 403 answers carry them through `secure()` (L359), and `/help` sends its own policy (3.4.x).
4. **Sessions never time out for inactivity.** The only limit is a 12-hour absolute lifetime, staff included (7.3.1).
5. **No staff page has a sign-out control** (7.4.4).
6. **One key does four jobs.** `CLINICAL_FIELD_KEY` also encrypts TOTP secrets, registration numbers and the sign-in half-state tokens. Those tokens carry no purpose binding (9.2.2, 11.1.1). `SESSION_SECRET` is required at start-up but used nowhere (13.3.1).
7. **A TOTP code is accepted for up to about 90 s**, against the 30 s ASVS sets (6.5.5).
8. **The SBOM leaves out code that ships.** It is generated with `--omit dev`, so SvelteKit, Svelte and devalue are missing although they run on the server (15.1.2).
9. **Production uploads stop at 1 MB, not 5 MB.** The image's `BODY_SIZE_LIMIT` (1 MB) caps credential uploads below the 5 MB the code documents (5.1.1).
10. **Staff justification text travels in URLs.** It is in the query string on `/review`, `/moderate` and `/verify`, and unbounded free text in the audit chain on `/expert` (14.2.1, 16.2.5).

## Per-chapter tables

### V1 Encoding and Sanitization

*27 rows · MET 9 · PARTIAL 0 · GAP 0 · N/A 18 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 1.1.1 | L2 | Decode input to canonical form once, before validation | **MET** | No hand decoding anywhere in `src` (grep `decodeURI`/`unescape`: none); SvelteKit parses URL, JSON and form bodies once, then zod validates the parsed value (e.g. `src/routes/api/posts/+server.ts`). |
| 1.1.2 | L2 | Encode output as the final step, by the interpreter | **MET** | Svelte escapes at render time; raw-HTML paths fail the build (`scripts/audit/no-raw-html.mjs`); SQL values are bound by the `pg` driver, never concatenated. |
| 1.2.1 | L1 | Context-relevant output encoding for HTML, attributes, headers | **MET** | Svelte text/attribute interpolation only (no `{@html}`, enforced by `scripts/audit/no-raw-html.mjs`); header values are fixed or generated (`src/routes/api/me/export/+server.ts:14`, `src/routes/api/verify/credentials/[id]/+server.ts:20`); `tests/e2e/adversarial-api.spec.ts:40` (hostile strings, nothing echoed). |
| 1.2.2 | L1 | Encode untrusted data in URLs; only safe URL schemes | **MET** | Directory links allowlisted to http/https (`src/routes/directory/+page.server.ts:25,58`); `tel:`/`wa.me` links built from digits only (`:52`); external links carry `rel="noopener noreferrer"` (`src/routes/directory/+page.svelte:41,54`). |
| 1.2.3 | L1 | Encode when building JavaScript or JSON content | **MET** | All API bodies via SvelteKit `json()`/`JSON.stringify`; page data serialised by SvelteKit (devalue, patched to 5.9.4 — `BUILD_LEDGER.md:1277`); no string-built script. |
| 1.2.4 | L1 | Parameterised queries against SQL injection | **MET** | Every `pg` query binds `$n` parameters; the four interpolated SQL fragments are code constants, not input (`src/lib/server/dm.ts:23`, `src/lib/server/feed.ts:69,86`, `src/lib/server/rally.ts:64`). Scan done 2 Oct by script; no standing audit enforces it. |
| 1.2.5 | L1 | Protect against OS command injection | **N/A** | No `child_process`/exec anywhere in `src` (grep: none). The app makes no OS calls. |
| 1.2.6 | L2 | Protect against LDAP injection | **N/A** | No LDAP (package.json; grep: none). |
| 1.2.7 | L2 | Protect against XPath injection | **N/A** | No XML/XPath (package.json; grep: none). |
| 1.2.8 | L2 | Configure LaTeX processors securely | **N/A** | No LaTeX processing. |
| 1.2.9 | L2 | Escape special characters in regular expressions | **N/A** | No `RegExp` built from runtime input in `src` (grep `new RegExp`: none); all patterns are literals. |
| 1.3.1 | L1 | Sanitise WYSIWYG HTML with a vetted library | **N/A** | No rich-text input; posts and DMs are plain text rendered as text. |
| 1.3.2 | L1 | Avoid eval and dynamic code execution | **MET** | grep `eval(`/`new Function(` in `src`, `tools`, `scripts`: none; CSP has no `unsafe-eval` (`vite.config.ts:31-46`). |
| 1.3.3 | L2 | Sanitise data for dangerous contexts; trim over-long input | **MET** | File paths use server UUIDs only; the user's filename yields only an allowlisted extension (`src/lib/server/experts.ts:59-69`); read path prefix-checked (`:131`); zod max lengths on every body. |
| 1.3.4 | L2 | Sanitise user-supplied SVG | **N/A** | Uploads accept only PDF/JPEG/PNG by magic bytes (`src/lib/server/experts.ts:31-36`); no SVG accepted anywhere. |
| 1.3.5 | L2 | Sanitise Markdown, CSS, BBCode or similar user content | **N/A** | User text is never interpreted as markup of any kind. |
| 1.3.6 | L2 | Protect against server-side request forgery | **N/A** | The server never requests a user-supplied URL: no `fetch` in `src/lib/server` or `src/routes`; the only outbound call is the Anthropic SDK to its fixed endpoint (`src/lib/server/ai/provider.ts`). |
| 1.3.7 | L2 | Prevent template injection from untrusted input | **N/A** | Svelte templates are compiled at build time; none is built from input. (The LLM prompt built from reported-post text in `src/lib/server/ai/prompt.js` is a prompt-injection surface ASVS does not cover; its output is schema-validated.) |
| 1.3.8 | L2 | Sanitise input to JNDI queries | **N/A** | Not Java; no JNDI. |
| 1.3.9 | L2 | Sanitise content sent to memcache | **N/A** | No memcache or other cache server. |
| 1.3.10 | L2 | Sanitise format strings | **N/A** | No `util.format`/printf-style formatting of input; the logger uses `JSON.stringify` (`src/lib/server/log.ts:21`). |
| 1.3.11 | L2 | Sanitise input to mail systems | **N/A** | The app sends no mail; the optional recovery e-mail was never built (`BUILD_LEDGER.md:163`). |
| 1.4.1 | L2 | Memory-safe string and buffer handling | **N/A** | Managed runtime (Node/TypeScript); native code only inside the `argon2` library. |
| 1.4.2 | L2 | Prevent integer overflows | **N/A** | Managed runtime; numeric inputs are range-bounded by zod anyway (e.g. `src/routes/api/checkin/+server.ts`). |
| 1.4.3 | L2 | Release memory; no dangling pointers | **N/A** | Garbage-collected runtime. |
| 1.5.1 | L1 | Disable XML external entities | **N/A** | No XML parser in the dependency tree used by the app (grep `xml2js`/`DOMParser`/`sax`: none). |
| 1.5.2 | L2 | Safe deserialisation of untrusted data | **MET** | Only `JSON.parse` + zod on input; sealed tokens are parsed only after AES-GCM authentication (`src/lib/server/mfa.ts:33-40`); the devalue `__proto__` bypass was patched (`BUILD_LEDGER.md:1277`). |

### V2 Validation and Business Logic

*11 rows · MET 3 · PARTIAL 7 · GAP 1 · N/A 0 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 2.1.1 | L1 | Documentation defines input validation rules per data item | **PARTIAL** | The rules exist as zod schemas at every API boundary (e.g. `src/routes/api/crisis/tickets/+server.ts:14-18`) and in `docs/gate0/04-signin-recovery-design.md` (handle, passphrase); there is no consolidated validation specification. |
| 2.1.2 | L2 | Documentation defines consistency rules for combined data items | **GAP** | None found. Close: write the few cross-field rules down (booking day/time, reply parent/room, rally state). |
| 2.1.3 | L2 | Business-logic limits documented per user and globally | **PARTIAL** | Some limits are documented config (`config/dm.v0.json`, `config/rally.v0.json`, `config/load-shed.v0.json`; `docs/gate0/04-signin-recovery-design.md:28-31`); the per-endpoint write limits exist only in code (`limited(...)` calls). |
| 2.2.1 | L1 | Positive validation of business expectations | **MET** | zod enums, lengths and ranges on every API body (e.g. `src/routes/api/profile/avatar/+server.ts`, `src/routes/api/reports/+server.ts`); `tests/e2e/adversarial-api.spec.ts:40` sends hostile values to every endpoint. |
| 2.2.2 | L1 | Validation enforced at a trusted server layer | **MET** | All validation runs in `+server.ts` handlers and form actions; the client is never relied on. |
| 2.2.3 | L2 | Combinations of related items checked as reasonable | **PARTIAL** | Some cross-checks exist (a booking only with a verified expert, `src/lib/server/bookings.ts:18`; rally state checks, `src/lib/server/rally.ts:64`), but with no documented rule set (2.1.2) completeness cannot be shown. |
| 2.3.1 | L1 | Business flows only in expected step order | **MET** | The second factor needs the sealed step-one token (`src/routes/signin/+page.server.ts:36`, `src/routes/mfa/+page.server.ts:29-30`); enrolment needs its sealed secret (`src/routes/mfa/enrol/+page.server.ts:34-35`); the crisis-ticket lifecycle is model-tested against one state table (`tests/tier1/crisis-ticket-model.test.ts`, `config/crisis-ticket-lifecycle.v0.json`). |
| 2.3.2 | L2 | Business-logic limits implemented as documented | **PARTIAL** | Limits are an in-memory, per-process map (`src/lib/server/http.ts:9-16`): not shared across machines, reset on restart; sign-in has no per-IP bucket although `docs/gate0/04-signin-recovery-design.md:30` documents one. |
| 2.3.3 | L2 | Transactions: operations succeed fully or roll back | **PARTIAL** | Sign-up and code regeneration are transactions (`src/lib/server/identity.ts:50-92,163-174`); recovery (`:147-155`) and the s24 purge across stores (`src/lib/server/rights.ts:103-106`) are separate statements with no transaction (also `docs/benchmarks/gap-report.md` §9). |
| 2.3.4 | L2 | Locking prevents double-booking of limited resources | **PARTIAL** | Crisis-ticket claim is atomic first-to-claim (`tests/tier1/crisis-spine.test.ts:127`, `tests/tier1/claim-lease.test.ts`); the TOTP step advances atomically (`src/lib/server/mfa.ts:84`). The booking open-request cap is an unlocked count (`src/lib/server/bookings.ts:21`) and expert slots have no uniqueness constraint. |
| 2.4.1 | L2 | Anti-automation against excessive calls | **PARTIAL** | Limits on posts, DMs, reports, uploads, sign-up, recovery and MFA, all per-process memory. None on consent, check-in, room join/leave, avatar, notifications. The crisis-ticket API is deliberately unlimited and unauthenticated (`src/routes/api/crisis/tickets/+server.ts:9`), so a ticket flood reaches on-call staff; per-IP keys act globally behind the proxy (15.3.4). |

### V3 Web Frontend Security

*19 rows · MET 10 · PARTIAL 5 · GAP 1 · N/A 3 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 3.2.1 | L1 | Prevent rendering responses in the wrong context | **MET** | JSON APIs plus `nosniff`; credential files served with `default-src 'none'; sandbox` and a fixed name (`src/routes/api/verify/credentials/[id]/+server.ts:20-22`); the data export is an attachment (`src/routes/api/me/export/+server.ts:14`). |
| 3.2.2 | L1 | Render text with safe functions, not as HTML | **MET** | Svelte text interpolation only; `{@html}`, `innerHTML`, `insertAdjacentHTML`, `document.write` fail the build (`scripts/audit/no-raw-html.mjs`). |
| 3.3.1 | L1 | Cookies Secure, with __Host- or __Secure- prefix | **PARTIAL** | `Secure` is set on all three cookies (`src/lib/server/http.ts:5`, `src/routes/signin/+page.server.ts:36`, `src/routes/mfa/enrol/+page.server.ts:24`), but none uses a `__Host-`/`__Secure-` prefix. Close: rename (`__Host-mcsa_session`, `__Host-mcsa_mfa`, `__Secure-mcsa_mfa_enrol`). |
| 3.3.2 | L2 | SameSite set according to each cookie's purpose | **MET** | `SameSite=Lax` on every cookie, chosen in `docs/gate0/04-signin-recovery-design.md:18`; state-changing requests are additionally origin-checked (3.5.1). |
| 3.3.3 | L2 | Cookies use the __Host- prefix unless shared | **GAP** | `mcsa_session` and `mcsa_mfa` have no prefix (same files as 3.3.1). |
| 3.3.4 | L2 | Session cookie HttpOnly; token only via Set-Cookie | **MET** | `httpOnly: true` (`src/lib/server/http.ts:5`); sign-up and recovery bodies never return the id (`src/routes/api/auth/signup/+server.ts:25-27`); asserted in `tests/e2e/adversarial-api.spec.ts:88`. |
| 3.4.1 | L1 | HSTS on all responses, one year, subdomains | **PARTIAL** | `max-age=31536000; includeSubDomains` (`src/hooks.server.ts:79`) — but only on responses that pass the hook. Static assets are served by adapter-node 6's built-in static server (its `src/static.js`) before hooks run. The hook's own early answers (the 503 shed responses, `src/hooks.server.ts:101-108`, and the API CSRF 403, `:115-121`) do carry the headers: they pass through `secure()` (`:77-93`, L359). SvelteKit 3's own form-action CSRF 403 is answered before the hook runs (Kit `respond.js`), so it carries none of them. Asserted on `/help` (`tests/e2e/help-csp.spec.ts:44`) and on the hook's cross-origin 403 (`:59`). |
| 3.4.2 | L1 | CORS Allow-Origin fixed or allowlisted | **MET** | No `Access-Control-Allow-Origin` is set anywhere (grep: none), so the browser denies cross-origin reads by default. |
| 3.4.3 | L2 | CSP with object-src none, base-uri none, allowlist or nonces | **PARTIAL** | Pages carry `default-src 'self'`, `object-src 'none'`, `script-src 'self'` + SvelteKit nonce (`vite.config.ts:31-46`; `tests/e2e/csp.spec.ts:11`). But `base-uri` is `'self'`, not `'none'`; `style-src` allows `'unsafe-inline'`; and only static files and Kit's pre-hook form-CSRF 403 carry no CSP. `/help` sends its own policy (`src/routes/help/+server.ts:28`); the 503 answers carry `PLAIN_CSP` (`src/hooks.server.ts:93`); other API answers carry only `frame-ancestors 'none'` (`:91`), so object-src and base-uri do not apply there. |
| 3.4.4 | L2 | X-Content-Type-Options: nosniff on all responses | **PARTIAL** | Set in `src/hooks.server.ts:73`, with the same exclusions as 3.4.1 (static assets and Kit's pre-hook form-CSRF 403; the hook's early answers go through `secure()`). |
| 3.4.5 | L2 | Referrer policy prevents leakage to third parties | **MET** | `Referrer-Policy: same-origin` (`src/hooks.server.ts:74-77`); CSP allows no third-party resource to receive a Referer. |
| 3.4.6 | L2 | CSP frame-ancestors on every response | **PARTIAL** | `frame-ancestors 'none'` on rendered pages (`vite.config.ts:42`); hook responses also get `X-Frame-Options: DENY` (`src/hooks.server.ts:80`), which ASVS says may not be relied on. `/help` sets its own (`src/routes/help/+server.ts:28`), and every hooked response without a policy gets `frame-ancestors 'none'` (`src/hooks.server.ts:86`). Only static files and Kit's pre-hook form-CSRF 403 have none. |
| 3.5.1 | L1 | Validate origin of sensitive cross-origin requests (CSRF) | **MET** | Every non-GET `/api/*` request whose `Origin` is not the app's own (missing included) is refused (`src/hooks.server.ts:110-119`); SvelteKit origin-checks form actions (its 403 is answered before the hook, so without the security headers; `tests/e2e/adversarial-api.spec.ts` 'cross-site FORM posts', production build only — Kit skips the check in dev). Tests: `tests/e2e/adversarial-api.spec.ts:70`, `tests/e2e/onboarding.spec.ts:79`. |
| 3.5.2 | L1 | If relying on CORS preflight, cannot be bypassed | **N/A** | The app does not rely on preflight; the origin check (3.5.1) covers simple requests. |
| 3.5.3 | L1 | Sensitive functionality not reachable with safe methods | **MET** | Every state change is POST (API handlers, form actions); GET handlers read. The `/expert` load runs the idempotent timeout sweeper (`src/routes/expert/+page.server.ts:21`) — housekeeping, not a user action. |
| 3.5.4 | L2 | Separate applications on separate hostnames | **N/A** | One application. Note: the staff surfaces (`/expert`, `/moderate`, `/review`, `/verify`) share the member origin, so any script injection would reach them. |
| 3.5.5 | L2 | Discard postMessage from untrusted origins | **N/A** | No `postMessage` or `message` listeners in `src` (grep: none). |
| 3.7.1 | L2 | Only supported, secure client-side technologies | **MET** | Svelte 5.57.1 / SvelteKit 3.1.1 (L909b), no plugins (`package.json`). |
| 3.7.2 | L2 | Redirects to other hosts only via allowlist | **MET** | Every `redirect()` target is a constant same-origin path (grep of `redirect(30` finds no variable target). |

### V4 API and Web Service

*10 rows · MET 1 · PARTIAL 2 · GAP 0 · N/A 6 · ORG 1*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 4.1.1 | L1 | Content-Type matches body, with charset | **PARTIAL** | HTML responses set `charset=utf-8` (`src/routes/help/+server.ts`, `src/hooks.server.ts:107`); JSON from SvelteKit `json()` is `application/json` without a charset parameter (only the export sets one, `src/routes/api/me/export/+server.ts`). |
| 4.1.2 | L2 | Only user-facing endpoints auto-redirect HTTP to HTTPS | **PARTIAL** | `force_https = true` in `fly.toml` redirects every path, APIs included; HSTS (3.4.1) limits the exposure for browsers. |
| 4.1.3 | L2 | Intermediary-set headers cannot be overridden by users | **MET (Fly, of record); UNPROVEN (Render, proposed)** | On Fly the app reads no proxy-set header (`X-Forwarded-*`, `ADDRESS_HEADER` unset in `fly.toml`), so none can be spoofed. The proposed `render.yaml` sets `ADDRESS_HEADER=CF-Connecting-IP`: whether the edge overwrites a client-sent copy is unsourced; the first-deploy check in `docs/deploy/render-setup.md` §5 step 3 decides it. The header feeds only rate-limit buckets and the flood mark, never routing or tier (`src/lib/server/client-address.ts`). Consequence for IP-based limits: 15.3.4. |
| 4.2.1 | L2 | Consistent HTTP message boundaries (no request smuggling) | **ORG** | Framing is Node's HTTP parser behind Fly's proxy; nothing in the repo configures or tests it. Owner: operator/hosting (a deployment test). |
| 4.3.1 | L2 | Limit GraphQL query depth and cost | **N/A** | No GraphQL (`package.json`). |
| 4.3.2 | L2 | Disable GraphQL introspection in production | **N/A** | No GraphQL. |
| 4.4.1 | L1 | WebSockets over TLS only | **N/A** | No WebSocket (grep: none). |
| 4.4.2 | L2 | Check Origin during WebSocket handshake | **N/A** | No WebSocket. |
| 4.4.3 | L2 | Dedicated WebSocket tokens meet session rules | **N/A** | No WebSocket. |
| 4.4.4 | L2 | WebSocket tokens obtained via authenticated HTTPS session | **N/A** | No WebSocket. |

### V5 File Handling

*9 rows · MET 6 · PARTIAL 1 · GAP 1 · N/A 1 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 5.1.1 | L2 | Document permitted file types, extensions, sizes per upload | **PARTIAL** | Only in code comments (`src/lib/server/experts.ts:13-19,25-26`; `src/routes/api/expert/credentials/+server.ts:7-11`): PDF/JPEG/PNG, 5 MB. The image's `BODY_SIZE_LIMIT=1048576` (`Dockerfile:14`) silently caps uploads at 1 MB in production. |
| 5.2.1 | L1 | Accept only files of a processable size | **MET** | Content-Length pre-check and 5 MB cap (`src/routes/api/expert/credentials/+server.ts:16-23`; `src/lib/server/experts.ts:58`); 1 MB request body limit in production (`Dockerfile:14`); `tests/tier1/experts.test.ts:69` ("too large is refused"). |
| 5.2.2 | L1 | Extension matches expected; content matches type | **MET** | Extension allowlist must equal the magic-byte sniff (`src/lib/server/experts.ts:31-36,59-62`); `tests/tier1/experts.test.ts:69`. |
| 5.2.3 | L2 | Check archives against uncompressed size and file count | **N/A** | No archive format is accepted (5.2.2). |
| 5.3.1 | L1 | Uploaded files never executed as server code | **MET** | Stored under `CREDENTIAL_DIR`, outside `static/`, mode 0600 (`src/lib/server/experts.ts:28,66-70`); served only through an authorised route with a sandbox CSP. |
| 5.3.2 | L1 | File paths built from trusted data, not user filenames | **MET** | Path = account id / random UUID + allowlisted extension (`src/lib/server/experts.ts:66-68`); reads prefix-checked (`:131`). |
| 5.4.1 | L2 | Ignore user filenames; set Content-Disposition filename | **MET** | Served as `inline; filename="credential"`, never the original name (`src/routes/api/verify/credentials/[id]/+server.ts:20`). |
| 5.4.2 | L2 | Served filenames encoded or sanitised | **MET** | Only fixed or generated names reach headers (same file `:20`; `src/routes/api/me/export/+server.ts:14`). |
| 5.4.3 | L2 | Scan untrusted files with antivirus | **GAP** | No malware scan before verification staff open credential documents. Close: sandboxed scan (e.g. ClamAV) — a new dependency, so a §12.3 stop. |

### V6 Authentication

*47 rows · MET 16 · PARTIAL 9 · GAP 12 · N/A 10 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 6.1.1 | L1 | Document anti-brute-force controls and their configuration | **PARTIAL** | `docs/gate0/04-signin-recovery-design.md:28-31` documents per-handle backoff plus a per-IP bucket on auth; the code has the per-handle backoff (`src/routes/signin/+page.server.ts:14-33`) but no per-IP bucket on sign-in, and `docs/security/threat-model.md:26` describes a third variant (60/h/IP). |
| 6.1.2 | L2 | Document context-specific words banned from passwords | **GAP** | None found. Close: a short list (MCSA, majita, the handle itself, role names) checked at sign-up and recovery. |
| 6.1.3 | L2 | Document all authentication pathways and their strength | **PARTIAL** | Passphrase + TOTP in `docs/gate0/04-signin-recovery-design.md`; passkeys only in `BUILD_LEDGER.md` (L74) and `src/lib/server/passkeys.ts:12-23`; the recovery path's bypass of the second factor is noted in `docs/submission/HONESTY_REPORT.md:25`. No single document sets the pathways side by side. |
| 6.2.1 | L1 | Passwords at least 8 characters | **MET** | `src/lib/server/identity.ts:37,130`; `src/routes/recover/+page.server.ts:20`; `tests/tier1/identity-consent.test.ts:66`. |
| 6.2.2 | L1 | Users can change their password | **PARTIAL** | Only through recovery, which needs an unused recovery code (`src/lib/server/identity.ts:129-157`); a signed-in man has no change-passphrase screen. |
| 6.2.3 | L1 | Password change requires current and new password | **GAP** | No change flow takes the current passphrase. Close: a signed-in change form that verifies the current passphrase. |
| 6.2.4 | L1 | Check new passwords against top 3000 common passwords | **GAP** | None (grep). Close: a bundled local list (no third-party call — CLAUDE.md §4) checked at sign-up and recovery. |
| 6.2.5 | L1 | No password composition rules | **MET** | Length only (`src/lib/server/identity.ts:37`; `docs/gate0/04-signin-recovery-design.md:10`). |
| 6.2.6 | L1 | Password fields use type=password | **MET** | `src/routes/signin/+page.svelte:16`, `src/routes/recover/+page.svelte:41`, `src/lib/MockupApp.svelte:447`. |
| 6.2.7 | L1 | Paste and password managers permitted | **MET** | No paste blocking (grep `onpaste`: none); `autocomplete="current-password"`/`"new-password"` on the same fields. |
| 6.2.8 | L1 | Verify password exactly as received | **MET** | Passphrase passed untrimmed to argon2 (`src/routes/signin/+page.server.ts:21`; `src/lib/server/auth.ts:28`); over-length is rejected, never truncated (`src/routes/api/auth/signup/+server.ts:10`). |
| 6.2.9 | L2 | Passwords of at least 64 characters permitted | **MET** | Up to 200 (`src/routes/api/auth/signup/+server.ts:10`; `src/routes/api/auth/recover/+server.ts:7`). |
| 6.2.10 | L2 | No periodic password rotation required | **MET** | No password age or expiry anywhere in schema or code. |
| 6.2.11 | L2 | Documented context words prevent guessable passwords | **GAP** | Depends on 6.1.2; not built. |
| 6.2.12 | L2 | Check new passwords against breached passwords | **GAP** | None. Close: an offline breached-password list checked at sign-up and recovery (no external service). |
| 6.3.1 | L1 | Credential-stuffing and brute-force controls implemented as documented | **PARTIAL** | Per-handle exponential backoff (`src/routes/signin/+page.server.ts:23-31`), a failure-only MFA budget (`src/routes/mfa/+page.server.ts:32-37`; `tests/unit/mfa-limit.test.ts`), recovery 3/h/handle. All in process memory (`src/lib/server/http.ts:9`): not shared across machines, lost on restart; no per-IP throttle, so spraying across many handles is unthrottled. |
| 6.3.2 | L1 | No default accounts present or enabled | **PARTIAL** | Migrations create no accounts. `tools/seed-demo.mjs:18-38` creates verified-expert and moderator accounts (random passphrases printed), and `docs/DEPLOY.md:63-67` invites running it on the deployment; `SEED_MOD_PASSPHRASE`/`SEED_MFA_SECRET` would give known credentials if ever set outside CI. |
| 6.3.3 | L2 | MFA required; L3 needs a hardware phishing-resistant factor | **PARTIAL** | Staff must enrol a TOTP or passkey before any staff surface (`src/lib/server/authz.ts:29-39`; `tests/tier1/mfa.test.ts:45,83`; `tests/tier1/passkeys.test.ts:76`). Members are single-factor by design (pseudonymity; member passkeys deferred). L3: passkeys with user verification exist (`src/lib/server/passkeys.ts:63`) but TOTP stays acceptable, so a phishing-resistant factor is not required. |
| 6.3.4 | L2 | No undocumented pathways; consistent authentication strength | **GAP** | The recovery-code pathway gives an MFA-enrolled staff account a full session without its second factor (`src/lib/server/identity.ts:129-157` → `src/routes/recover/+page.server.ts:25`; acknowledged in `docs/submission/HONESTY_REPORT.md:25`). Close: for enrolled accounts, recovery resets the passphrase but still requires the second factor or a staffed re-verification. |
| 6.3.5 | L3 | Notify users of suspicious authentication attempts | **GAP** | Failures are audited (`src/lib/server/auth.ts:29`; `src/lib/server/mfa.ts:63,81`) but the user is never told. Close: an in-app notification on failed second-factor or recovery attempts. |
| 6.3.6 | L3 | Email never used as an authentication factor | **MET** | No e-mail is collected or used at all (`docs/gate0/04-signin-recovery-design.md:9`; optional recovery e-mail not built, `BUILD_LEDGER.md:163`). |
| 6.3.7 | L3 | Notify users after authentication details change | **GAP** | Recovery, code regeneration and factor enrolment produce audit events only (`src/lib/server/identity.ts:153,175`; `src/lib/server/mfa.ts:69`; `src/lib/server/passkeys.ts:86`), no message to the user. |
| 6.3.8 | L3 | Valid users not deducible from failed authentication | **PARTIAL** | Sign-in and recovery give one message and hash anyway for unknown handles (`src/lib/server/auth.ts:23-26`; `src/lib/server/identity.ts:133-135`; `src/routes/recover/+page.server.ts:23-24`). But sign-up answers 409 `handle_taken` (`src/routes/api/auth/signup/+server.ts:24`) and recovery timing differs (up to five argon2 verifies for a real handle vs one hash). Handles are public on posts anyway. |
| 6.4.1 | L1 | Initial passwords/activation codes random, short-lived | **N/A** | The system never issues initial passwords or activation codes; each man sets his own passphrase. |
| 6.4.2 | L1 | No password hints or secret questions | **MET** | None in code; `docs/gate0/04-signin-recovery-design.md:12` ("No security questions"). |
| 6.4.3 | L2 | Password reset does not bypass enabled MFA | **GAP** | It does: see 6.3.4. |
| 6.4.4 | L2 | Lost MFA factor needs identity proofing as at enrolment | **GAP** | No defined process for a lost authenticator; in practice a recovery code stands in for it (6.3.4). |
| 6.4.5 | L3 | Renewal reminders before authenticators expire | **N/A** | No authentication mechanism in the app expires. |
| 6.4.6 | L3 | Admins initiate reset without choosing the password | **GAP** | No admin-initiated reset exists (deliberate for pseudonymous members; for staff accounts it is an operational gap). |
| 6.5.1 | L2 | Lookup secrets and TOTPs usable only once | **MET** | TOTP step advances atomically, replay refused (`src/lib/server/mfa.ts:80-85`; `tests/tier1/mfa.test.ts:83`); recovery codes burned atomically (`src/lib/server/identity.ts:147-148`; `tests/tier1/identity-consent.test.ts:76`); passkey challenges single-use (`src/lib/server/passkeys.ts:36-44`; `tests/tier1/passkeys.test.ts:46`). |
| 6.5.2 | L2 | Low-entropy lookup secrets stored with salted password hash | **MET** | Recovery codes (about 79 bits) stored only as argon2id hashes with random salts (`src/lib/server/identity.ts:46,162`). |
| 6.5.3 | L2 | Lookup secrets and TOTP seeds from a CSPRNG | **MET** | Recovery codes from `crypto.randomBytes` (`src/lib/server/identity.ts:19`); TOTP seed from otplib `generateSecret` (`src/lib/server/mfa.ts:56`; the library's noble-crypto plugin, 20 bytes). |
| 6.5.4 | L2 | Lookup secrets have at least 20 bits of entropy | **MET** | 16 characters from a 31-symbol alphabet (`src/lib/server/identity.ts:16-22`), about 79 bits. |
| 6.5.5 | L2 | TOTP lifetime 30 s; out-of-band 10 minutes | **PARTIAL** | 30 s steps (`src/lib/server/mfa.ts:18`), but `epochTolerance: 30` (`:62,80`) accepts a code from the step before and after, so a code works for up to about 90 s. Close: tolerate only the previous step, or none. |
| 6.5.6 | L3 | Any authentication factor can be revoked | **GAP** | Nothing removes a TOTP secret or a passkey (grep: no `DELETE` on `webauthn_credentials`, nothing clears `mfa_totp_enc`); a lost phone or key cannot be revoked by the user or an admin. |
| 6.5.7 | L3 | Biometrics only as a secondary factor | **MET** | Biometrics appear only as WebAuthn user verification on a passkey used as the second step after the passphrase (`src/lib/server/passkeys.ts:63,97`). |
| 6.5.8 | L3 | TOTP checked against trusted server time | **MET** | otplib `verify` uses the server clock (`src/lib/server/mfa.ts:22,80`); no client time is accepted. |
| 6.6.1 | L2 | PSTN/SMS OTP only with validated phone and alternatives | **N/A** | No phone numbers, SMS or voice OTP. |
| 6.6.2 | L2 | Out-of-band codes bound to the original request | **N/A** | No out-of-band authenticator. |
| 6.6.3 | L2 | Rate-limit code-based out-of-band authentication | **N/A** | No out-of-band authenticator. |
| 6.6.4 | L3 | Rate-limit push MFA against push bombing | **N/A** | No push notifications (`docs/benchmarks/gap-report.md` §10: no Push API). |
| 6.7.1 | L3 | Certificates for verifying assertions protected from modification | **PARTIAL** | Passkey public keys sit in `operational.webauthn_credentials` (`db/migrations/0022_webauthn.sql`), writable by the app's operational role; no integrity protection beyond database access control; attestation `none` (`src/lib/server/passkeys.ts:61`). |
| 6.7.2 | L3 | Challenge nonce at least 64 bits and unique | **MET** | @simplewebauthn/server issues 32-byte random challenges (library default; called at `src/lib/server/passkeys.ts:57,94`), single-use (`:36-44`). |
| 6.8.1 | L2 | Identity cannot be spoofed across multiple IdPs | **N/A** | No external identity provider (no OAuth/OIDC/SAML dependency; grep: none). |
| 6.8.2 | L2 | Validate signatures on authentication assertions | **N/A** | No JWT or SAML assertions (WebAuthn assertions are verified by the library: 11.6.1). |
| 6.8.3 | L2 | SAML assertions processed once | **N/A** | No SAML. |
| 6.8.4 | L2 | Verify IdP-reported authentication strength | **N/A** | No external IdP. |

### V7 Session Management

*19 rows · MET 8 · PARTIAL 3 · GAP 6 · N/A 2 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 7.1.1 | L2 | Inactivity and absolute timeouts documented, justified against NIST | **PARTIAL** | 12 h absolute lifetime in code (`src/lib/server/auth.ts:12`; `src/lib/server/identity.ts:15`) and noted in `docs/benchmarks/gap-report.md` §7; no inactivity timeout and no written justification against NIST SP 800-63B. |
| 7.1.2 | L2 | Document allowed concurrent sessions and behaviour at limit | **GAP** | Not documented; parallel sessions are unlimited (`createSession` never caps, `src/lib/server/auth.ts:45-53`). |
| 7.1.3 | L2 | Document federated session management | **N/A** | No federation or SSO. |
| 7.2.1 | L1 | Session tokens verified by a trusted backend | **MET** | Every request resolves the cookie against `operational.sessions` (`src/lib/server/auth.ts:55-67`; `src/hooks.server.ts:122`). |
| 7.2.2 | L1 | Dynamically generated session tokens, not static keys | **MET** | A fresh opaque token per sign-in (`src/lib/server/auth.ts:45-53`). |
| 7.2.3 | L1 | Reference tokens from CSPRNG, at least 128 bits | **MET** | `randomBytes(32)` = 256 bits (`src/lib/server/auth.ts:46`; `src/lib/server/identity.ts:47`), primary-key unique. |
| 7.2.4 | L1 | New token on authentication; current token terminated | **PARTIAL** | A new token is minted on every sign-in, second factor, recovery and enrolment (`tests/tier1/identity-consent.test.ts:76`; `tests/tier1/mfa.test.ts:61`), but a plain sign-in does not end the session it replaces (`src/routes/signin/+page.server.ts:39-41`; `docs/benchmarks/gap-report.md` §7). |
| 7.3.1 | L2 | Inactivity timeout enforces re-authentication | **GAP** | Sessions have only an absolute expiry (`src/lib/server/auth.ts:61`); no last-activity tracking. Close: an idle timeout, shorter for staff. |
| 7.3.2 | L2 | Absolute maximum session lifetime enforced | **MET** | 12 h, checked server-side on every request (`src/lib/server/auth.ts:12,61`); cookie `maxAge` matches (`src/lib/server/http.ts:5`). |
| 7.4.1 | L1 | Terminated sessions cannot be used again | **MET** | Sign-out deletes the row (`src/lib/server/auth.ts:69-71`); replay after sign-out returns 401 (`tests/e2e/adversarial-api.spec.ts:70-93`). |
| 7.4.2 | L1 | All sessions end when an account is disabled or deleted | **MET** | A deletion request deletes every session (`src/lib/server/rights.ts:67-72`; `tests/tier1/rights-checkin.test.ts:87`); a verification decision deletes the expert's sessions (`src/lib/server/experts.ts:147-148`). There is no separate "disable account" function. |
| 7.4.3 | L2 | Option to end other sessions after an authentication factor change | **MET** | Recovery (passphrase reset) revokes every session (`src/lib/server/identity.ts:152`); TOTP and passkey enrolment revoke every session (`src/lib/server/mfa.ts:67`; `src/lib/server/passkeys.ts:84`). Forced, not optional. Recovery-code regeneration revokes none (`src/lib/server/identity.ts:160-177`). |
| 7.4.4 | L2 | Visible logout on every authenticated page | **PARTIAL** | Members: Log out in S1 (`src/lib/MockupApp.svelte:237-240`; `tests/e2e/privacy-checkin.spec.ts:130`). The staff pages `/expert`, `/moderate`, `/review`, `/verify` have no sign-out control (grep). |
| 7.4.5 | L2 | Admins can terminate sessions for a user or all users | **GAP** | No such function (sessions end only as a side effect of verification or deletion). Close: an audited admin action. |
| 7.5.1 | L2 | Full re-authentication before changing authentication attributes | **GAP** | Regenerating recovery codes (`src/routes/recover/+page.server.ts:29-33`) and adding a passkey (`src/routes/api/passkeys/register/*`) need only the current session. A stolen session can mint fresh recovery codes and then reset the passphrase: a takeover that outlives sign-out. |
| 7.5.2 | L2 | Users can view and terminate their active sessions | **GAP** | No session list or per-session termination. |
| 7.5.3 | L3 | Step-up authentication before highly sensitive operations | **GAP** | Decrypting a crisis ticket needs a typed reason, not re-authentication (`src/routes/expert/+page.server.ts:84-85`); likewise credential viewing, data export and deletion. |
| 7.6.1 | L2 | RP/IdP session lifetimes behave as documented | **N/A** | No relying party / IdP relationship. |
| 7.6.2 | L2 | New sessions require user consent or explicit action | **MET** | Sessions are created only by the man's own sign-up, sign-in, second-factor, recovery or enrolment submission (`src/lib/server/auth.ts:45`; `src/lib/server/identity.ts:79`). |

### V8 Authorization

*13 rows · MET 6 · PARTIAL 3 · GAP 3 · N/A 1 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 8.1.1 | L1 | Documentation defines function- and data-level access rules | **MET** | `docs/gate0/03-data-store-matrix.md` ("Who can read" per screen and data item); `src/lib/server/authz.ts:3-12` (verified experts only; pending experts reach nothing); `docs/security/threat-model.md` §2. |
| 8.1.2 | L2 | Documentation defines field-level access rules | **PARTIAL** | Some field rules are written (experts never expose name or registration, `src/routes/api/experts/+server.ts` header; the ticket list is metadata only, `src/routes/expert/+page.server.ts:13-14`); no field-level matrix. |
| 8.1.3 | L3 | Document environmental attributes used in security decisions | **GAP** | None documented; none are used except a per-address sign-up limit. |
| 8.1.4 | L3 | Document how contextual factors drive auth decisions | **GAP** | Not documented (no contextual risk decisions exist). |
| 8.2.1 | L1 | Function-level access only with explicit permission | **MET** | `requireStaff` on every staff route (`src/lib/server/authz.ts:35-39`), enforced by `scripts/audit/staff-authz.mjs`; `tests/tier1/staff-authz.test.ts`, `tests/e2e/staff-authz.spec.ts`, `tests/tier1/reports.test.ts:57`. |
| 8.2.2 | L1 | Data-specific access prevents IDOR/BOLA | **MET** | Objects are scoped to the subject in SQL: DM threads participant-only (`src/lib/server/dm.ts:109-133`; `tests/tier1/dm.test.ts`), bookings by owner (`src/lib/server/bookings.ts:51,62`; `tests/tier1/bookings.test.ts:39`), ticket content only for the claiming expert (`src/routes/expert/+page.server.ts:91`), sensitive rooms members-only (`src/lib/server/feed.ts:71`; `tests/e2e/recovery-feed.spec.ts:107`). No single cross-endpoint IDOR suite. |
| 8.2.3 | L2 | Field-level access prevents BOPLA | **PARTIAL** | Explicit column lists everywhere; zod strips unknown body keys; `tests/tier1/experts.test.ts:52` proves the registration number never reaches members. No systematic field-level test. |
| 8.2.4 | L3 | Adaptive controls from environmental/contextual attributes | **GAP** | None implemented. |
| 8.3.1 | L1 | Authorisation enforced at a trusted service layer | **MET** | All checks server-side (`src/lib/server/authz.ts`); UI hiding is never relied on (`tests/e2e/staff-authz.spec.ts:8`). |
| 8.3.2 | L3 | Authorisation changes applied immediately | **MET** | Role, expert status and MFA state are re-read from the database on every request (`src/lib/server/auth.ts:58-63`); consent is read live on every health-data call (`src/lib/server/identity.ts:120-127`; `tests/tier1/identity-consent.test.ts:99`); verification also deletes sessions. |
| 8.3.3 | L3 | Access based on originating subject, not intermediary | **MET** | Every decision uses the end user's own session; no delegated or intermediary tokens exist; queries are scoped to that subject (8.2.2). |
| 8.4.1 | L2 | Cross-tenant controls in multi-tenant apps | **N/A** | Single tenant. |
| 8.4.2 | L3 | Layered security for administrative interfaces | **PARTIAL** | Staff surfaces need a verified role, MFA and a logged per-view reason (`src/lib/server/authz.ts`; `?why=` on `/review`, `/moderate`, `/verify`), and the monitor flags off-hours privileged access (`src/lib/server/monitor-core.js`). No device-posture or contextual risk check; the staff interface sits on the public origin. |

### V9 Self-contained Tokens

*7 rows · MET 4 · PARTIAL 1 · GAP 0 · N/A 2 · ORG 0*

> **Scope note.** The app issues no JWTs. V9 applies to exactly one thing: the two short-lived, AES-256-GCM-sealed cookies (`mcsa_mfa`, `mcsa_mfa_enrol`) that carry an account id between the passphrase step and the second factor (`src/lib/server/mfa.ts:29-40`). The session itself is an opaque reference token (V7).

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 9.1.1 | L1 | Validate self-contained token signature or MAC before use | **MET** | The only self-contained tokens are the sealed `mcsa_mfa`/`mcsa_mfa_enrol` cookies: AES-256-GCM, rejected when the tag fails (`src/lib/server/mfa.ts:30-40`; `src/lib/server/crypto.ts:116-122`). |
| 9.1.2 | L1 | Only allowlisted algorithms create and verify tokens | **MET** | One fixed algorithm, no algorithm field in the token (`src/lib/server/crypto.ts:104-109`). |
| 9.1.3 | L1 | Token key material from trusted pre-configured sources | **MET** | The key comes only from server environment `CLINICAL_FIELD_KEY` (`src/lib/server/crypto.ts:97-101`; `src/lib/server/env.ts:25-28`); a token cannot name a key. |
| 9.2.1 | L1 | Accept tokens only within their validity time span | **MET** | `exp` checked on every open (`src/lib/server/mfa.ts:37`); cookies also expire after 600 s. |
| 9.2.2 | L2 | Validate token type and intended purpose | **PARTIAL** | The two token kinds carry no type or purpose claim and share one key and one format with clinical-field ciphertexts (`src/lib/server/mfa.ts:30-40`, used at `src/routes/signin/+page.server.ts:36` and `src/routes/mfa/enrol/+page.server.ts:24`): an enrolment token would be accepted where a sign-in token is expected (same account only). Close: a purpose field or AES-GCM associated data, and a separate key. |
| 9.2.3 | L2 | Accept only tokens intended for this service (audience) | **N/A** | One service issues and consumes these tokens; there is no other audience. |
| 9.2.4 | L2 | Audience restriction when one key serves several audiences | **N/A** | No issuer serves several audiences (but see 9.2.2 on key sharing across purposes). |

### V10 OAuth and OIDC

*29 rows · MET 0 · PARTIAL 0 · GAP 0 · N/A 29 · ORG 0*

> **Chapter N/A.** Evidence of absence: no OAuth, OIDC, SAML or JWT library in `package.json` or the lock file (`jose`, `jsonwebtoken`, `openid-client`, `oauth4webapi`: none), and a case-insensitive grep for `oauth|openid|oidc|jwt|saml` over `src` and `db` finds nothing. The sign-in design rules social login out on purpose (`docs/gate0/04-signin-recovery-design.md:35`). Rows are listed so the counts add up.

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 10.1.1 | L2 | Tokens sent only to components that need them | **N/A** | V10 does not apply: no OAuth/OIDC client, server or library (`package.json`; grep `oauth`/`openid`/`oidc`/`jwt` in `src` and `db`: none). |
| 10.1.2 | L2 | Client accepts AS values only from its own flow | **N/A** | No OAuth (see 10.1.1). |
| 10.2.1 | L2 | OAuth code flow protected against CSRF | **N/A** | No OAuth. |
| 10.2.2 | L2 | Mix-up defence with several authorisation servers | **N/A** | No OAuth. |
| 10.3.1 | L2 | Resource server checks access-token audience | **N/A** | No OAuth. |
| 10.3.2 | L2 | Enforce delegated authorisation from token claims | **N/A** | No OAuth. |
| 10.3.3 | L2 | Identify users by non-reassignable token claims | **N/A** | No OAuth. |
| 10.3.4 | L2 | Verify token authentication strength and recency | **N/A** | No OAuth. |
| 10.4.1 | L1 | Exact-match redirect URI allowlist | **N/A** | No authorisation server. |
| 10.4.2 | L1 | Authorisation code usable only once | **N/A** | No authorisation server. |
| 10.4.3 | L1 | Authorisation code short-lived | **N/A** | No authorisation server. |
| 10.4.4 | L1 | Only grants the client needs are allowed | **N/A** | No authorisation server. |
| 10.4.5 | L1 | Mitigate refresh-token replay for public clients | **N/A** | No authorisation server. |
| 10.4.6 | L2 | Require PKCE for the code grant | **N/A** | No authorisation server. |
| 10.4.7 | L2 | Mitigate unauthenticated dynamic client registration | **N/A** | No authorisation server. |
| 10.4.8 | L2 | Refresh tokens have absolute expiry | **N/A** | No authorisation server. |
| 10.4.9 | L2 | Users can revoke refresh and reference tokens | **N/A** | No authorisation server. |
| 10.4.10 | L2 | Confidential clients authenticate on back-channel requests | **N/A** | No authorisation server. |
| 10.4.11 | L2 | Only required scopes assigned to clients | **N/A** | No authorisation server. |
| 10.5.1 | L2 | Mitigate ID-token replay (nonce) | **N/A** | No OIDC. |
| 10.5.2 | L2 | Identify users by non-reassignable sub claim | **N/A** | No OIDC. |
| 10.5.3 | L2 | Reject impersonating authorisation server metadata | **N/A** | No OIDC. |
| 10.5.4 | L2 | Validate ID-token audience | **N/A** | No OIDC. |
| 10.5.5 | L2 | Back-channel logout resists DoS and JWT confusion | **N/A** | No OIDC. |
| 10.6.1 | L2 | OP allows only safe response modes | **N/A** | No OpenID Provider. |
| 10.6.2 | L2 | OP mitigates forced-logout DoS | **N/A** | No OpenID Provider. |
| 10.7.1 | L2 | AS ensures user consents to each request | **N/A** | No authorisation server. |
| 10.7.2 | L2 | Consent prompt is clear and sufficient | **N/A** | No authorisation server. |
| 10.7.3 | L2 | Users can review, modify, revoke AS consents | **N/A** | No authorisation server. (POPIA consent is a different mechanism: `src/routes/api/consent/+server.ts`.) |

### V11 Cryptography

*14 rows · MET 9 · PARTIAL 1 · GAP 3 · N/A 1 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 11.1.1 | L2 | Documented key-management policy and lifecycle | **GAP** | None. One key (`CLINICAL_FIELD_KEY`) encrypts clinical fields, TOTP secrets, registration numbers and the sign-in tokens (callers of `encryptField` in `checkin.ts`, `triage.ts`, `experts.ts`, `mfa.ts`); rotation is not built (`docs/runbooks/backup-restore.md:39`); `docs/DEPLOY.md:41` only says keep it in a password manager. Close: a short policy (purposes, custodians, rotation, compromise) and per-purpose keys. |
| 11.1.2 | L2 | Maintained cryptographic inventory | **GAP** | No inventory; the pieces are spread over `src/lib/server/crypto.ts`, `mfa.ts`, `passkeys.ts`, `identity.ts` and `db/migrations/0002_audit_chain.sql`. |
| 11.2.1 | L2 | Industry-validated crypto implementations | **MET** | Node `crypto` (OpenSSL) AES-GCM, `argon2`, `otplib`, `@simplewebauthn/server`, PostgreSQL `sha256` (`package.json`; `src/lib/server/crypto.ts:1`). Nothing hand-rolled. |
| 11.2.2 | L2 | Crypto agility: algorithms and keys swappable | **GAP** | Live fields still use the v1 format, with no version byte or key id (`src/lib/server/crypto.ts:104-122`). The MCS2 format (`seal`/`open`, `tests/tier1/mcs2-format.test.ts`) is built, but no call site uses it until WP-4, so changing key or algorithm means bulk re-encryption (`docs/runbooks/backup-restore.md:39`). (argon2 hashes are self-describing.) |
| 11.2.3 | L2 | All primitives give at least 128-bit security | **MET** | AES-256-GCM, SHA-256, argon2id, 256-bit session ids, 160-bit TOTP seeds (otplib default). |
| 11.3.1 | L1 | No ECB or weak padding schemes | **MET** | The only cipher is `aes-256-gcm` (`src/lib/server/crypto.ts:106,120`; grep `createCipheriv`). |
| 11.3.2 | L1 | Only approved ciphers and modes such as AES-GCM | **MET** | As 11.3.1. |
| 11.3.3 | L2 | Encrypted data protected against modification | **MET** | GCM tag verified on every decrypt (`src/lib/server/crypto.ts:121`); `tests/tier1/crisis-spine.test.ts:107`. |
| 11.4.1 | L1 | Only approved hash functions; no MD5 | **MET** | SHA-256 for the audit chain, file digests and rule signatures (`db/migrations/0002_audit_chain.sql:21`; `src/lib/server/experts.ts:71`; `src/lib/clinical-signature.js:37`); no MD5 (grep). TOTP uses HMAC-SHA-1 per RFC 6238 (otplib default), which remains acceptable as an HMAC. |
| 11.4.2 | L2 | Passwords stored with an approved slow KDF | **MET** | argon2id (`src/lib/server/identity.ts:44,150`) at the library's default cost; parameters are not pinned or documented in the repo. |
| 11.4.3 | L2 | Integrity hashes collision-resistant, at least 256 bits | **MET** | SHA-256 hash chain (`db/migrations/0002_audit_chain.sql:21,50`); tamper detection tested (`tests/tier1/crisis-spine.test.ts:148`). |
| 11.4.4 | L2 | Approved KDF when deriving keys from passwords | **N/A** | No key is derived from a password. |
| 11.5.1 | L2 | Non-guessable values from CSPRNG with 128+ bits | **PARTIAL** | Session ids are 256 bits (`src/lib/server/auth.ts:46`); recovery codes are about 79 bits (hashed and rate-limited, which 6.5.2 accepts); record ids are v4 UUIDs (122 bits) but are not secrets. |
| 11.6.1 | L2 | Approved algorithms for key generation and signatures | **MET** | WebAuthn signature verification by `@simplewebauthn/server` (`src/lib/server/passkeys.ts:74,110`); secrets and ids from `randomBytes`. |

### V12 Secure Communication

*9 rows · MET 1 · PARTIAL 2 · GAP 0 · N/A 2 · ORG 4*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 12.1.1 | L1 | Only TLS 1.2/1.3 enabled, latest preferred | **ORG** | TLS terminates at Fly's edge; nothing in the repo sets protocol versions. Owner: operator — evidence by an external scan of the deployed host. |
| 12.1.2 | L2 | Only recommended cipher suites, strongest preferred | **ORG** | As 12.1.1. |
| 12.1.3 | L2 | Validate mTLS client certificates | **N/A** | No mTLS. |
| 12.2.1 | L1 | TLS for all client connectivity, no fallback | **MET** | `force_https = true` (`fly.toml`) and HSTS (`src/hooks.server.ts:79`; gaps in 3.4.1). The edge TLS itself is Fly's (12.1.1). |
| 12.2.2 | L1 | Publicly trusted TLS certificates externally | **ORG** | Certificate issued by the host for the deployed name; nothing in the repo. Owner: operator. |
| 12.3.1 | L2 | Encrypted transport for all inbound and outbound connections | **PARTIAL** | `tools/deploy-env.mjs:21` emits database URLs with `sslmode=require`, but `docs/DEPLOY.md:41` tells the operator `sslmode=disable` is acceptable on Fly's private network (WireGuard-encrypted, not TLS). The AI SDK uses HTTPS; Fly health checks are plain HTTP inside the platform. |
| 12.3.2 | L2 | TLS clients validate server certificates | **PARTIAL** | With `sslmode=require`, node-postgres verifies the certificate (pg-connection-string 2.14 treats `require` as `verify-full` unless libpq-compat is set); with the documented `sslmode=disable` there is no TLS to validate. |
| 12.3.3 | L2 | TLS between internal HTTP services | **N/A** | No internal HTTP service-to-service calls (one app process; the database is not HTTP). |
| 12.3.4 | L2 | Internal TLS uses trusted, pinned internal CAs | **ORG** | Only relevant if database TLS is used inside Fly; the certificate setup is the host's. Owner: operator. |

### V13 Configuration

*13 rows · MET 6 · PARTIAL 6 · GAP 0 · N/A 0 · ORG 1*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 13.1.1 | L2 | All communication needs documented | **PARTIAL** | Database and hosting in `docs/gate0/01-stack-recommendation.md` and `docs/DEPLOY.md`; the AI provider in `docs/DEPLOY.md:74` and `config/ai-governance.v0.json`; directory fetching in `docs/security/threat-model.md` §5. No single communications inventory. |
| 13.2.1 | L2 | Backend components authenticate with individual service accounts | **MET** | One LOGIN role per store, each with its own password (`tools/provision-db.mjs:30-39`; `src/lib/server/db.ts:7-11`). |
| 13.2.2 | L2 | Backend accounts have least privilege | **MET** | Per-store grants, cross-store reads denied, audit append-only — proven against a real database (`scripts/audit/store-isolation.mjs`, `scripts/audit/db-grants.mjs`, `docs/audit/U4-db-grants.md`). |
| 13.2.3 | L2 | No default credentials for service authentication | **MET** | `tools/deploy-env.mjs:21-24` generates random per-store passwords and secrets. |
| 13.2.4 | L2 | Allowlist of external systems the app may contact | **PARTIAL** | In the app, the server talks only to PostgreSQL and (when `AI_MODE` is not off) the Anthropic SDK's fixed endpoint; the browser is held to `connect-src 'self'` (`vite.config.ts:38`). No network-level egress allowlist. |
| 13.2.5 | L2 | Server configured with an outbound allowlist | **ORG** | An egress allowlist is host/network configuration, absent from the repo. Owner: operator (Fly). |
| 13.3.1 | L2 | Secrets management solution for backend secrets | **PARTIAL** | Secrets arrive as Fly secrets (`docs/DEPLOY.md:35-47`), are validated at start (`src/lib/server/env.ts:16-37`) and never in code (`scripts/audit/secret-scan.mjs`); no managed lifecycle (rotation, destruction). `SESSION_SECRET` is required (`src/lib/server/env.ts:18`) but used nowhere. |
| 13.3.2 | L2 | Least-privilege access to secrets | **PARTIAL** | One app process holds all six store credentials and the field key (`src/lib/server/db.ts:14-24`), so compromising the process reaches every store; store separation limits a single leaked credential, not the process. |
| 13.4.1 | L1 | No source control metadata deployed | **MET** | `.dockerignore` excludes `.git`; the image copies only `build`, `node_modules`, `db`, `tools`, `config`, `docs/extracted` (`Dockerfile:20-26`; `tools/` at `:24`). |
| 13.4.2 | L2 | Debug modes disabled in production | **MET** | `NODE_ENV=production` (`Dockerfile:14`); no debug routes; the Vite dev server is development-only (`vite.config.ts`). |
| 13.4.3 | L2 | No directory listings unless intended | **PARTIAL** | No listing route; static files come from adapter-node's file server, which has no listing feature — not tested against the deployment. |
| 13.4.4 | L2 | HTTP TRACE not supported in production | **PARTIAL** | No route handles TRACE; how Node and Fly's proxy answer it is untested. |
| 13.4.5 | L2 | Internal docs and monitoring endpoints not exposed unintentionally | **MET** | `/api/health` is public by design and returns booleans and counts only (`src/routes/api/health/+server.ts`; `tests/e2e/health.spec.ts:10`); the beacon is write-only. |

### V14 Data Protection

*9 rows · MET 3 · PARTIAL 6 · GAP 0 · N/A 0 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 14.1.1 | L2 | Sensitive data identified and classified | **MET** | Data-Lifecycle types 1–10 (`docs/converted/MCSA_Data-Lifecycle.md`) mapped per screen to stores in `docs/gate0/03-data-store-matrix.md`. |
| 14.1.2 | L2 | Protection requirements documented per level | **PARTIAL** | Data-Lifecycle sets encryption, access and logging per type; retention durations for clinical, crisis and DM data are open (`config/retention.v0.json`, LEGAL-UNSIGNED). |
| 14.2.1 | L1 | No sensitive data in URLs or query strings | **PARTIAL** | Session ids never appear in URLs; but staff justification text travels in the query string on `/review`, `/moderate` and `/verify` (`src/routes/review/+page.server.ts:19`, `src/routes/moderate/+page.server.ts:17`, `src/routes/verify/+page.server.ts:17`), landing in browser history and any proxy log. |
| 14.2.2 | L2 | Sensitive data not cached by server components | **PARTIAL** | No application cache; but several authenticated JSON responses and the staff pages send no `Cache-Control: no-store` (see 14.3.2), so this relies on nothing caching in front. |
| 14.2.3 | L2 | Sensitive data not sent to untrusted parties | **MET** | Zero third-party scripts or requests (CSP `default-src 'self'`; `tests/e2e/csp.spec.ts`); the AI provider sees only reported-post text, and only seeded demo content unless `live`, which refuses to start without a legal sign-off (`src/lib/server/env.ts:32-36,58`; `scripts/audit/ai-boundary.mjs`). |
| 14.2.4 | L2 | Data-protection controls implemented per protection level | **PARTIAL** | Field encryption (`src/lib/server/crypto.ts`), store separation (`scripts/audit/store-isolation.mjs`) and a logged reason before decrypt (`src/routes/expert/+page.server.ts:84-97`) exist; decryption is not rate-limited in the app (only watched by the monitor), and retention durations are unset. |
| 14.3.1 | L1 | Authenticated data cleared from the client after logout | **MET** | Log-out wipes localStorage, sessionStorage and the encrypted queue with its key (`src/lib/MockupApp.svelte:237-252`; `tests/e2e/offline-queue.spec.ts:101`, `tests/e2e/privacy-checkin.spec.ts:130`); page navigations are never cached (`src/service-worker.ts:107-120`). No Clear-Site-Data header. |
| 14.3.2 | L2 | Anti-caching headers on sensitive responses | **PARTIAL** | `no-store` on feed, room posts, export and credential files; missing on `/api/me`, `/api/dm/[id]`, `/api/notifications`, `/api/consent`, `/api/bookings` and the staff pages (an `/expert` view result carries decrypted ticket text). |
| 14.3.3 | L2 | No sensitive data in browser storage except session tokens | **PARTIAL** | Nothing is written to localStorage or sessionStorage (no `setItem` in `src`). The approved offline queue keeps unsent check-ins and consent changes in IndexedDB, AES-GCM-encrypted under a non-extractable key (`src/lib/offline-queue.js:1-20`; `docs/gate0/05-device-storage-policy.md`) — health data on the phone by policy. |

### V15 Secure Coding and Architecture

*13 rows · MET 5 · PARTIAL 5 · GAP 2 · N/A 1 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 15.1.1 | L1 | Remediation time frames for vulnerable components documented | **GAP** | None found. CI fails on moderate+ runtime and high+ whole-tree advisories (`.github/workflows/ci.yml:73-75`) but no time frames are written. |
| 15.1.2 | L2 | SBOM of third-party components maintained | **PARTIAL** | CycloneDX SBOM on every CI run (`.github/workflows/ci.yml:76-80`), but `--omit dev` leaves out SvelteKit, Svelte and devalue, which ship in the server bundle (the reason `BUILD_LEDGER.md:1277` widened the audit, not the SBOM). |
| 15.1.3 | L2 | Resource-demanding functionality identified and documented | **PARTIAL** | Load-shedding tiers in `config/load-shed.v0.json` and `src/hooks.server.ts:15-20`; argon2 cost and the audit-chain lock noted in `docs/security/threat-model.md` §1; no single list. |
| 15.2.1 | L1 | Components within documented remediation time frames | **PARTIAL** | `npm audit` in CI and a HIGH fixed the same day (`BUILD_LEDGER.md:1277`); without documented time frames (15.1.1) compliance cannot be shown. |
| 15.2.2 | L2 | Defences against availability loss from expensive functions | **PARTIAL** | Measured load shedding that never sheds the help path (`src/hooks.server.ts:98-108`; `tests/unit/load-shed.test.ts`), 1 MB body limit, LIMITed queries, DB timeouts (`src/lib/server/db.ts:36`). But sign-in runs argon2 per attempt with no per-IP limit, and the crisis-ticket API is unthrottled by design. |
| 15.2.3 | L2 | Production excludes test and development functionality | **PARTIAL** | The image ships `tools/` (including `seed-demo.mjs`, `fault-inject.mjs`, `gameday.mjs`) for the release command (`Dockerfile:24`); a `fake` AI provider is selectable (`src/lib/server/env.ts:35`); `fly.toml` runs `CLINICAL_RULES_MODE = "demo"`. |
| 15.3.1 | L1 | Return only the required subset of object fields | **MET** | Explicit column lists; the session exposes only id, handle, role, status (`src/lib/server/auth.ts:59-66`); the expert list omits name and registration (`tests/tier1/experts.test.ts:52`); the ticket list is metadata only (`src/routes/expert/+page.server.ts:22-28`). |
| 15.3.2 | L2 | Backend does not follow redirects unintentionally | **N/A** | The server makes no outbound HTTP calls to configurable URLs (only the Anthropic SDK's fixed endpoint; directory fetching is an offline operator tool). |
| 15.3.3 | L2 | Countermeasures against mass assignment | **MET** | zod objects strip unknown keys at every API boundary; writes name their columns; e.g. sign-up role limited to member or expert (`src/routes/api/auth/signup/+server.ts:11`). |
| 15.3.4 | L2 | Correct original client IP from trusted fields | **GAP** | Behind Fly's proxy `ADDRESS_HEADER`/`XFF_DEPTH` are not set (`fly.toml`, `Dockerfile`), so `getClientAddress()` returns the proxy's address and the per-IP sign-up and beacon limits (`src/routes/api/auth/signup/+server.ts:22`; `src/routes/api/telemetry/net/+server.ts:24`) act globally. Close: set `ADDRESS_HEADER=Fly-Client-IP` and verify on the deployment. Render (proposed, L930): `ADDRESS_HEADER=CF-Connecting-IP` in `render.yaml`, every read through `src/lib/server/client-address.ts` (a missing header gives `'unknown'` and is counted); unproven until `docs/deploy/render-setup.md` §5 step 3. |
| 15.3.5 | L2 | Strict types and strict equality comparisons | **MET** | TypeScript plus zod at every boundary; `===` throughout server code (one `== null` idiom in `src/lib/server/ai/moderation-assist.ts:56`). |
| 15.3.6 | L2 | Prevent JavaScript prototype pollution | **MET** | No deep-merge of input; avatar recipe keys restricted to `/^[0-6]$/` (`src/routes/api/profile/avatar/+server.ts`); zod strips unknown keys; devalue patched for the `__proto__` bypass (`BUILD_LEDGER.md:1277`). |
| 15.3.7 | L2 | Defend against HTTP parameter pollution | **MET** | Each value is read from one source with single-value getters (`url.searchParams.get`, `form.get`); JSON bodies are schema-checked. |

### V16 Security Logging and Error Handling

*16 rows · MET 5 · PARTIAL 8 · GAP 3 · N/A 0 · ORG 0*

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 16.1.1 | L2 | Logging inventory per layer, events, storage, access | **PARTIAL** | Pieces exist (`src/lib/server/log.ts:1-9` allowed fields; `src/lib/server/audit.ts:6-11`; Data-Lifecycle's "events, never health content"); no inventory of layers, destinations, retention and access. |
| 16.2.1 | L2 | Log entries carry when, where, who, what | **PARTIAL** | Audit rows carry time, actor id, event and ids (`db/migrations/0002_audit_chain.sql:4-12`); stdout logs carry time and route/status. No client address or request id — deliberate for pseudonymity, but the rationale is not written down. |
| 16.2.2 | L2 | Synchronised time sources; UTC timestamps | **PARTIAL** | ISO-8601 UTC (`src/lib/server/log.ts:21`); `timestamptz` in the audit log (`db/migrations/0002_audit_chain.sql:6`). Clock synchronisation is the host's (ORG). |
| 16.2.3 | L2 | Logs only go to documented destinations | **PARTIAL** | Destinations are stdout (`src/lib/server/log.ts:23`), the audit store and the durable audit queue file (`AUDIT_QUEUE_PATH`, `fly.toml`); not listed in one inventory (16.1.1). |
| 16.2.4 | L2 | Logs in a common, processable format | **MET** | One JSON object per line (`src/lib/server/log.ts:21`); audit meta as JSONB. |
| 16.2.5 | L2 | Sensitive data logged per its protection level | **PARTIAL** | Field allowlist drops everything else (`src/lib/server/log.ts:7-18`); `console.*` banned elsewhere (`scripts/audit/log-scan.mjs`); audit meta ids only (`tests/tier1/reports.test.ts:41`, `tests/tier1/passkeys.test.ts:95`). But staff justification free text enters the audit chain (unbounded at `src/routes/expert/+page.server.ts:92`; 200 chars on `/review`, `/moderate`, `/verify`) and could carry health content; SvelteKit's default unexpected-error output bypasses the allowlist. |
| 16.3.1 | L2 | All authentication operations logged, success and failure | **PARTIAL** | Success and failure of passphrase, TOTP, passkey and recovery are audited, factor named in the event (`src/lib/server/auth.ts:29,40`; `src/lib/server/mfa.ts:63,81,87`; `src/lib/server/passkeys.ts:76,107,115,124`; `src/lib/server/identity.ts:144,153`). Not logged: failures for unknown handles, sign-out, rate-limit refusals. |
| 16.3.2 | L2 | Failed authorisation attempts logged | **GAP** | `requireStaff` throws 403 with no log line (`src/lib/server/authz.ts:36`); object-level refusals return 403/404 silently. Close: audit `authz.denied` with route and actor. |
| 16.3.3 | L2 | Security events and control-bypass attempts logged | **GAP** | CSRF refusals (`src/hooks.server.ts:113-119`), validation failures and rate-limit hits are neither logged nor counted. |
| 16.3.4 | L2 | Unexpected errors and control failures logged | **PARTIAL** | DB connection drops, audit-write failures and background-job failures are logged and counted (`src/lib/server/db.ts:41-44`; `src/lib/server/audit.ts:15,26`; `src/hooks.server.ts:37-63`). There is no `handleError` hook, so other unexpected errors fall to SvelteKit's default console output, outside the logger. |
| 16.4.1 | L2 | Logging encodes data against log injection | **MET** | `JSON.stringify` encodes every field (`src/lib/server/log.ts:21`); audit meta bound as a parameter into JSONB (`src/lib/server/audit.ts:20-24`). |
| 16.4.2 | L2 | Logs protected from unauthorised access and modification | **PARTIAL** | The audit log is append-only by trigger and hash-chained; tampering is detected (`db/migrations/0002_audit_chain.sql:21-50`; `tests/tier1/crisis-spine.test.ts:148`; `scripts/audit/store-isolation.mjs`). Protection of stdout logs is the host's (ORG). |
| 16.4.3 | L2 | Logs shipped to a logically separate system | **GAP** | The audit log lives in the same PostgreSQL cluster as the data it records; stdout goes to Fly's log stream; nothing ships logs elsewhere. Close: log shipping and an external anchor for the chain head (operator + code). |
| 16.5.1 | L2 | Generic error messages; no internal details exposed | **MET** | API routes return reason codes only (e.g. `src/routes/api/crisis/tickets/+server.ts`, `reason: 'error'`); SvelteKit production 500s show a generic page (`src/routes/+error.svelte`); `tests/e2e/adversarial-api.spec.ts:40` ("nothing echoed"). |
| 16.5.2 | L2 | Secure operation when external resources fail | **MET** | Timeouts on every DB and network path and a fail-open help path (`src/lib/server/db.ts:36`; `tests/e2e/slow-response.spec.ts`, `tests/e2e/slow-network.spec.ts`, `tests/tier1/db-pool-drop.test.ts`, `tools/gameday.mjs`); the AI assistant fails open to the human queue (`src/lib/server/ai/provider.ts`). |
| 16.5.3 | L2 | Fail securely; no fail-open on errors | **MET** | Authentication and authorisation fail closed (a session-lookup error means signed out, `src/hooks.server.ts:121-125`; a consent-check error means an anonymous ticket, `src/routes/api/crisis/tickets/+server.ts`). The one deliberate fail-open is the help path, which grants no access. |

### V17 WebRTC

*7 rows · MET 0 · PARTIAL 0 · GAP 0 · N/A 7 · ORG 0*

> **Chapter N/A.** Evidence of absence: no `RTCPeerConnection`, `getUserMedia` or WebRTC library anywhere in `src` or `package.json`; `Permissions-Policy` denies camera and microphone on every hooked response (`src/hooks.server.ts:78`); `docs/benchmarks/gap-report.md` §11 records telehealth as not built. Rows are listed so the counts add up.

| ID | Level | Requirement (≤12 words) | Status | Evidence / gap |
|---|---|---|---|---|
| 17.1.1 | L2 | TURN restricts access to reserved IP ranges | **N/A** | V17 does not apply: no WebRTC (grep `RTCPeerConnection`/`getUserMedia`/`webrtc`: none; Permissions-Policy denies camera and microphone, `src/hooks.server.ts:78`). |
| 17.2.1 | L2 | DTLS certificate key managed per policy | **N/A** | No WebRTC. |
| 17.2.2 | L2 | Media server uses approved DTLS cipher suites | **N/A** | No WebRTC. |
| 17.2.3 | L2 | SRTP authentication checked at media server | **N/A** | No WebRTC. |
| 17.2.4 | L2 | Media server survives malformed SRTP | **N/A** | No WebRTC. |
| 17.3.1 | L2 | Signalling server keeps working under flood | **N/A** | No WebRTC. |
| 17.3.2 | L2 | Signalling server survives malformed messages | **N/A** | No WebRTC. |

## Gaps worth fixing first

Ranked by the build's judgement of harm to a man using a crisis-support service that holds health data. Each one names its ASVS rows. Nothing here is approved work: several touch [LOCKED] crisis-path rules or need a new dependency, so they go to the operator first.

1. **The recovery code bypasses the staff second factor.** One code gives a full session to an expert or moderator, and with it crisis tickets and moderation (6.3.4, 6.4.3, 6.4.4).
2. **A session alone can regenerate recovery codes or add a passkey.** A stolen session becomes a permanent takeover; re-authenticate first (7.5.1).
3. **The crisis-ticket API is unauthenticated and unthrottled by design**, so a scripted flood would bury real Tier-1 tickets and exhaust on-call staff. The numbers must stay unthrottled; only the broadcast needs flood handling, and that is an operator decision (2.4.1, 15.2.2).
4. **Rate limiting barely holds.** It lives in process memory, per-IP keys collapse behind Fly's proxy, and sign-in has no per-IP throttle against password spraying (6.3.1, 2.3.2, 15.3.4).
5. **No inactivity timeout.** A staff session stays usable for 12 hours on a shared or lost phone (7.3.1, 7.1.1).
6. **A lost TOTP device or passkey cannot be revoked**, by the user or by an admin (6.5.6, 7.4.5).
7. **Denied access and bypass attempts are not logged**, so a probing insider or attacker leaves no trace: failed authorisation, CSRF refusals and rate-limit hits (16.3.2, 16.3.3).
8. **One field-encryption key serves every purpose**, with no key id, no rotation and no purpose binding on the sign-in tokens (11.1.1, 11.2.2, 9.2.2).
9. **No `Cache-Control: no-store`** on authenticated JSON or staff pages, including the decrypted crisis-ticket view (14.3.2, 14.2.2).
10. **Security headers are missing** on static assets and on SvelteKit's own pre-hook form-CSRF 403 (the `/help` card, API answers and the hook's early answers carry them since L359); CSP `base-uri` is `'self'`, not `'none'` (3.4.1, 3.4.3, 3.4.4, 3.4.6).
11. **Staff justification text sits in URL query strings** and as unbounded free text in the audit chain, where it could carry health content (14.2.1, 16.2.5).
12. **`docs/DEPLOY.md` says unencrypted database connections are acceptable** on Fly's private network; decide and document TLS to PostgreSQL (12.3.1, 12.3.2).
13. **No common-password or breached-password check** at sign-up or recovery (6.2.4, 6.2.12, 6.1.2).
14. **The audit chain lives in the same database cluster** as the data it records, and no log is shipped off-system (16.4.3, 16.1.1).
15. **Uploaded credential documents are opened by staff without a malware scan** (5.4.3).

*Owner for every ORG row: the operator (hosting configuration on Fly.io, evidenced by a deployment scan or the host's documentation). The independent penetration test and review that this self-assessment cannot replace remain on the organisational list (`CLAUDE.md` §5; `docs/security/threat-model.md`, open GAP 4).*
