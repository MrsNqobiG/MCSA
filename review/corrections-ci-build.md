# Corrections — Integration and CI corrector A (`gemini/ci-fix-build`)

19 Dec 2026. Base: `origin/gemini/ci-build` 615e95c with `origin/gemini/ci-tests` 61bf4af merged in (fast-forward; ci-tests already contained ci-build). Findings: `review/findings-ci.md`.

## Limitations first

- **GitHub Actions was not run.** Pushes to `gemini/**` do not trigger `ci.yml`. Every result below is local: this container, Node 22.23.5, `npx -y npm@11 ci`, PostgreSQL 16 with CI's synthetic `env:` block, production build present. The first push to `build/**` or `main` is the evidence that C1 is fixed.
- **The Dockerfile change is untested.** Docker Hub refused the base-image pull here (429 Too Many Requests).
- A gate catches what it mechanically checks. A green attack test means "this seed now goes red", not "the gate is complete". Each fix's remaining blind spot is named in its ledger entry (L715–L725).
- No test or audit was weakened, skipped or marked `.fails`. The tester's files are unchanged.

## Result

| Check | Before (615e95c) | After (30f7239) |
|---|---|---|
| `tests/unit/ci-gates-attack.test.ts` | 43 fail / 19 pass | **62 / 62 pass** |
| `tests/tier1/ci-gates-db-attack.test.ts` (with database) | 2 fail / 3 pass | **5 / 5 pass** |
| `node scripts/audit/run-all.mjs` (CI=true, strict, database, build) | 27 / 27 PASS | **27 / 27 PASS** |
| `npx vitest run` (whole suite, database) | — | 1883 pass, 5 skipped, 1 todo; 2 tier-1 files failed only because `tools/seed-demo.mjs` had not run (CI runs it first). After seeding, both pass (4 tests). |
| `npm run build` | — | OK |

## Findings, most severe first

| # | Sev | Status | Commit | GUARD |
|---|---|---|---|---|
| F1 cross-store read through a view | S1 | **fixed**: db-grants flags every view in one store schema that depends (pg_rewrite → pg_depend) on another store's relation, naming who can read it. store-isolation fails if a store login can read such a view. The one existing case (`monitor.audit_events` over `audit.log`) is on the exact EXPECTED list with its reason. | 1054495 (L721) | `tests/tier1/ci-gates-db-attack.test.ts` |
| F3 secret-scan blind folders, PKCS#8, tracked `.env.*` | S1 | **fixed**: every tracked text file is scanned; any tracked `.env*` except `.env.example` fails; all private-key headers are caught | 4e268dc (L715) | `tests/unit/ci-gates-attack.test.ts` "secret-scan" |
| F6 no-raw-html variants | S1 | **fixed**: `+=`/`\|\|=`/`??=`/`&&=`, `outerHTML`, bracket form, `createContextualFragment`, `setHTMLUnsafe`, `srcdoc`; `.mjs/.cjs/.jsx/.tsx/.html` scanned | 4e268dc (L716) | same file, "no-raw-html" |
| F7 no-typed-numbers shapes | S1 | **fixed**: contiguous 10-digit, `+27`, short code under a phone-ish key, YAML/TOML; only the four converter outputs in `src/lib/mockup/` are skipped. All 12 numeric fields of `crisis-lines.json`, copied programmatically into a throwaway file, were flagged. | 4e268dc (L717) | same file, "no-typed-numbers" |
| F8 content in the logger's free-text msg | S1 | **fixed**: msg must be one snake_case literal (gate); the runtime logger writes `unnamed_event` for anything else | b7a22cd (L718) | same file, "log-scan"; `tests/unit/log-sanitise.test.ts` |
| F18 pre-launch self-citation / triage citation | S1 (launch) | **fixed**: a source must be a project document (CLAUDE.md, docs/, operator/), never config/, review/, handoff/ or the manifest | e2a7729 (L720) | same file, "prelaunch-gates" |
| F20 gates flipped to non-blocking, or deleted | S1 (launch) | **fixed**: a reviewed `LOCK` (id, source file, title) for all 18 gates sits in the audit; each locked gate must be present and blocking | e2a7729 (L720) | same |
| C1 CI install fails (npm 10 refuses the lockfile) | S2 | **fixed**: `npx -y npm@11.21.3 ci` in both ci.yml jobs and mutation.yml; the Dockerfile uses the same pinned version for `ci` and `prune`. Node stays 22 to match the production image (`node:22-bookworm-slim`). Node 24 was in scope, but it would put CI's runtime ahead of the image; that is a separate decision for CI and the image together. Not run in Actions; image build blocked by Docker Hub rate limit. | 985b372 (L722) | same file, "CI installs with an npm that accepts the lockfile" |
| F4 only the first match per pattern judged | S2 | **fixed** (`matchAll` with `g`) | 4e268dc (L715) | "secret-scan" |
| F5 JWT, `ghp_` token under an innocent name | S2 | **fixed** (JWT, GitHub, `sk-…`, AWS, Slack, Google shapes) | 4e268dc (L715) | "secret-scan" |
| F9 content in a whitelisted field | S2 | **fixed**: the gate fails on a field value naming content; the runtime replaces any whitelisted string that is not a short slug with `_redacted` | b7a22cd (L718) | "log-scan"; `tests/unit/log-sanitise.test.ts` |
| F10 `console.trace`, `process.stdout.write` | S2 | **fixed**: any console call or `console[...]`; stdout/stderr writes | b7a22cd (L718) | "log-scan" |
| F11 unbolded `DEFECT:` | S2 | **fixed** | ba80269 (L719) | "ratchet" |
| F13 `pull_request_target` | S2 | **fixed**: the trigger is refused | 8df186b (L723) | "ci-pins" |
| F14 job-level write outside ci.yml / flow style | S2 | **fixed**: checks run on the parsed object, in every workflow | 8df186b (L723) | "ci-pins" |
| F15 flow-style `uses:` | S2 | **fixed** (parsed) | 8df186b (L723) | "ci-pins" |
| F17 a job that deploys | S2 | **fixed**: deploy, publish and image-push commands and actions are refused (§12.2). Limitation: a deploy through a plain `curl` to a host API would pass. | 8df186b (L723) | "ci-pins" |
| F19 title not compared with the source | S2 | **fixed in part**: the title is locked to the reviewed LOCK, so retitling a gate fails. Whether a title says what its quote says was read by a person once, for the 18 gates; a new gate needs the same human read. | e2a7729 (L720) | "prelaunch-gates" |
| F22 dead-code reads no unused files under Knip 6 | S2 | **fixed**: `issues[].files` counted; an unknown non-empty Knip array fails. Proven with the real Knip on a seeded file. | de649bf (L724) | "dead-code" |
| F2 store-isolation probes one table per store | S3 | **fixed**: all 48 relations of the five stores are probed from every store login | 1054495 (L721) | `tests/tier1/ci-gates-db-attack.test.ts` |
| F12 `###` defect, empty "none possible", fenced GUARD | S3 | **fixed**. The corrected gate found 16 real gaps in `###` sub-entries of the existing ledger (LOOK-U6a, U7, K1, K4, K5, S1b): GUARD lines naming real files without backticks, and K1 naming its guard mid-line. Fixed by markup only (24 lines backticked, one GUARD line restated). No claim changed. | ba80269 (L719) | "ratchet" |
| F16 workflow that is not YAML | S3 | **fixed**: a strict YAML-subset parser inside ci-pins (no YAML library is a direct dependency; adding one is a §12.3 stop). It matched PyYAML on both committed workflows, compared by hand once. | 8df186b (L723) | "ci-pins" |
| F21 signoff on 2026-02-31, evidence outside the repo or the manifest | S3 | **fixed** | e2a7729 (L720) | "prelaunch-gates" |
| F23 the served card copy unchecked | S3 | **fixed**: both copies plus the built one; also inline `on…=` handlers and `javascript:` URLs | de649bf (L724) | "bundle-budget" |
| S4 post-quantum wording (SECURITY.md) | S4 | **fixed**: marked as a planned check (S-544) | 30f7239 (L725) | none possible (prose; recorded) |
| S4 `monitor` schema missing from the store scope (breach.md, SECURITY.md) | S4 | **fixed**, sourced to `0011_monitor.sql` | 30f7239 (L725) | same |
| S4 DEPLOY.md "migrations 0001–0013", "six store roles" (also the db-grants header) | S4 | **fixed** | 30f7239 (L725) | same |
| S3 DEPLOY.md §4: the launch gate is a sentence, not a step (`fly deploy` succeeds with all 18 gates open) | S3 | **left**: wiring `prelaunch:production` into `fly.toml`'s `release_command` would block demo deploys, which are allowed while gates are open. A real-data deploy path that runs the check is an operator design decision (deploy is a §12.2 stop). | — | — |
| S4 `report` keeps `contents: write` on same-repo `pull_request` runs | S4 | **left**: the tester found no path from PR content to a write (its publish step is push-only). Splitting `report` is a workflow redesign, not a gate fix. | — | — |
| S4 Playwright browsers version-pinned, not hash-pinned | S4 | **left**: the browsers come from `npx playwright install`, which has no hash option. | — | — |
| Actions minutes on a private repo (mutation.yml 12 jobs × up to 240 min weekly) | info | **left** for the operator. It is not a paid-service call. | — | — |
| Six-store STOP item | — | **not reproduced**: no six-store code on the branch, and none added. | — | — |

## Round 2 (supervisor, corrector B `gemini/ci-fix-tests` 4086fbc)

| # | Gate | Seed | Status | Commit | GUARD |
|---|---|---|---|---|---|
| N1 (S1) | extraction-accuracy | a second, undialled number on a dialled record is published | fixed | 74abf99 (L726) | `tests/unit/extraction-dial-per-number.test.ts` + corrector B's seed |
| N2 (S1) | extraction-accuracy | a number changed after it was dialled is published | fixed | 74abf99 (L726) | same |
| N3 | screen-parity | an empty screen list passes | fixed: 40 required (CLAUDE.md §3) | ac285ec (L727) | corrector B's seed |
| N4 | screen-parity | a screen named only in a comment counts as tested | fixed: comments stripped, quote-aware | ac285ec (L727) | corrector B's seed |
| N5 | i18n-coverage | a swapped crisis string passes | fixed: exact displayed words | 4528bf2 (L728) | corrector B's seed |
| N6 | i18n-coverage | REVIEWED with no reviewer | fixed: `reviewedBy` + a real `reviewedOn` | 4528bf2 (L728) | corrector B's seed |

## Round 3 (supervisor, corrector B `gemini/ci-fix-tests` 44ddba8, `tests/unit/ci-gates-attack-nine.test.ts`)

Two seeds already went red before any change: the explicit `npx -y npm@10 ci` (ci-pins) and the undialled second number (fixed in N1). Every other attack in the file is below; all now go red and every CONTROL stays green (60 / 60).

| Gate | Seed | Status | Commit | GUARD |
|---|---|---|---|---|
| ai-boundary (LOCKED) | dynamic `import()` of an AI client on the crisis path | fixed | e8632de (L729) | `tests/unit/ci-gates-attack-nine.test.ts` |
| ai-boundary (LOCKED) | AI client imported in a `.mjs` under `src/` | fixed | e8632de (L729) | same |
| ai-boundary (LOCKED) | raw `fetch` to a model API, no SDK | fixed: model-host list | e8632de (L729) | same |
| monitor-boundary | decrypting helper imported by the monitor's files | fixed: transitive import walk | e8632de (L729) | same |
| monitor-boundary | SQL in a double-quoted string reading content | fixed | e8632de (L729) | same |
| crisis-override (crisis card) | a dotted number in the words reaches the card | fixed in `tools/gen-crisis-card.mjs`; the audit probes it | e8632de (L729) | same + `scripts/audit/crisis-override.mjs` |
| security-boundary | `getPool` with a template literal | fixed: any quote style; non-literal fails (also monitor- and ai-boundary) | 41e7f0a (L730) | `tests/unit/ci-gates-attack-nine.test.ts` |
| prefs-local | snake_case `reduced_motion` column in a migration | fixed | 41e7f0a (L730) | same |
| prefs-local | `+page.server.ts` form action reading `reducedMotion` | fixed: all server files under `src/routes` | 41e7f0a (L730) | same |
| handover-drift | broken command on the second line of a block | fixed: every line, continuations, `&&`/`\|\|`/`;` | 41e7f0a (L730) | same |
| stpa-trace | GUARD naming the STPA document itself | fixed | 41e7f0a (L730) | same |
| type-ratchet | `Record<string, any>` | fixed; **baseline recount** below | 41e7f0a (L730) | same |
| type-ratchet | handler whose only `.parse(` is `JSON.parse` | fixed | 41e7f0a (L730) | same |
| plan-tracker | 337 copies of one id | fixed: distinct ids; duplicates fail | 41e7f0a (L730) | same |
| plan-tracker | evidence `"."` (a directory) | fixed: a file inside the repo | 41e7f0a (L730) | same |

**type-ratchet baseline recount (not a loosening):** the wider counter found 8 explicit anys already in the tree that the old regex missed (`src/lib/ai-governance.js` ×1, `src/lib/server/reports.ts` ×2, `src/routes/expert/+page.server.ts` ×5). `config/type-baseline.json` `explicitAny` was raised by hand from 18 to 26. No other count changed; `unvalidatedHandlers` stays 10. Removing those 8 is open builder work.

### Checks after round 3 (local, 41e7f0a + ledger fix)

- All four attack files: 159 / 159 pass. `CI=true node scripts/audit/run-all.mjs`: 27 / 27 PASS. `npm run build`: OK.
- Whole `npx vitest run` on a freshly built database: 155 / 155 files, 1982 pass, 2 skipped, 1 todo.
- On the database reused across all my runs, 3 tier-1 files failed (`alert-outbox`, `firesides`, `reports`). Nothing under `src/` or `db/` changed since round 2. After dropping, migrating, provisioning and seeding a fresh database, all three pass. The cause is state left over between runs, not this branch. One cause is named below (note 5).

## For corrector B (tests)

No test was wrong enough to stop a fix. Notes:

1. **`sandbox()` copies one audit file only.** An audit that imports a helper (I first put the YAML parser in `scripts/audit/lib/`) fails the CONTROL in the sandbox, not the attack. I inlined the parser so the audit stands alone. If audits should be allowed to share helpers, `sandbox()` needs a `copy` of `scripts/audit/lib/`. That is a test-side change, yours to decide.
2. **F2 is listed as "test gap" in findings-ci.md** but store-isolation itself now catches it, so the test passes. The label is stale.
3. **The npm-11 check accepts `node-version: 2[4-9]` alone.** A workflow on Node 24 that still ran `npm@10 ci` explicitly would pass. Not a problem today.
4. **Untested by any attack** (as the findings say): `i18n-coverage`, `screen-parity`, `extraction-accuracy`. Also not attacked: the new runtime half of the log rule beyond `tests/unit/log-sanitise.test.ts`, and the deploy list beyond the one `vercel` seed.
5. **`tests/tier1/firesides.test.ts:87` is flaky by design.** It asserts no audit row's meta matches `(fs-|lgbt|deaf|blind|wheelchair)`, but ticket UUIDs in meta are hex and can contain `deaf` (seen here: a `ticket.timeout_fallback` row whose ticketId contained `…deaf-…`). The audit log is append-only, so once such a row exists the test fails on every later run against that database. Suggest anchoring the pattern to word boundaries or to the Fireside ids. I did not change the test.
6. **`alert-outbox` and `reports` also fail on a long-reused database** and pass on a fresh one. I did not trace which leftover rows cause it; CI builds a fresh database each run, so CI is not affected. Worth a look if these tests should be safe to rerun against one database.
7. **The type-ratchet baseline was recounted (18 → 26)** to match what the wider counter finds in today's tree. If you would rather the 8 existing anys be removed than baselined, that is builder work, not a gate change.
