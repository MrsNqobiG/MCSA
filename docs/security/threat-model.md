# Threat model — DRAFT for the operator (and, later, the independent penetration tester)

*Resilience addendum v1.1, TM1. Drafted by the build on 23 Sep 2026 from the architecture as built; STRIDE per component. Every threat maps to an existing control **and the test or audit that proves it**, or to `GAP`. Every `GAP` is a ledger item. This is a reasoned engineering reading, not a security assessment; nothing here has been reviewed independently (RS4: no independent review has taken place).*

Legend: **S**poofing · **T**ampering · **R**epudiation · **I**nformation disclosure · **D**enial of service · **E**levation of privilege.

## 1. The five stores (+ monitor) — PostgreSQL, one schema and one login role per store

| Threat | Control | Proof |
|---|---|---|
| I: a compromised operational credential reads clinical data | schema-per-store, one LOGIN role per store, deny-by-default grants, `search_path = ''` | `scripts/audit/store-isolation.mjs` against the real roles (every cross-store read denied), every CI run |
| I: the monitor reads content | column-level grants on metadata only; a view exposing hashes of actor/reason; SECURITY DEFINER for chain verification | `store-isolation` (monitor credential denied content/identity columns), `scripts/audit/monitor-boundary.mjs` (code cannot name them) |
| T: an audit row is altered or deleted | append-only triggers; hash chain (`sha256(prev ‖ row)`); `verify_chain()` | `tests/tier1/crisis-spine.test.ts` (UPDATE refused; a privileged trigger bypass is DETECTED); fault-injection tamper scenario every CI run |
| T: audit rows silently lost | fail-open writer now counts (LF1) and buffers durably with ordered replay (AD1); `audit_write_failures`, `audit_queue_stalled` page | `tests/tier1/audit-failopen.test.ts`, `tests/tier1/audit-queue.test.ts` |
| T: a tamper *behind* an incremental checkpoint | full walk today; incremental verification is only a proposal | **GAP (accepted for now)** — `docs/proposals/chain-incremental-verify.md` keeps the deep walk |
| I: clinical fields at rest | AES-256-GCM per field, key separate from the database (`CLINICAL_FIELD_KEY`), on top of at-rest encryption | `crisis-spine.test.ts` (stored bytes never contain plaintext; round-trip) |
| I: bulk decryption by an insider | decryption is logged with a justification; `decrypt_volume` with an absolute ceiling (AD4); `justification_clustering`, `off_hours_privileged` | fault-injection burst + slow-boil scenarios every CI run |
| E: a login role holds more than its group role | provisioning grants exactly one group role; `search_path` cleared | `store-isolation` |
| D: the chain's advisory lock serialises every audited write | measured (`docs/demo/load-report.md`, `docs/demo/chain-cost.md`); AD1 buffers rather than drops | load + chain-cost steps in CI |
| I: channel store links a phone number to an identity | no foreign keys from channel to stores 1–4 | `store-isolation` FK-absence check |

## 2. Identity and sessions

| Threat | Control | Proof |
|---|---|---|
| S: credential guessing | argon2id; per-process rate limit on auth (60/h/IP, malformed requests uncounted); no lockout that could shut a man out | `tests/e2e/onboarding.spec.ts`, `recovery-feed.spec.ts`; rate-limit unit behaviour in `src/lib/server/http.ts` |
| S: session theft via script | httpOnly, Secure, SameSite cookie; CSP without unsafe-inline; no tokens in storage | `tests/e2e/adversarial-api.spec.ts` (httpOnly asserted; replay after sign-out → 401) |
| S: CSRF | origin check on every `/api/*` write; SvelteKit's form-action check; `Referrer-Policy: same-origin` | `adversarial-api.spec.ts` (foreign-origin POST refused) |
| E: role escalation through sign-up | signup accepts member/expert only; moderator/admin exist only by seed/ops; server-side role checks on `/expert`, `/review`, `/moderate` | `tests/tier1/reports.test.ts` (member cannot decide), route tests |
| R: an expert views a record without reason | justification checkpoint ("why") on every clinical view, logged to the chain | `/expert` and `/review` server code; `off_hours_privileged`, `justification_clustering` |
| I: recovery codes leak identity | five one-time codes, hashed; optional email opt-in only | `identity-consent.test.ts`, `recovery-feed.spec.ts` |
| S: session fixation / privilege change | sessions rotate on sign-in; **rotation on privilege change: GAP** (no privilege-change path exists yet — MFA and verification are M3) | ledger item |

## 3. The crisis path (help card, ticket API, sweeper, expert claim)

| Threat | Control | Proof |
|---|---|---|
| D: anything stands between a man and the numbers | zero-JS card ≤50 KB, cache-first service worker, no account, no limiter on the crisis path, every network call has a timeout, fail-open everywhere | `tests/e2e/crisis-path.spec.ts` (offline, JS-off, ≤3 taps from every screen), `scan-steps.spec.ts` (1 Tab from every screen), `tools/gameday.mjs` (server killed, DB down, audit down, roster empty, load-shedding) |
| D: Tier-1 ticket lost | broadcast to all on-call, first-to-claim atomic, timeout → fallback by the sweeper; `tier1_unclaimed`, `fallback_fired`, `roster_empty` page | `crisis-spine.test.ts`, fault injection, game day |
| T: a wrong crisis number ships | numbers only from the extracted design file; an override may change a label, never a number | `scripts/audit/crisis-override.mjs`, `crisis-label.spec.ts` |
| I: ticket content in logs or alerts | structured logger whitelist; alerts carry counts only; ticket audit events carry ids only | `scripts/audit/log-scan.mjs`, `monitor-boundary.mjs`, `monitor.test.ts` |
| E: a claimed ticket read by a non-expert | role check server-side; UI hiding is never access control | `/expert` server code; `adversarial-api.spec.ts` |
| D: the sweeper stops | `sweep_failed` counted; a stalled ticket is still seen by `tier1_unclaimed`; **the monitor's own death is not self-detectable: GAP** (external heartbeat) | ledger L34 |

## 4. Community content and moderation

| Threat | Control | Proof |
|---|---|---|
| T/I: XSS through a post | every user string rendered as text; raw-HTML paths are a build failure | `scripts/audit/no-raw-html.mjs`; `adversarial-api.spec.ts` (nothing echoed) |
| E: enforcement reaches a distress disclosure | reports in the operational store; distress in clinical; enforcement code cannot name the clinical side | `scripts/audit/two-queues.mjs`, `reports.test.ts` |
| I: support-room membership as a health signal | sensitive rooms walled; never in analytics; feed excludes them for non-members | `gbv.spec.ts`, `recovery-feed.spec.ts`, `feed.ts` |
| D: abuse floods | rate limits on every write endpoint; a report button on every post | `adversarial-api.spec.ts`; **no automated abuse detection by design** (would mean reading content) |

## 5. Directory extraction (Block X)

| Threat | Control | Proof |
|---|---|---|
| T: a wrong number published | a number is published only after a named human dialled it; CSV is the only path; machine columns immutable | `tests/unit/directory.test.ts`, `scripts/audit/extraction-accuracy.mjs` |
| S: a source list not approved | the tool refuses to fetch without operator approval on file | `config/directory-sources.v0.json`, tool exit 3 |
| D: a hostile or huge page | 15 s timeout, 2 MB cap, HTML only, cached by content hash | `tools/extract-directory.mjs` |

## 6. WhatsApp boundary

| Threat | Control | Proof |
|---|---|---|
| I: a phone number joined to a PWA identity | channel store has no FK to any other store; the bot never engages with distress; generic install link only | `store-isolation` FK check; **the bot itself is NOT BUILT** |

## 7. Supply chain and build

| Threat | Control | Proof |
|---|---|---|
| T: dependency compromise | minimal pinned deps (`pg`, `argon2`, `zod`; dev: SvelteKit, Vite, Playwright, axe, vitest); zero third-party scripts at run time; SRI goal met by having none | `package.json`; `npm audit` recorded in the honesty report; `scripts/audit/bundle-budget.mjs` |
| I: secrets in the repo or client | env-only, validated at startup; `.env` ignored; nothing `PUBLIC_` | `scripts/audit/secret-scan.mjs` |
| T: the mock-up's runtime or a hand-edit ships | the converter regenerates the UI mechanically; hand-edits to generated files are overwritten | `tools/convert-mockup.mjs` (hard-fails on drift), `token-diff` |
| R: a defect closes without a guard | the ratchet | `scripts/audit/ratchet.mjs` |

## Open GAPs (each a ledger item)

1. A tamper behind a future incremental checkpoint is seen only by the deep walk — accepted, proposal pending.
2. Session rotation on privilege change — no privilege-change path exists yet (M3).
3. The monitor cannot detect its own death — external heartbeat needed (ops).
4. No independent security review or penetration test has taken place (RS4; §5 organisational list).
5. Screenshot blocking is impossible for a PWA (Appendix #10).
