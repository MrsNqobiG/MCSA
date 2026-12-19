# Corrections — Integration and CI corrector B (`gemini/ci-fix-tests`)

19 Dec 2026. Reviewed the CI tester's work on `origin/gemini/ci-tests` at **61bf4af** (`review/findings-ci.md`,
`tests/unit/ci-gates-attack.test.ts`, `tests/tier1/ci-gates-db-attack.test.ts`) as an adversary. No gate and no app
code was changed: only tests and this file.

## Limitations first

- An audit catches only what it mechanically checks (CLAUDE.md §6). This includes my tests. "Red on a seed, green on clean
  input" proves the seeds I thought of, not that a gate is complete.
- `review/corrections-ci-build.md` does not exist: `gemini/ci-fix-build` had not been pushed when I ran (only
  `gemini/ci-build`, `gemini/ci-tests`, `gemini/crisis-build` and `gemini/screens-build` were on the remote). Nothing
  corrector A says about wrong tests has been taken into account.
- Local only: Node 22, `npx -y npm@11 ci`, local PostgreSQL 16 with CI's synthetic `env:` block. GitHub Actions was not
  run (pushes to `gemini/**` do not trigger `ci.yml`).
- 13 gates that the tester says were "seeded and correctly RED" by hand (token-diff, two-queues, staff-authz,
  ai-boundary, security-boundary, monitor-boundary, prefs-local, handover-drift, stpa-trace, type-ratchet,
  plan-tracker, e2e-skips, crisis-override) still have **no committed seeded test** from this round. Some have older
  tests nearby (token-diff in `tests/unit/look-kit.test.ts`, two-queues in `tests/tier1/reports.test.ts`, staff-authz in
  `tests/tier1/staff-authz.test.ts`, the e2e-skips wiring in `tests/unit/audit-summary.test.ts`, no-flash in
  `tests/unit/no-flash.test.ts`). The rest have none: ai-boundary, security-boundary, monitor-boundary, prefs-local,
  handover-drift, stpa-trace, type-ratchet, plan-tracker, crisis-override. The tester's hand results for these are
  **unverified claims** until someone commits them. Listed, not done.
- `bundle-budget`, `type-ratchet`, `dead-code`, `e2e-skips` and the full `run-all` were not re-run end to end here.
  There was no production build in this container. I ran type-ratchet once to show the new files add no type errors.

## Verdict on the tester's tests

**Every failing attack is the gate, not the harness.** I checked this four ways:

1. **Self-contained audits.** All nine sandboxed audits read files only relative to their own path and import nothing
   from the repo (checked by grep of each file's imports and reads). A sandbox copy of the audit therefore runs the
   same code as the real one.
2. **Real-tree reruns of the rows the tester ran only in a sandbox.** I seeded each in the real tree, ran the real audit
   and reverted. All gave exit 0: F4 (real password after a `change-me` one), F5 (JWT), F9 (`reason: post.body`), F12
   (GUARD inside a code fence) and F16 (invalid YAML). The `secret-scan` control in the real tree went red (exit 1), so
   the seed did reach the gate.
3. **F22 against the real Knip.** One unused file in the real tree: `knip --reporter json` lists it in
   `issues[].files`, and the real `dead-code` audit prints `files 0`, PASS. Confirmed.
4. **DB attacks (F1, F2).** Run with a database: both fail, and the failure message is the gate's own PASS line. In F1
   the clinical login's query through the view resolves before the gate is asked, so the breach is real.
   `docs/audit/U4-db-grants.md` was restored afterwards (clean `git status`).

## Gaps in the tests, and what I changed

| # | Gap (kind) | Where | Fix | Proof |
|---|---|---|---|---|
| T1 | **A crash passed as a red.** `red()` checked only `exit 1`, and an uncaught exception in an audit also exits 1. Every CONTROL that should go red could have gone "red" on a crash, which proves nothing. This is "the seed never reached the gate". | `tests/unit/ci-gates-attack.test.ts` | `red(r, ...needles)` now needs the gate's own `FAIL` line, no Node stack trace or `TypeError`/`node:internal`, and the seeded file or id in the output. `green()` also rejects a stack trace. Every CONTROL now names its seed (`src/a.ts`, `src/lib/a.ts:1`, `L1`, `x.yml`, `new dead code`, `launch BLOCKED`, `quote not found`, `crisis card contains <script>`). | New `harness self-test` block: a crash at exit 1, an exit 1 with no FAIL line, and a FAIL naming another file are all rejected; a real FAIL naming the seed is accepted (4 tests, all green). All 19 original controls still pass under the stricter check. |
| T2 | **A skip that reports green.** The DB attack file is `describe.skipIf(!PG_URL_OWNER)`. Under CI with the variable missing, vitest reports the file as passed and the store attacks never run. | `tests/tier1/ci-gates-db-attack.test.ts` | A guard test: under `CI` a missing database is a failure. On a laptop (no `CI`) it still skips. | `CI=true`, no DB: 1 failed ("the store attacks below did not run"). No `CI`, no DB: 1 passed, 5 skipped. With DB and `CI=true`: guard passes, F1 and F2 still fail. |
| T3 | **The test runs a copy instead of the real tool.** The dead-code block runs a Knip *stub*. If Knip is upgraded and its JSON shape changes, every dead-code test keeps its old verdict. | `tests/unit/ci-gates-attack.test.ts` | Pin: the installed Knip must be 6.56.2, the version the stub's shape was captured from. An upgrade turns this red until someone re-captures the shape. F22 itself was re-confirmed on the real Knip (above). | Green on 6.56.2. |
| T4 | **The lockfile check passed on a comment.** The C1 check matched `npm@11` anywhere in a workflow, so `# TODO npm@11` made it pass. It also let one job on Node 24 cover another job still on Node 22. | `tests/unit/ci-gates-attack.test.ts` | Now a function, `installsWithNpm11`, run on the workflow with comments removed. Either every `npm ci` line goes through `npm@1x`, or every `node-version` is ≥ 24. | Four seed controls (plain Node 22 is caught; a comment does not count; mixed jobs are caught; real fixes pass): all green. On the real workflows it still fails (C1 stays open, correctly). |
| T5 | **Gates with no seeded test.** Not seeded: i18n-coverage, screen-parity, extraction-accuracy. | new `tests/unit/ci-gates-attack-uncovered.test.ts` | 21 tests: 15 controls and fixture checks, 6 attacks. | Controls: all green. Attacks: 6 fail. Findings below. |

What I did **not** change: no tester attack was weakened, skipped or marked `.fails`. The 43 static and 2 database
attack failures stand as findings for corrector A.

## New findings (from T5): gates that PASS on broken input

Severity and kind use the tester's scale (`review/findings-ci.md`).

| # | Gate | Seed (broken input) | Gate result | Sev | Kind |
|---|---|---|---|---|---|
| N1 | `extraction-accuracy` | A record with two numbers. Only the first was dialled and verified. **Both** are published, the second with a hand-written `dialledBy`. The dial check asks "is there *some* verified dialled number row for this record", not "for this number". | PASS | **S1** (a directory number no human dialled is published) | code |
| N2 | `extraction-accuracy` | A published number whose digits differ from the number that was dialled (same record) | PASS | **S1** (same root cause as N1: the published value is never compared with the dialled `extractedValue`) | code |
| N3 | `screen-parity` | `screens: []` in the screen index → "0 reconciled screens … PASS". An empty list is never a pass (the house rule in `summary.mjs`). CLAUDE.md §3 reconciles 40. | PASS | S3 (`tools/extract-mockup.mjs` hard-fails on drift upstream) | code |
| N4 | `screen-parity` | A screen named only in a comment (`// TODO: visit screen=<id> once it renders`) counts as "an e2e test visits it". The `tested` regex runs over the whole e2e text, comments included. | PASS | S2 (CLAUDE.md §6: every screen has a test) | code |
| N5 | `i18n-coverage` | An unreviewed crisis string whose `display` is a **different sentence** with the marker added. Only `endsWith(marker)` is checked, never `display === value + marker`. | PASS | S3: mitigated in CI, because `npm run build` regenerates the data from config before `run-all`; the gate itself does not check it | code |
| N6 | `i18n-coverage` | A crisis string marked `REVIEWED` with `reviewedBy`/`reviewedOn` null, shown with no marker. `tools/gen-i18n.mjs:35` refuses this at the config level, but the gate that reads "the generated data the app displays" does not. | PASS | S3: mitigated in CI by the generator, as with N5 | code |

## Tester findings I would grade differently

- **F19** (prelaunch: title vs quote). The test is fair as a statement of the risk, but no mechanical check can compare
  a title with a quote's meaning. It can only go green against a locked, human-reviewed id → source map (the tester's own
  note says so). Corrector A should answer with such a map or with `GUARD: none possible — <reason>` for operator
  review (RT1), not with keyword matching that would pass the test without closing the risk.
- **F23** and the existing `tests/unit/prelaunch-gates-audit.test.ts` (S4, unchanged). In the older test, lines 55–68
  assert on the output text but not on the exit status. The messages are printed only on the exit-1 path, so this is
  not a false green today. It would become one if the audit ever printed warnings on a pass.

## Gemini audits that duplicate existing ones

None found. The only Gemini-derived audit on `gemini/ci-build` is `scripts/audit/prelaunch-gates.mjs` (from batch 28's
`tools/release-readiness.mjs`). Nothing else in `scripts/`, `tools/`, `tests/` or `config/` checks launch sign-offs.
The six-store parts of batch 28 were not carried over (`review/ci-triage.md`; the tester's six-store check agrees).

## Run it

```bash
npx vitest run tests/unit/ci-gates-attack.test.ts tests/unit/ci-gates-attack-uncovered.test.ts
```

```bash
npx vitest run tests/tier1/ci-gates-db-attack.test.ts
```

Expected on 61bf4af + this branch: unit 43 + 6 = **49 failed** (findings), **43 passed** (controls, self-tests, pins).
Tier 1 with a database: **2 failed** (F1, F2), **4 passed**.
