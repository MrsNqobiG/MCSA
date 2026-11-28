# Handoff: Screens and look workstream → fresh session (28 Nov 2026)

Manual: `Projects/mcsa-workflow-v2.md`. Notes: `side-session-notes/local_32d63f8b-…/screens-look-status.md`. Ledger entries hold the RED/GREEN detail.

## Branches (all pushed; nothing merged; none GATED clean)
| Branch | Worktree | Tip | What |
|---|---|---|---|
| `wip/goals-privacy` (from showcase `d6dd66f`) | `.claude/worktrees/post-demo-b-16af3e` | `ce28f84` | **L436** /goals privacy defect |
| `wip/l630-wipe-private` | `.claude/worktrees/screens` | `5734f27` | L630/L635/L638/L639/L646 + **L647** |
| `claude/website-look` | `.claude/worktrees/distracted-volhard-c3e522` | `6cda60f` | L709 + **L710**, **L711**, operator answers `b687b15` |
Test DB `mcsa_sc_test` (`export DB=mcsa_sc_test; . scripts/dev/env.sh; reset_db`). Lock helper: `git show build/screens:scripts/dev/heavy-lock.sh`. Not on the showcase branch. Yield the lock to Crisis and security.

## State per unit
- **L436 (/goals: decrypted share words and his handle in the SW-kept page).** The leak is fixed: the load returns `{}` and shares come from no-store `GET /api/goals/shares`. Gate 1 BLOCK (46). Gate 2 BLOCK on `c74f6c6` (54 findings, 5 blockers, **none against the leak fix**). Round 3 (`ce28f84`) reverted my own dedupe change (blockers 1–4) and fixed the small findings. Unit + Tier-1 43/43. **Round-3 Chromium e2e NOT run** (queued behind Crisis's lock; the session ended). Open: **blocker 5**, a DB fault in the `hooks.server.ts` session lookup that reads as "signed out". The fix adds a `sessionError` flag in hooks, which /help also passes through, so ask the supervisor or Crisis first. **Scope question sent to the supervisor:** close L436 as the leak fix only and carry the L433 backlog to the L433 re-gate (no report control on the tweak, the 300-char step limit, the s23 export naming past grootmen, a `goal_shares.member_id` index)? My recommendation: yes.
- **L647 (deletion cleared the offline crisis card).** Fixed: one rule, `src/lib/device-wipe.js` `cachesToWipe` keeps `mcsa-help-v1`, `mcsa-shell-*` and the worker. RED shown. Chromium 13/13, including L646's two never-run specs (a racy `waitForURL` fixed). Unit 595/595, audits 25/25. **The branch full gate (run `wf_6c924a50-0e9`) was interrupted by the session end.** Resume it: `Workflow({ scriptPath: "C:\Users\nqobi\.claude\projects\C--Users-nqobi-Projects-MCSA-v2\bdb0217a-cc6e-497b-a7d3-d816a0eddb15\workflows\scripts\quality-gate-wf_6c924a50-0e9.js", resumeFromRunId: "wf_6c924a50-0e9", args: <same args> })`, or re-run it fresh on the branch diff `build/screens...5734f27`.
- **L436 + L630 + L647 must land TOGETHER.** L647 keeps the shell cache at sign-out, which is safe only with L436's empty /goals load. L630's wipe makes "a share with no goal on this phone" normal, and L436's orphan Stop list covers it.
- **L710 (CI recovery-feed:107).** A refused room About (`{denied:true}`, L626) threw on every render, so the room's box and Send did nothing. Fix: `if (ab && !ab.denied)`. Unit RED→GREEN. Chromium recovery-feed + text-spacing 6/6. Listed: the About stays `denied` after he joins until reload; the JOIN pill is not visible in the 375 px shot. build/screens and build/evidence still carry the bug.
- **L711 (CI theme-switch, WebKit only).** Not reproducible locally (passes on webkit and mobile-safari). The test now waits for the kept choice before tapping Light. **Cause unproven**: CI confirms.
- **text-spacing (CI):** already passes on `claude/website-look` (L708); evidence lacks it.
- **L709 (feelings consent in S2):** gate 1 BLOCK; fixes in `275c0fe`. **Re-gate still due.** Operator: "Privacy centre", so the re-grant stays in S2.

## Supervisor answers (28 Nov, after the handoff)
- **L436 scope:** operator, word for word: "Leak fix only (Recommended)". L436 fixes its OWN blockers and must pass a re-gate on its own change. Findings already present at `d6dd66f` move to the L433 re-gate, which stays BLOCKED and listed (no report control on the tweak, the 300-char step limit, the s23 export naming past grootmen, the `goal_shares.member_id` index, action error handling if pre-existing). Record this in the L436 ledger entry.
- **Blocker 5 (`hooks.server.ts`, DB down shows "sign in" to a signed-in man):** go ahead, because it is on the crisis path (every route, /help included, passes through hooks). Conditions: (a) a test, shown FAILING FIRST, proves /help still renders its numbers when the session lookup throws or the DB is down; (b) the change gets the FULL 9-lens gate (crisis/security scope); (c) its handoff line asks the **Crisis and security cloud session to review it**. Shape: set `event.locals.sessionError = true` in the hook's catch (declare it in `app.d.ts`) and keep `session = null`. `GET /api/goals/shares` answers 503 'unavailable' when the flag is set; 401 stays for no session.
- **Landing note:** L630 and L436 land TOGETHER; **L647 only after L436** (L647 keeps the shell cache at sign-out, which is safe only once the /goals load holds nothing about him).
- **Dec 1 goal (operator, word for word):** "i wanted a fully working app by then".

## Queue, in order
1. L436: blocker 5 test-first (the /help-renders-with-DB-down test RED, then the hooks flag), then Chromium e2e on the new tip (`grootman`, `goals-shares`, `goals`), then gate 3 (full; it covers the hooks change), then ask Crisis and security to review the hooks change.
2. L630 branch gate (resume above) → fix → re-gate.
3. Merge requests to Integration: L436 + L630/L647 together; L710 + L711.
4. L709 re-gate.
5. Then: L646/L639 (done above), A5 re-gate (`wip/a5-composer-checkin 5619d55`; first fix the `###` ledger headings), lock guard L644 re-gate, #160 saveOrQueue 4xx, session B's L433–L434 gate items, pro home, E5, D1/D3, A17 Saved.

## Operator decisions in force (word for word)
- "sign out keeps crisis card": sign-out AND deletion wipe everything user-linked EXCEPT the offline crisis card and the app shell (28 Nov).
- Feelings re-grant: "Privacy centre".
- "just build everything and mark anything that needs a pro to ok it" (mark UNREVIEWED / CLINICIAN-UNSIGNED / NEEDS-SOURCE; §12 stops still go to the supervisor).
- "And we focus on finishing the crisis pop, and then the screens, and then everything else." Crisis first: Crisis gets the lock and usage first.
- Until Dec 1: the full gate runs on crisis/consent/security only; other units get their tests, the automatic checks and one reviewer. A BLOCK is never recorded as clean.
- Screenshots after every screen-changing unit: `Projects/mcsa-shots/<id>-<screen>-after.png`, 375 px, light, demo data, taken inside a run already under the lock. Done: `L436-goals-after.png`, `L710-room-after.png`.

## Pre-existing, routed elsewhere
`decrypt-guard.test` (L432 admin import) and `alert-outbox` (needs a fresh DB) go to Crisis and security. docs/gate0/05 still says "deletion clears all caches"; the supervisor is having it corrected.

## Traps
- `scripts/dev/*.log` is git-ignored on the screens branches.
- The e2e reporter hides stdout: read `test-results/e2e-report.json`.
- A temp spec in `tests/e2e/` must be deleted after use.
- Heredocs strip backslashes: write scripts to files.
- Gates cost ~2.5M subagent tokens each.
