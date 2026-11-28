# Integration and CI: handoff (28 Nov 2026)

Written by the Evidence session under workflow v2 (`C:\Users\nqobi\Projects\mcsa-workflow-v2.md`). Records: `BUILD_LEDGER.md` on `build/evidence`; shared notes at `side-session-notes/local_1a997169…/evidence-integration-status.md`.

## Branch and tips
- Branch `build/evidence`, worktree `.claude/worktrees/evidence`, tip **bc82a6f** (pushed).
- 15 merges from base ca5bf63 (see merge log below).
- 2 integration-only commits on top: 170060e (reseed between vitest and e2e) and bc82a6f (reseed fix: add `monitor` schema to drop list).

## Latest CI run (bc82a6f)
Run: https://github.com/MrsNqobiG/MCSA/actions/runs/45901650144 — conclusion: **failure**.
- **reseed: success** (the monitor fix worked; e2e now runs on a clean DB after vitest)
- tier1: success, audits: success, build: success
- **depaudit: failure** — `qs` via `typed-rest-client` via `@stryker-mutator/core`. **Dev-only** (devDependencies). Not in the production bundle. No runtime risk.
- gameday: failure, scorecard: failure (cascading from e2e failures)

### E2e failures by spec:line (from grep of CI logs)

| Spec | Line | Chromium | Firefox | Webkit | M-Chrome | M-Safari | Owner |
|---|---|---|---|---|---|---|---|
| recovery-feed.spec.ts | :107 | ✘ | — | ✘ | ✘ | ✘ | screens/look (L77–L78) |
| sw-proxy-errors.spec.ts | :45–:116 | — | ✘ ×21 | — | — | — | crisis/WS6 (L164/L359) |
| text-spacing.spec.ts | :19 | ✘ | ✘ | ✘ | ✘ | ✘ | screens/look (L360) |
| theme-switch.spec.ts | :11 | — | — | ✘ | — | ✘ | screens/look (L423) |
| lockdown.spec.ts | :56 | — | — | ✘ | — | — | crisis/WS6 (L373) |

Totals: Chromium 2, Firefox 22, Webkit 4, Mobile-chrome 2, Mobile-safari 3 = **33**.

### Comparison vs previous run (0fe3063, before reseed)
Chromium 30→2, Firefox 3→22, Webkit 2→4, Mobile-chrome 11→2, Mobile-safari 11→3.
The reseed eliminated expert-claim crowding failures in Chromium and mobile. Firefox worsened from sw-proxy-errors (Firefox service-worker behaviour, not crowding). Webkit gained lockdown.spec:56 (5min timeout).

## Merge log (15, from ca5bf63)
1–4: security d7d820b, showcase d6dd66f, screens b47c48b, latency 40c44d3
5–7: website-look dbbdd2d, v2-next d17a447, v2-next 9fcf074 (O4 verified)
8–9: integration fix 66b532b (latency destructuring + type-ratchet), EVIDENCE.md 466aa0c
10–12: post-demo-security 054da77 (L371), v2-next db3e4bb (L319), CI timeout b4bd3c7
13: post-demo-security dcec050 (L372–L373)
14: website-look 04714c2 (L707–L708)
15: v2-next 2a20507 (L320: expert claim paging)

## Held (do NOT merge)
- **post-demo-security past dcec050**: L374 (683fca4), L375 (89d4d95), L376 (cf776fe), plus 0ec9418 — all ungated, waiting quality gates.
- **L709**: ungated (supervisor hold, 26 Nov).
- **L321** (wip/l321-gate-fixes): L320's quality gate found relaxed assertions; fixes unverified.

## Open items, in priority order
1. **sw-proxy-errors in Firefox** (21 failures): service worker offline/proxy handling fails only in Firefox. Crisis-path-critical — the help card must work offline in every browser. → Crisis/WS6 workstream.
2. **recovery-feed.spec.ts:107** (4 browsers, 2min timeout): rooms message box / Better Man Journey wall. → Screens/look workstream.
3. **text-spacing.spec.ts:19** (all 5 engines): CSS text-spacing clips at 320px. → Screens/look workstream.
4. **theme-switch.spec.ts:11** (webkit + mobile-safari): theme persistence across reload. → Screens/look workstream.
5. **lockdown.spec.ts:56** (webkit only, 5min timeout): lockdown evidence verification. → Crisis/WS6 workstream.
6. **Held merges**: gate L374–L376, L709, L321 when their workstreams report clean gates.
7. **SUMMARY.txt counts vs grep**: the CI summary reports higher numbers (e.g. 30 for Chromium, 11 for mobile) than the ✘ lines in the logs. The grep-based per-spec list above is authoritative for which specs fail; the SUMMARY aggregation method may differ.

## Key files
- `.github/workflows/ci.yml` — CI workflow; reseed step at ~line 131
- `evidence-integration-status.md` (shared notes) — running merge/hold state
- `BUILD_LEDGER.md` on `build/evidence` — append-only build record
- `EVIDENCE.md` — evidence summary (corrected at 466aa0c)

## Suggested skills
- `engineering-principles` before planning a fix for the Firefox service-worker issue
- `mattpocock-skills:diagnosing-bugs` for the sw-proxy-errors Firefox-only failures
- `code-review` on any branch before merging onto evidence
