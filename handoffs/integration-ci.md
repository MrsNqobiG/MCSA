# Integration and CI: handoff (28 Nov 2026, evening)

Worktree `C:\Users\nqobi\Projects\MCSA-v2\.claude\worktrees\evidence`, branch `build/evidence`. You are the only workstream that pushes. Report to the supervisor: session local_3db51534 (copy the `from` of its messages). Running status: `side-session-notes/local_32d63f8b…/evidence-integration-status.md` (update it).

## Branch state
- origin tip **bc82a6f** (last CI: run 45901650144, failing; see the old handoff `mcsa-handoffs/evidence.md`).
- **17 local commits, NONE pushed**, tip **82e8fc5**: L901 7d9ace5 · L902 34476f9 · L903 a8c1098 · L904 6a17679 · L901a 9032388 · L902a b6ffb00 · L903a 2fbd4d3, 19c3c73 · L904a d919940 · L904b 5a0c003 · L902b 1f875b7 · L903b 5878602 · L905 (+ L901b ledger note) 4068fcf · L906 b7e41e6 · L906a a744bb7 · L907 ea0974c · L902c 82e8fc5. Ledger entries carry the detail (grep `## L90`).

## Gate status (full 9-lens gate on every unit; nothing pushes until all are clean)
| Unit | State | Next |
|---|---|---|
| L901 + L901a slim CLAUDE.md | meaning check PASS; operator "Yes, add it back" (L901b) | full gate (review mode + light) |
| L902 mutation-changed | light BLOCK → L902b; re-gate light + review BLOCK → **L902c fixed (24/24)** | re-gate L902c (review + light) |
| L903 Semgrep rules (+ L906, L906a) | light BLOCK → L903b; re-gate light **BLOCK, NOT yet fixed**; review-mode run **w2764m8w6** was still running | read both results, fix as L903c, re-gate |
| L904 screen pictures | light BLOCK → L904b fixed | re-gate (review + light) |
| L905 flags, L907 sign-off register | not gated | full gate |

**How to gate:** `Workflow({ name: "quality-gate", args: { unit, diff, files, scope: "unit", review: true } })` for the six lenses the light gate skips plus the critic, and again with no `review` for the 3-lens light re-check. Both together give full coverage. Read a result with `node -e` on the task output JSON (`.result.findings`).
**L903 open findings (light re-check)**, to fix in L903c:
- Consent rules miss an INSERT built with `${...}` interpolation; use metavariable-regex in all 4 places, with fixtures.
- carries-help misses `Response.json(...)`, `redirect(...)` and `helpUrl: undefined`; pin the value to `'/help'`.
- Untested patterns, so deleting one still gives 7/7: default import, `$O.overLimit`, `$O.guardedAttempt`, `fail()`, `document.writeln`, the review_items `{text}` form.
- semgrep-probe's "refusing to overwrite" path deletes the existing file; track created files instead.
- Read the full output for the rest: `C:\Users\nqobi\AppData\Local\Temp\claude\e351de6670e1f3ee\93a8296d-dbec-4f23-ac93-18f5350e40a7\tasks\wgqus0qob.output`. The review run **finished: BLOCK**, output in `…\tasks\w2764m8w6.output`. Its first findings:
- The scan honours inline `nosemgrep`: add `--disable-nosem` to the scan and the probe, pinned in ci-pins.
- The scan has no `--strict`, so a parse failure skips a file silently. Run `--strict` locally first.
- `/src/service-worker*` has no probe: add `src/service-worker__semgrep_probe_limiter.ts` and a .gitignore line.
- The probe's overwrite guard deletes the existing file.
Read the rest from that file.
**Local tools:** semgrep is at `C:/Users/nqobi/tools/security/semgrep-venv/Scripts/semgrep.exe` (`PYTHONUTF8=1`). The probe is `node tools/semgrep-probe.mjs <semgrep>`. Write YAML and regex with the Write tool: Bash heredocs drop backslashes.

## Merge and push order (operator: "finishing the crisis pop, and then the screens, and then everything else")
1. Crisis and security GATED tips: merge, push, triage CI first, even mid-gate. 2. Screens and look GATED tips. 3. Your L901–L907. Push once per batch. Read `ci-results`. Send each failure by spec:line with an owner to the supervisor. Don't spend usage ahead of a waiting crisis unit.

## Held (do NOT merge)
post-demo-security past dcec050 (L374 683fca4, L375 89d4d95, L376 cf776fe, 0ec9418); L709; L321 (wip/l321-gate-fixes). Merge only when the workstream reports GATED.

## Carried flags (EVIDENCE.md top section + HONESTY_REPORT §0, L905)
- **/goals cache privacy defect**: comes off when the Screens and look fix merges here GATED.
- **Firefox offline legs UNPROVEN since L130**: comes off when Crisis and security's L327 (proof through the worker + fault proxy) merges here GATED. Chromium and Mobile Chrome are unaffected.

## Operator decisions in force (word for word, as relayed)
- Slim CLAUDE.md: "Yes, add it back" (the 11 Nov LIGHT-default sentence; already in L901).
- Gate questions: "Yes, add it (Recommended)" (check-in joins fail-open); "Yes, as a partial guard (Recommended)" (Semgrep for UCA-3); "Keep strict (Recommended)" (mutation-changed).
- "And we focus on finishing the crisis pop, and then the screens, and then everything else." / "Keep going, crisis first".
- "just build everything and mark anything that needs a pro to ok it" (register: docs/submission/PRO_SIGNOFF_REGISTER.md, audit `pro-marks`).
- "Yes, refresh them" (this handoff).

## Open, routed through the supervisor
Mutation modules are missing for alert-outbox, flood, crisis-consent, queued-by, rights, consent-wording, audit and decrypt-guard (Crisis and security). Nothing runs `mutation-changed` automatically yet. Should "Keep strict" and workflow v2 be copied into OPERATOR_DECISIONS? `mutation.yml` cannot run until it is on main.
