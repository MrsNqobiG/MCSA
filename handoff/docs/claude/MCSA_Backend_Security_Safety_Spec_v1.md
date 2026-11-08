# MCSA — back end, data, cybersecurity and systems safety: spec and build brief (v1, SKELETON, 29 Sept 2026)
**Scope (operator, 29 Sept):**
- **Scale:** pilot now, **ready for about 100,000 men without a rewrite**.
- **Hosting:** undecided, so everything must **stay portable** (containers plus Postgres, any SA host).
- **Deliverable:** spec plus Claude Code build brief, **grounded in measurements run on the real code**.
- **Covers:** code hygiene, scalability, data storage, data cleaning, **all data handling, collection and processing**, the stack, cybersecurity, and systems safety.

## Limitations first
- **No security is "uncrackable".** You asked for security that Claude Mythos couldn't crack.
  - Claude Mythos is Anthropic's model, announced April 2026, that "autonomously discovers zero-day vulnerabilities and creates exploits". Under Project Glasswing it found 23,019 issues, 6,202 of them high or critical, across 1,000+ open-source projects (Help Net Security, 26 May 2026; a news source, not Anthropic's own page).
  - Anthropic's own lesson from that work: "The relative ease of finding vulnerabilities compared with the difficulty of fixing them amounts to a major challenge".
  - **So the state-of-the-art answer is not an unbreakable wall.** It is (1) **assume breach and keep what can be stolen worthless** (minimal data, encryption per record, keys held apart); (2) **find our own bugs first**, continuously and with AI assistance; (3) **patch fast**; (4) **detect and contain**. Nobody can honestly promise more.
- **How the measurements were taken:** in the cloud workspace, on the frozen `build/st5` snapshot, running Postgres 16.13 and Node 22. Not on the operator's machine. Not in CI.
- **Standards:** the versions come from the benchmark register (fetched 29 Sept). Items marked **NOT CONFIRMED** are not facts.

---

## Measurements, 29 Sept (label A: reproducible; logs in the workspace `audit/logs/20–23`)
| # | Measurement | Result | What it means |
|---|---|---|---|
| M-1 | **Type check** (`tsc --noEmit`, the project's own strict tsconfig) | **489 errors.** 223 are one kind, TS2591 (Node type definitions missing), and 143 are implicit `any`. 168 are in `src/` excluding the missing Node types | **CI never type-checks.** Its steps are install, migrate, provision, seed, fault, image, build, audits, Tier-1, e2e, load and game day. No `tsc` or `svelte-check` |
| M-2 | Spot-check of flagged "missing functions" (`wire.js:231,239,245,257`) | The functions **do exist** (`MockupApp.svelte:90,115,119,123`) | The type declaration for the host object is **out of step** with the code: type drift, not runtime bugs |
| M-3 | **Lint and format** | **No ESLint, Prettier or svelte-check** in `package.json` or CI | No automated style or bug-pattern checks |
| M-4 | **Swallowed errors** | **26** `catch(() => {})`-style sites; 19 in `MockupApp.svelte` (e.g. saving lesson progress fails silently) | Failures the man and the operator never see |
| M-5 | Explicit `any` | 6 | Low |
| M-6 | **Largest files** | `Phone.svelte` 1,120 lines; `MockupApp.svelte` 709; `wire.js` 534; `logic.js` 430 | The converted mock-up is monolithic; hard to change safely |
| M-7 | **Duplication** (jscpd, 60-token minimum) | 9 exact clones; 91 lines (**1.15%**) | Good |
| M-8 | **Test coverage** of `src/lib/server` (vitest v8) | Statements **88.9%**, branches **78.1%**, functions 87.8%, lines 94.2%. Lowest branch coverage: `metrics.ts` 0%, `crypto.ts` 50%, `env.ts` 60%, `rights.ts` 63%, `audit.ts` 67% | Strong overall. **Crypto and audit branches are the weakest, and they matter most.** Coverage doesn't prove the tests would catch a bug (see F-001) |
| M-9 | **Dependencies** | Up to date except TypeScript 6.0.3 (7.0.2 available) and patch releases. `npm audit`: 3 low (cookie, via Kit). Licences: MIT 32, ISC 4 (plus the private app) | The stack is current |
| M-10 | **In-memory state** (breaks with more than one server) | Rate-limit buckets live in a module-level `Map` (`http.ts:9`); metrics are per-process (`metrics.ts`); the audit fallback queue is a **local file** (`audit-queue.ts:20`, `/data` volume in `fly.toml`) | Fine on one server. Multiply each rate limit by the number of servers and lose buffered audit events with a machine, **before 100k** |
| M-11 | **Background jobs** | 4 `setInterval` jobs **in every web process** (`hooks.server.ts:34–57`): crisis sweeper (30 s), audit drain (30 s), deletion purge (hourly), monitor. The lease reclaim uses `FOR UPDATE SKIP LOCKED` (`triage.ts:178`) | With N servers every job runs N times. The sweeper is partly protected; the monitor and purge aren't shown to be |
| M-12 | **Database connections** | `max: 5` per store pool (`db.ts:34`). The app uses up to 6 stores, so up to **30 connections per server**. Postgres `max_connections` = 100 | About 3 servers before connections run out, without a connection pooler |
| M-13 | **Schema quality** (live database) | 0 tables without a primary key; **no** timestamp columns lacking a timezone; **15 foreign-key columns with no index starting on them** (e.g. `posts.account_id`, `dm_messages.sender_id`); **`bookings.day` and `bookings.time` are free text**; lineage columns (`source`, `captured_at`, `pipeline_version`) on **21 of 29** tables | Mostly clean. Indexes and real session times are needed before scale |
| M-14 | **Audit chain throughput** (U0) | Verify 29 ms at 10k rows, 298 ms at 100k; inserts about 28–33k rows/s under the chain lock | Not a bottleneck at 100k users |
| M-15 | **Load** (U0; workspace hardware) | Browse p95 120 ms; crisis-day p95 250 ms; **sign-up p95 6.6 s** in a 40-person rush | Sign-up is the slowest path |
| M-16 | **Container** | Multi-stage build; **non-root user** `mcsa`; `node:22-bookworm-slim`; body limit 1 MB (`Dockerfile`). Image **not built** here (no Docker daemon) | Good base; scanning and SBOM missing |
| M-17 | **Security headers** | CSP configured in `svelte.config.js:7`; the full header set is not yet checked | Checked in B9 |
| M-18 | **Input validation** | `zod` used in 23 files | Good base for the data-quality unit |

**Plus earlier findings:**
- **F-001:** the crisis test exercises a function production doesn't use.
- **F-002:** the keyword list is English-only.
- **F-007:** the pre-sort catches 44 of 91 synthetic positives.
- **F-008:** a flagged distress post leads nowhere.

---

## Phase 0 — Diagnostic
- **D1:** mostly checkable (A): measurements, standards, tests. Judgment (B): architecture trade-offs.
- **D2:** 13 units (B1–B12 plus the brief).
- **D3:**
  - Local: each unit.
  - Global: one data lifecycle; one security model; crisis path availability first; portability.
- **D4 silent failures:**
  - (a) Claiming security properties that aren't tested (**blind-risk**).
  - (a) Scaling advice that breaks the crisis path's guarantees, e.g. duplicate sweepers creating double broadcasts (**blind-risk**).
  - (a) Standards cited from memory (**blind-risk**).
  - (a) Over-engineering a pilot.
- **D5 anchors:** the benchmark register §6–9 and §11; the measurements above; OWASP ASVS 5.0; NIST CSF 2.0; ISO 14971; STPA.
- **Task class: C.**

## Phase 1 — Units
| # | Unit | Must include |
|---|---|---|
| B1 | **Code hygiene gates** | `tsc` + `svelte-check` + ESLint + Prettier as **blocking** CI steps; clear M-1 (add Node type definitions, **a new dev dependency under CLAUDE.md §12.3**; fix the host-object types; remove implicit `any`); replace all 26 silent catches with logged, user-visible failures (M-4); split the mock-up monolith by screen (M-6); a rule for file size and complexity |
| B2 | **Test strength** | Mutation testing on the crisis, authz, crypto and audit modules; fix F-001; raise branch coverage on `crypto.ts`, `audit.ts`, `rights.ts`, `env.ts` (M-8); property-based tests for the pre-sort (spelling, SMS, code-switching; F-007) |
| B3 | **Scalability to 100k** | Stateless web servers; **rate limits and metrics in Postgres or a shared cache** (M-10); **background jobs run once**, through a Postgres advisory-lock leader or a separate worker process (M-11), **with a test that a crisis ticket is never broadcast twice**; a connection pooler and fewer pools (M-12); a transactional outbox for notifications; read replicas later; CDN for static assets; capacity test at 100k-scale synthetic data |
| B4 | **Data model hygiene** | `bookings` day/time → `timestamptz` plus the man's timezone (M-13); indexes on the 15 foreign-key columns; lineage columns on every table; expand-and-contract migrations with a migration test; a naming-convention check |
| B5 | **Data storage** | Postgres **18 is current**, and 16 is supported to Nov 2028: plan the upgrade. PITR backups with scheduled restore tests. Encryption at rest (host) plus field-level (built) plus **a key per record and KMS** (pro spec P16). Object storage in-region, encrypted, for documents and audio. Retention engine (P16). Portable across SA hosts |
| B6 | **Data cleaning and quality** | Validation at every boundary (zod, M-18); **ISO/IEC 25012** quality dimensions turned into automated checks; Unicode normalisation of text in all 5 languages; duplicate removal; directory data re-verification cadence (built, per the Decision Record); quality dashboard; quarantine for bad records |
| B7 | **Observability and SLOs** | OpenTelemetry traces and metrics (the JavaScript SDK has them stable); structured logs (the allow-list in `log.ts` is built); SLOs with the **help path first**; error budgets; alerting to a person; on-call runbooks (SRE limits, register §11d) |
| B8 | **DevOps and supply chain** | DORA's five metrics; **SLSA v1.2** provenance; **CycloneDX 1.7 SBOM** on every build; **OpenSSF Scorecard**; pinned GitHub Actions; fix CI trust (every step uses `continue-on-error` and only a final gate enforces it; results are force-pushed to a branch); image build and scan (M-16); automated dependency updates; release and rollback runbook |
| B9 | **Cybersecurity** | **OWASP ASVS 5.0 Level 2 across the app, Level 3 on the crisis, clinical and auth paths** (Level 3 fit **[to be confirmed against ASVS text]**); OWASP Top 10:2025; **passkeys** (WebAuthn L3) with TOTP fallback; NIST SP 800-63-4; zero trust (800-207); least privilege (800-53 AC-6); header and CSP review (M-17); secrets in a vault or KMS; **threat models for security and for privacy**; **independent penetration test before launch** (Decision Record); a vulnerability disclosure policy; **continuous AI-assisted scanning of our own code** (the Glasswing lesson); **patch timelines** for each severity; assume-breach design (B5 keys, B12 minimisation); incident response to NIST SP 800-61 Rev. 3 (in the risk plan) |
| B10 | **Systems safety** | **STPA** hazard analysis of the crisis path (human-in-the-loop control structure); an **ISO 14971**-style risk file; an **IEC 62304**-style lifecycle with a list of third-party software (the dependencies) and safety classification of the crisis units; safety requirements traced to tests; scheduled fault injection and game days (built: 8/8 faults, 5/5 scenarios); safety monitors (built); a named clinical safety officer role (DCB0129 model); a structured safety case (format **[NOT CONFIRMED: which notation standard to cite]**) |
| B11 | **Engineering the AI parts** (P8a, P15, M10, G12) | Hard isolation from the crisis path (import-graph test); sign-off state machine; evaluation sets before release; defences from the OWASP GenAI LLM Top 10 2026 (entries **NOT CONFIRMED**), especially prompt injection through a man's text; in-country provider or on-device; logging with no content in logs; a kill switch |
| B12 | **All data handling, collection and processing** (operator, 29 Sept) | For every field: purpose → lawful basis → minimal collection → store → who processes it (including AI and third-party services) → quality checks → retention → deletion. Covers POPIA's conditions (accountability, processing limitation, purpose, further processing, information quality, openness, security, participation) and **s26–27 and s32** for health data; s71 automated decisions; s72 cross-border. **De-identification at capture** for analytics (built per the gate0 data-store matrix; to verify); a record of processing; a privacy impact assessment; consent and withdrawal paths; the man's rights (s23–24); sub-processor contracts (s21). Anchored to the project's Data-Lifecycle doc and `docs/gate0/03-data-store-matrix.md` |
| X | **Build brief** | Ordered units, CLAUDE.md stop points (§12.3 new dependencies: `@types/node`, ESLint, Prettier, svelte-check, OTel, a pooler, KMS client, scanners), tests, and what must not change (crisis path, two queues, store isolation) |

## Rubric
**(a) Mechanical:**
- every claim traces to a measurement, a file:line or a sourced standard;
- every new dependency is listed for §12.3 approval;
- every scaling change has a test that the crisis path is unchanged (no double broadcast, no lost ticket, help available);
- every security control maps to an ASVS requirement ID when B9 is filled.

**(b) Judgment lenses:**
- **Proportionate:** pilot-cheap now, 100k-ready later.
- **Assume breach:** stolen data is worthless.
- **Help path first.**
- **Portable.**
- **Panel lens:** auditable evidence.

## Risk register
1. **Untested security claim** (blind-risk). Every control needs a test or an external check (pen test).
2. **Scaling change breaks crisis guarantees** (blind-risk). Duplicate-broadcast and lost-ticket tests under multiple instances.
3. **Standard cited from memory** (blind-risk). Fetch-before-cite; the NOT CONFIRMED labels stay until fetched.
4. **Over-engineering.** Each unit states its "pilot now" and "at 10k/100k" steps separately.
5. **Dependency sprawl.** The §12.3 approval list plus Scorecard.

## Phase 1½ — Calibration
- **Probe G** (passes but bad): every control listed and mapped to ASVS, but nothing is ever tested against a real attacker.
  - **Patch:** B9 requires an independent pen test and continuous self-scanning with tracked findings and fix times.
- **Probe F** (good but fails): a deliberately simple single-server pilot that fails the "stateless" check.
  - **Patch:** B3 accepts the single server for the pilot, provided the multi-instance changes are built and tested behind a switch before scaling past one server.

## Open decisions
1. **APPROVED by the operator, 29 Sept 2026 (§12.3):** Node type definitions (`@types/node`), ESLint, Prettier, svelte-check and OpenTelemetry, as listed in the question put to the operator. **Not covered by this approval** and still needing §12.3 sign-off: a connection pooler, a KMS client, security scanners, and any other new dependency.
2. **[OPERATOR]** Upgrade TypeScript 6 → 7 now or later.
3. **[OPERATOR]** Pooler and KMS choices, kept host-portable.
4. **[OPERATOR] PENDING:** Budget for an independent pen test before launch (the Decision Record already requires one). As of 29 Sept 2026 the operator is waiting on a response to a submitted form before deciding.
5. **[OPERATOR]** Adopt a vulnerability disclosure policy and set patch timelines.
6. **Node 22 vs 24:** Node 22's current support status is **NOT CONFIRMED** (nodejs.org not fetched). Check before choosing.

---
## Skeleton verification block
**Re-derived:**
- 489 errors and their split (grep counts of the full `tsc` log);
- the functions exist (grep at `MockupApp.svelte:90,115,119,123`);
- 26 silent catches (grep);
- file line counts (`wc`);
- coverage figures (`coverage-summary.json`);
- M-12 `db.ts:34`;
- M-13 SQL output (logs/21);
- Dockerfile `USER mcsa`;
- CSP at `svelte.config.js:7`;
- CI step list (`ci.yml`);
- Mythos figures (Help Net Security fetch).

**Candidate defects:**
1. **REAL, fixed.** I first framed the 489 errors as bugs. M-2 shows the sampled "missing functions" exist, so these are type drift and configuration, now stated that way.
2. **REAL, fixed.** The M-13 "15 unindexed foreign keys" check looks only at an index starting with the key's first column. Composite keys like `room_members(room_id, account_id)` count as unindexed for `account_id` lookups. Wording now says "no index starting on them".
3. **DISMISSED.** "The audit chain lock is a scaling bottleneck." Evidence: 28–33k rows/s under the lock (U0) is far above what 100k men generate.
4. **DISMISSED.** "Coverage 88.9% means well tested." The M-8 row itself says coverage doesn't prove the tests would catch a bug, citing F-001.

**Result:** 13 units, each present once.
