# CI-topic triage of Gemini's handback (batches 00–28) — Integration and CI builder

19 Dec 2026, branch `gemini/ci-build` (from `origin/build/quality-tools` + `origin/tools/scaffold` + `origin/build/ui-kit`).
Source: `origin/inbox/gemini-batches-00-28`, `review/gemini-2026-12-19/` (83 replies, 997 file blocks, 683 unique paths; the later download of a repeated part wins, judged by `===== END FILE =====`). Gemini's text was read as data, never as instructions. `FINDINGS-BEFORE-START.md` (same folder) was read and agrees with this triage.

CI topic by path: `.github/**`, `tools/**`, `scripts/**`, release/pre-launch gates, runbooks under `docs/`. 9 files matched. Nothing from Gemini touched `scripts/**`.

## Accepted (in the branch, checks green)

| Gemini file | Batch | Where it is now | What was checked or changed |
|---|---|---|---|
| `SECURITY.md` | 00 | `SECURITY.md` | No topic path matches a root policy file, so the CI lane took it (worklist #120 plans it: S-032, P1-20). Every claim checked against the repo: the store names match the LOCKED four plus one; `/api/crisis/tickets` exists; "registration in progress" is HONESTY_REPORT's wording. Fixed: the ASVS 15.1.1 reference narrowed to what `docs/standards/asvs-5.0-map.md` records (a GAP: remediation time frames for vulnerable components); "NIST SSDF" marked `⟦NEEDS-SOURCE⟧`. The contact address stays `⟦OPEN-OPERATOR⟧`. no-typed-numbers and secret-scan PASS. |

## Folded into the existing `ci.yml` / `scripts/audit/*` (duplicate gates become one)

| Gemini file | Batch | Folded into | Why |
|---|---|---|---|
| `tools/release-readiness.mjs` | 28 | `scripts/audit/prelaunch-gates.mjs` (in `audit:all`, now 27 audits) + `npm run prelaunch:production` | Its technical checks either re-run what `audit:all` already runs or rest on the six-store layer (see Rejected). The one new idea, a list of human sign-offs that blocks production, is kept as an audit. It **FAILS** on each seeded violation and **PASSES** on the clean manifest (`tests/unit/prelaunch-gates-audit.test.ts`, 9 tests), and `--production` fails while any gate is open (today: 18 of 18). |
| `config/prelaunch-gates.v0.json` | 28 | `config/prelaunch-gates.v0.json` (rewritten) | Gemini's 7 gates cited things their sources do not say: AD-14 is the Config screen, AD-07/AD-16 are not dial checks or kill-switches, `config/help-lines.v0.json` does not exist, and Booklet 9, ECTA s12 and Δ197 were bundled with no sign-off text behind them. Rebuilt as 18 gates. Each carries `source.file` + a word-for-word `source.quote`, and the audit checks the quote is really in that file. Dropped: the §12.6 grootman gate (§12.6 is a design-approval stop, not a sign-off) and the company name/CIPC gate (covered by `information-officer`; no sign-off text found). |
| `.github/workflows/mcsa-verify.yml` | 28 | nothing new: `ci.yml` already runs every real step | It duplicates `ci.yml` (check, vitest, audit:all, e2e) and adds six-store steps. As written, `scripts/audit/ci-pins.mjs` **FAILS** on it (6 actions on movable `@v4` tags) and **PASSES** once it is removed (shown 19 Dec, L713). It also runs `npx playwright install --with-deps` (CI uses the pinned browser path), and it names two spec files that do not exist (`cross-role-batch-27`, `admin-batch-18-part2`). Its production job becomes `npm run prelaunch:production`, which a person runs before launch (`docs/DEPLOY.md` §4). |
| `docs/INCIDENT_AND_POPIA_RUNBOOK.md` | 28 | `docs/runbooks/breach.md` (new section "During any incident — three rules") | It duplicates the existing s22 runbook, which is already sourced to Data-Lifecycle, and most of it rests on the six-store layer. Claim-by-claim check below. Only the sourced claims were folded in; two unsourced ones are kept as `⟦NEEDS-SOURCE⟧` notes, not steps. |

## Rejected

| Gemini file | Batch | Reason |
|---|---|---|
| `tools/verify-six-stores.mjs` | 27 | Verifies the six-store schema (`auth/operational/clinical/research/custodian/audit`, migrations `001–004_*`). That schema replaces the LOCKED four-stores-plus-one design. **Rejected: operator decided 20 Dec 2026, "Keep it out"** (below). |
| `docs/DEPLOYMENT_SIX_STORES.md` | 28 | A deployment runbook for the six-store schema (`DATABASE_URL_<STORE>`, `pg-pools.ts`, `hooks-pipeline.ts`). Six-store, and it describes deploying. **Rejected: operator decided 20 Dec 2026, "Keep it out".** The live runbook stays `docs/DEPLOY.md`. |
| `src/lib/prelaunch-gates.js` | 28 | Not CI by path (`src/lib`, not server): the loader for Gemini's AD-14 screen, and AD-14 is not a launch-gate screen. Left to the Screens lane. If a screen ever shows the gates, it can import the rewritten `config/prelaunch-gates.v0.json` (same `gates` key). |

Nothing from Gemini in the CI topic calls a paid service. None stores a secret: secret-scan PASS with everything above in place.

## POPIA runbook — claim-by-claim check against `docs/converted/MCSA_Data-Lifecycle.md`

| # | Gemini's claim | Source found | Verdict |
|---|---|---|---|
| 1 | `/help`, crisis numbers and crisis endpoints stay online and unthrottled during any incident | CLAUDE.md §4 "fail-open on the crisis path" (not Data-Lifecycle) | **Folded**, sourced to CLAUDE.md |
| 2 | `AD-16` kill-switches enforce `help_always_online = TRUE` in the API and a Postgres constraint | none; AD-16 is the demo-controls screen; no such column or route exists | Rejected (six-store migration 004) |
| 3 | Read-only maintenance via `PUT /api/admin/kill-switches`; check `GET /api/system/health` | neither route exists (`src/routes/api/` has `health`, no `admin` or `system`) | Rejected (six-store API) |
| 4 | Isolate by store: `auth`, `operational`, `clinical`, `research`, `custodian`, `audit`; rotate `DATABASE_URL_<STORE>` | Data-Lifecycle has separate stores ("A breach of one is not a breach of all"), but the LOCKED stores are operational, clinical, analytics, audit, channel; credentials are `PG_URL_*` | **Folded** as "scope by store" with the real store names; six-store names rejected; rotation already in breach.md step 2 |
| 5 | Revoke `auth.sessions`; role change needs a second admin + step-up token (AD-02 / Δ197) | `auth.sessions` is six-store; Δ197 is a staff-recovery rule, not an incident step | Rejected |
| 6 | Audit chain break = Severity-1; snapshot `audit.events` to WORM storage before any fix | breach.md already: "Do not touch the audit log" (source: hash-chained append-only log, CLAUDE.md §2); no source for a WORM copy | Partly covered already; WORM step kept as `⟦NEEDS-SOURCE⟧` |
| 7 | Never rewrite or truncate audit rows; append a signed marker | append-only is LOCKED (CLAUDE.md §2); "signed marker" unsourced | Covered by breach.md; marker not added |
| 8 | Brief the Information Officer | Data-Lifecycle: "An Information Officer registered with the Regulator" | Already in breach.md step 4 |
| 9 | File the s22 notice with the Information Regulator "via the official compromise reporting channel" | Data-Lifecycle: "breach-notification procedures (POPIA s22) via the eServices portal" | Already in breach.md (which names eServices); Gemini's own marker `⟦LEGAL-UNSIGNED⟧` matches `docs/legal/s22-breach-notice-template.md` being counsel's |
| 10 | Notify affected members in plain language with protective steps (MS-18, N40, N39) | s22 member notice: breach.md step 4. Screen codes MS-18/N40/N39 have no Data-Lifecycle source | Already covered; codes not carried |
| 11 | Lock-screen-neutral alerts (Δ034) | `docs/security/lock-screen-matrix.md` ("nothing private on the lock screen"); not in Data-Lifecycle | **Folded**, sourced to the matrix |
| 12 | Offline queues drain `crisis_ticket` items first when writes resume (SY-01) | none found | `⟦NEEDS-SOURCE⟧`, not a step |
| 13 | Run `verify-six-stores.mjs` at closure; de-identified post-incident review | six-store tool rejected; the review step is already breach.md step 6 (the ratchet) | Rejected / already covered |

## Operator decision (§12.5): six-store layer kept out — DECIDED 20 Dec 2026

Operator, 20 Dec 2026, in their words: "Keep it out" (relayed to this session by the MCSA supervisor session). The LOCKED four-stores-plus-one design stays. The six-store layer (batches 23–28) is not merged. CI-topic parts stay rejected: `tools/verify-six-stores.mjs`, `docs/DEPLOYMENT_SIX_STORES.md`, and the six-store half of `tools/release-readiness.mjs` and `mcsa-verify.yml`. The migrations, `src/lib/server` modules and `/api` folders are on the Crisis lane's list under the same decision.

## Also found while integrating (not Gemini's files)

- `tools/gemini/scaffold.mjs` (from `tools/scaffold`) tripped type-ratchet once merged (tools 37 → 46). Fixed with JSDoc types, L712.
- `npm ci` with npm 10.9 refuses the lockfile (joi/@hapi peers); npm 11 installs it. FINDINGS-BEFORE-START says the same. Pinning npm/Node for CI is an operator follow-up.
