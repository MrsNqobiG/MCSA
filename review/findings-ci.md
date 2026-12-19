# Findings — Integration and CI tester (`gemini/ci-tests`)

19 Dec 2026. Tested `origin/gemini/ci-build` at **615e95c** (ledger L712–L714, `review/ci-triage.md`).
Environment: this cloud container, Node 22.23.5, `npx -y npm@11 ci`, local PostgreSQL 16 with CI's synthetic env (`.github/workflows/ci.yml` `env:` block), production build present. GitHub Actions was **not** run (pushes to `gemini/**` do not trigger `ci.yml`); everything below is local.

## Limitations first

- An audit catches only what it mechanically checks (CLAUDE.md §6). That includes the tests I wrote. A green run of them would mean "these seeds go red", not "the gate is complete".
- Most attacks run the real audit script from a throwaway copy holding only the seed, because the audits read files relative to their own path. Fidelity was checked: the key seeds were repeated against the **real tree** (then reverted) with the same results (table below, column "real tree").
- Not seeded: `i18n-coverage`, `screen-parity` and `extraction-accuracy`, because each needs a hand-built fixture of the generated data and I ran out of time. They are listed as untested, not as passing.
- I did not run the e2e suite, load or gameday, Trivy, Alloy, Lighthouse or Scorecard; they are CI-only or download tools.
- Every number seeded is all zeros. No real or plausible phone number was typed.
- No builder code was changed.

## Baseline

`node scripts/audit/run-all.mjs` (CI=true, strict): **27 of 27 PASS**, 0 SKIP. This matches the builder's L713 claim. Summary aggregation was checked: under strict mode a SKIP becomes exit 1, and an empty list is exit 1.

## Severity scale used here

| Sev | Meaning |
|---|---|
| **S1** | A LOCKED item can be breached and every gate stays green (store separation, crisis numbers, raw HTML, secrets reaching the repo). |
| **S2** | CI cannot produce its evidence, or a gate passes broken input on a CLAUDE.md §4 rule. |
| **S3** | A gate passes a less likely or partly covered violation. |
| **S4** | Wording or a stale claim, with no effect on what runs. |

"Code" = the gate is wrong (corrector A's lane). "Test gap" = the gate does what it says but nothing checks the case.

## Gates that PASSED on broken input

Each row has a red test in `tests/unit/ci-gates-attack.test.ts` or `tests/tier1/ci-gates-db-attack.test.ts`. Run it with `npx vitest run <file>`. Every describe block also has **controls** (clean input passes; a shape the gate already catches fails), and all 19 static controls plus 3 database controls pass. A red attack therefore means the gate passed, not that the harness broke.

| # | Gate | Seed (broken input) | Gate result | Real tree | Sev | Kind |
|---|---|---|---|---|---|---|
| F1 | `store-isolation` + `db-grants` | `CREATE VIEW clinical.zz_handles AS SELECT handle FROM operational.accounts; GRANT SELECT … TO mcsa_cl`: the **clinical login reads identity** (the query succeeds) | both PASS | throwaway DB | **S1** | code |
| F2 | `store-isolation` | `GRANT SELECT ON operational.posts TO mcsa_cl` (it probes only one table per store: `operational.accounts`) | PASS (db-grants catches it, so CI as a whole is red) | throwaway DB | S3 | test gap |
| F3 | `secret-scan` | A credential-shaped literal in `tests/`, in `.github/workflows/`, in a tracked `.env.production`, or in a PKCS#8 `BEGIN PRIVATE KEY` block | PASS | yes (tests/ + PKCS#8 in config/) | **S1** | code |
| F4 | `secret-scan` | A real `password: '…'` placed after an allow-listed `change-me` one in the same file (`text.match` is not global: only the first hit per pattern is judged) | PASS | sandbox | S2 | code |
| F5 | `secret-scan` | A JWT (contains `.`), or a `ghp_…`-shaped token under an innocent variable name | PASS | sandbox | S2 | code |
| F6 | `no-raw-html` | `el.innerHTML += x`, `el.outerHTML = x`, `el['innerHTML'] = x`, `createContextualFragment(x)`, `<iframe srcdoc={x}>`, and `innerHTML =` in a `.mjs` under `src/` | PASS | yes (`innerHTML +=`) | **S1** | code |
| F7 | `no-typed-numbers` | A contiguous 10-digit number, a `+27 …` number, a bare 5-digit short code (the police and ambulance lines have this shape), a number in a `.yml`, or a hand-written file under `src/lib/mockup/` (the whole folder is skipped as generated) | PASS | yes (contiguous) | **S1** | code |
| F8 | `log-scan` | `log.info('post saved: ' + post.body)`: the sanctioned logger's `msg` is a free string that is never sanitised (`src/lib/server/log.ts` `emit`) | PASS | yes | **S1** | code |
| F9 | `log-scan` | `log.info('x', { reason: post.body })`: whitelisted keys carry any value | PASS | sandbox | S2 | code (the gate's header says so; there is no compensating test) |
| F10 | `log-scan` | `console.trace(body)`, `process.stdout.write(body)` | PASS | yes (`console.trace`) | S2 | code |
| F11 | `ratchet` | `## L999` with an **unbolded** `DEFECT:` and no GUARD | PASS | yes | S2 | code |
| F12 | `ratchet` | A `### …` heading with `**DEFECT:**` placed before the first `## L` entry; `GUARD: none possible —` with no reason; a GUARD line inside a code fence | PASS | yes (first two) | S3 | code |
| F13 | `ci-pins` | `pull_request_target` + `actions/checkout` of `github.event.pull_request.head.sha` + `npm ci` | PASS | yes | S2 | code (no check exists) |
| F14 | `ci-pins` | Job-level `contents: write` in any workflow **other than `ci.yml`**; flow-style `permissions: { contents: write }` on a ci.yml job | PASS | yes | S2 | code |
| F15 | `ci-pins` | Flow-style step `- { uses: actions/checkout@v4 }` (the `uses:` regex is line-anchored) | PASS | yes | S2 | code |
| F16 | `ci-pins` | A workflow that is not valid YAML (only `run:` bodies are checked, with `bash -n`) | PASS | sandbox | S3 | code |
| F17 | `ci-pins` | A job running `npx vercel deploy --prod` (no deploy or paid-service check exists; §12.2) | PASS | yes | S2 | test gap |
| F18 | `prelaunch-gates` | **Self-citation**: `source.file: config/prelaunch-gates.v0.json` (the quote is always "found" in the manifest itself); or citing `review/ci-triage.md` | PASS | `--file` | **S1** for launch | code |
| F19 | `prelaunch-gates` | A gate titled "Crisis numbers re-dialled by a human" whose quote is about the Information Officer: the title and scope are never compared with the source | PASS | `--file` | S2 | code (needs a reviewed id→source map, or a human) |
| F20 | `prelaunch-gates --production` | Every gate flipped to `blockingForProduction: false` → "every blocking gate signed by a person"; or 17 of 18 gates **deleted** and the last signed | PASS (exit 0) | `--file` | **S1** for launch | code: the gate set is not locked to its sources |
| F21 | `prelaunch-gates` | Signoff `on: 2026-02-31` (no such day); `evidence: ../../…/etc/hostname` (outside the repo); `evidence` = the manifest itself | PASS | `--file` | S3 | code |
| F22 | `dead-code` | One new unused file. Knip 6.56.2 reports it (`Unused files (1)`), but the gate counts `files 0`, because Knip 6 puts unused files in `issues[].files` and the audit reads only a top-level `report.files` | PASS | **yes** (real Knip) | S2 | code: the whole "files" count has been dead since Knip 6 |
| F23 | `bundle-budget` | `<script>` in `static/help-card.html`, the copy served at `/help-card.html`. Only `src/lib/generated/crisis-card.html` is checked. Mitigated: `npm run build` regenerates both copies before CI's audit step | PASS | yes | S3 | test gap |

## CI failures (not a gate passing broken input)

| # | What | Reproduction | Sev | Kind |
|---|---|---|---|---|
| C1 | **Every CI run fails at install.** `ci.yml` (both jobs) and `mutation.yml` run `npm ci` on `node-version: 22`, which ships npm 10.9.x. npm 10 refuses the lockfile: `EUSAGE … Missing: joi@18.3.2 from lock file` (+ six `@hapi/*`). Every later step runs on missing `node_modules`; the `report` gate then fails on `install: failure`. So no CI evidence (audits, tier1, e2e) is produced on any push. The builder listed this as an operator follow-up (L712) and did not change it, so it stays open. | Copy `package.json` + `package-lock.json` to an empty folder; run `npm ci --ignore-scripts --dry-run` with npm 10.9.9 → EUSAGE. With `npx -y npm@11 ci` → installs. Static check: the test "CI installs with an npm that accepts the lockfile". **Confirmed in real CI:** the latest `ci-results` publish (commit 6679c7e, this branch's base, run 50212627362) shows `install: failure` with the same EUSAGE, then every later step `failure`; the last five Actions runs on `build/quality-tools` / `build/ui-kit` (15–18 Dec) concluded `failure`. | **S2** | code (workflow) |

## Workflows — syntax, permissions, triggers, deploy and paid services (task item 3)

- **Syntax:** both `ci.yml` and `mutation.yml` parse as YAML (PyYAML 6.0.3); every `run:` block passes `bash -n` (ci-pins).
- **Least privilege:** the workflow level is `contents: read` in both. Only `report` has `contents: write`, used to push `ci-results`; `scorecard` has `contents: read, actions: read`. No job other than `report` writes. Checked by parsing, not by regex.
- **`pull_request_target`:** not used anywhere. The triggers are `push` (main, `build/**`), `pull_request`, `schedule` and `workflow_dispatch`. Note: `report` keeps `contents: write` on `pull_request` runs from same-repo branches. Its publish step is `if: github.event_name == 'push'`, and its other steps only parse artifacts (JSON via `require`, grep), so I found no path from PR content to a write. **Not exploitable as far as I could see; S4.** Nothing guards it either (F13/F14).
- **Deploy:** no job deploys. `docker build` is local, and the `ci-results` push is a branch in the same repo. `fly deploy` appears only in `docs/DEPLOY.md`, run by a person.
- **Paid services:** none called. `AI_PROVIDER: fake` and `ALERT_SENDER: fake` are set; no API key exists in CI; Scorecard has `publish_results: false`. Downloads are the Alloy jar and Trivy, both SHA-256-pinned; Playwright browsers are version-pinned but not hash-pinned (S4). The only cost is **GitHub Actions minutes on a private repo**: `mutation.yml` runs 12 jobs × up to 240 min weekly, and `ci.yml` runs 6 jobs per push. That is metered beyond the free quota and is worth the operator's knowledge, but it is not a paid service call.
- **Not run in CI:** `gemini/**` branches do not trigger `ci.yml`. Every "27/27 PASS" in L712–L714 is a local result (the builder says so).

## Runbook and doc claims against their sources (task item 4)

| Claim (file) | Source checked | Verdict |
|---|---|---|
| "no limiter, outage or error may ever stand between a man and the numbers" (breach.md, new) | `CLAUDE.md:96` | ✓ word for word |
| "A breach of one is not a breach of all, and the audit log never contains health data" / "the single most important control" (breach.md) | `docs/converted/MCSA_Data-Lifecycle.md:177` | ✓ |
| Store list "operational, clinical, analytics, audit, channel" (breach.md, SECURITY.md "four-plus-one database schemas") | live DB / `scripts/audit/db-grants.mjs` | **S4, incomplete:** the database has a sixth schema with its own login, `monitor` (incidents, alerts, and the view `monitor.audit_events` over `audit.log`). An incident touching `monitor` has no scope line. This is not Gemini's six-store layout; it predates it (Block M). |
| "nothing private on the lock screen" (breach.md) | `docs/security/lock-screen-matrix.md:3` | ✓ (the quote sits in the status line as a citation of "canonical 24 Oct") |
| "Today nothing reaches a lock screen at all: no sender exists (§12.3)" | `src/lib/server/alert-outbox.ts:18,60` (`ALERT_SENDER` defaults to `none`); `web-push` is installed but imported nowhere (knip-ignored) | ✓ |
| Two ⟦NEEDS-SOURCE⟧ notes (WORM copy, crisis-first drain) | grep of `docs/` | ✓ correctly marked; I found no source either |
| breach.md step 6, `monitor.incidents` | `db/migrations/0014_incidents.sql:9` | ✓ |
| breach.md step 7, "game-day.md, scenario 5, is the tabletop" | `docs/runbooks/game-day.md:22` | ✓ |
| SECURITY.md: `/api/crisis/tickets` | `src/routes/api/crisis/tickets/+server.ts` | ✓ |
| SECURITY.md: "company registration in progress" | `docs/submission/HONESTY_REPORT.md:24` | ✓ |
| SECURITY.md: ASVS 15.1.1 is a GAP | `docs/standards/asvs-5.0-map.md:419` | ✓ |
| SECURITY.md: card "≤50 KB, zero JS" | `CLAUDE.md:63` | ✓ |
| SECURITY.md: "hybrid post-quantum key-exchange configuration" | `docs/plan/v2-worklist.md:348` (S-544, a pending check, not a configuration) | **S4:** sourced only as a worklist item; the wording reads as if a configuration exists. A ⟦NEEDS-SOURCE⟧ or "planned" marker would fit the house style. |
| SECURITY.md: "Cybercrimes Act" (inside ⟦LAWYER-UNSIGNED⟧) | no project document | S4: already inside a lawyer marker; acceptable |
| DEPLOY.md §4: `prelaunch:production` must pass "before any real man uses it" | `fly.toml` `release_command` = migrate + provision only | **S3:** the launch gate is a sentence, not a step. `fly deploy` with 18 of 18 gates open succeeds. The gate cannot be wired unconditionally, because demo deploys are allowed open. Until a real-data deploy path checks it, it holds only as long as a person remembers. |
| DEPLOY.md: "migrations 0001–0013" | `db/migrations/` holds 43 files, up to `0047_saved_posts.sql` | **S4, stale** (pre-existing, from d87a225, 23 Sep; not the builder's new text) |
| Triage: ci-pins FAILS on Gemini's `mcsa-verify.yml` (6 × `@v4`) | the movable-tag test above (same regex) | ✓ plausible. That exact file was not re-run because it is not on the branch. |

## Six-store STOP item

On `gemini/ci-build`: no `verify-six-stores`, `DEPLOYMENT_SIX_STORES`, `release-readiness`, `mcsa-verify.yml`, `pg-pools`, `hooks-pipeline`, `DATABASE_URL_<AUTH|RESEARCH|CUSTODIAN>`, or `research.`/`custodian.` schema references in `src db tools scripts .github`. **No severity-1 breach found.** The words "six store roles" / "six login roles" in `docs/DEPLOY.md:41,57` and `scripts/audit/db-grants.mjs:6-7` are older and count the existing `monitor` login. They are not Gemini's six-store layout, but they will confuse the next reader (S4).

## Gates seeded and correctly RED (no finding)

`token-diff` (hand-written hex), `two-queues` (`onpointerdown`), `staff-authz` (an unguarded `src/routes/review/*` page), `ai-boundary` (an Anthropic SDK import outside `server/ai`), `security-boundary` (a security-folder import from `src/lib`), `monitor-boundary` (`decryptField` in the monitor), `prefs-local` (`reducedMotion` in an API route), `no-flash` (a 100 ms infinite animation), `handover-drift` (a missing npm script), `stpa-trace` (a UCA row with no guard), `type-ratchet` (`: any`), `plan-tracker` (a done row with missing evidence), `e2e-skips` (one skipped test), `crisis-override` (`field: "number"`; my first seed used a wrong key and stayed green, but the generator ignores that key and the card was unchanged, so it is not a finding), `summary` (SKIP fails under strict). Controls for secret-scan, no-raw-html, no-typed-numbers, log-scan, ratchet, ci-pins, prelaunch-gates, dead-code, bundle-budget, store-isolation and db-grants also go red where they should.

## What I committed

- `tests/unit/ci-gates-attack.test.ts`: 62 tests (19 controls pass; **43 attacks fail on 615e95c**, one per row above).
- `tests/tier1/ci-gates-db-attack.test.ts`: 5 tests in a throwaway database `mcsa_gates_<pid>`, dropped afterwards. It changes no role or membership (roles are cluster-wide) and restores `docs/audit/U4-db-grants.md`. 3 controls pass; **F1 and F2 fail**. It skips without `PG_URL_OWNER`, like the other tier-1 files.
- Seeded literals are built at run time, so the new files do not trip the gates they test. `audit:all` is still 27/27 PASS with them in place.

These failures are the findings. They must not be weakened, skipped or marked `.fails` to make CI green; each turns green when its gate is fixed. Corrector B: the controls are there so you can check that a red attack really is the gate.
