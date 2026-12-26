# Crisis and security workstream: handoff (28 Nov 2026, ~20:15 SAST)

Worktree `.claude/worktrees/v2-next`, branch **`wip/ff-sw-proxy`** (off build/v2-next ec6afb7), tip **0416af1**. Commit as MrsNqobiG <131915232+MrsNqobiG@users.noreply.github.com>, no co-author line. Nothing pushed (Integration pushes). DB `mcsa_sa1_test`. `.claude/launch.json` and `docs/audit/U4-db-grants.md` stay uncommitted (not ours). Manual: `Projects/mcsa-workflow-v2.md`. Wider notes: shared notes folder `crisis-sec-FF1-firefox-worker-routing.md`.

## RUNNING NOW (holds the heavy lock)
`scripts/dev/e2e-mutants.mjs` for plans l323 -> l326 -> l324 (`scripts/dev/mutants/*.json`), started 20:06 at HEAD 0416af1, ~2 h. It works in a throwaway worktree (`%TEMP%\mcsa-mut-*`), releases the lock and removes the worktree itself.
- Results: `scripts/dev/mutants-<plan>.log` (CHECK OK/BAD lines, final "ALL CHECKS HELD" or "FAILED"); per-run JSON reports in `scripts/dev/mutants/out/<plan>/`.
- While it runs: **do not commit, do not edit src/ tests/ config/** (it fails the run if HEAD or those dirs change).
- To stop it early: kill the node process, then `rm` the lock file only if its text contains "e2e-mutants", and `git worktree remove --force` the `mcsa-mut-*` worktree.

## Units (none GATED clean yet)
| Unit | Commits | State |
|---|---|---|
| L323 FF1 Firefox sw-proxy-errors (fault proxy `tests/e2e/fault-proxy.ts`) | 9b7d870, 076ce97, 6221180 (ledger), 02e6cda | gate 1 BLOCK (41), re-gate BLOCK (36; mostly the old verify script; spec blocker: pinned "Offline" copy where a proxy answered). All fixed in 02e6cda. Needs: mutant run result, ledger update (correct "4 engines" -> 3 engines / 5 projects; GUARD names the spec+proxy, mutants are evidence), then RE-GATE. |
| L324 queued help refused 403 consent_required ("Take him to help") + flush/pending unknown not 0 | 44470ec, cb1b847 | gate BLOCK (47). Rebuilt in cb1b847: kept copy marked `awaitingAnswer` (never resent) until Yes/No; asked again on next open (`askWaiting`); Yes keeps first tap time; ask once per ref, not while another request runs; ticketNotSent/ticketNotSentAsk lines; report/delete/booking panels hidden on help; L315 deferral skips askedNow. Unit 282/282, RED shown. Needs: mutant run result, ledger L324, gate. |
| L326 worker help card | 11ecffa (RED), 0416af1 | /help ETag+304; install `cache:'reload'`; refresh `cache:'no-cache'`; no kept card: 6 s race then numbers; staff timeout -> "Server not answering"; help-guard claim narrowed. Needs: mutant run result, ledger, gate. |

Gate findings deliberately NOT yet done (next units):
- **L328**: the worker's last-resort text says "Offline" even when a proxy/server answered (pass a reason; copy marked for the pro); make it HTML with tel: links (unit test `tests/unit/sw-fallback.test.ts`); staff fallback links ~19 px (<48 dp) but build/evidence's PLAIN_HEADERS CSP (`default-src 'none'`) blocks inline style: needs a hash/nonce design.
- L324 gate also asked: TECHNICAL_SUMMARY.md step 3 + HONESTY_REPORT row for the later-open ask (docs/submission, on build/evidence).
- First-gate notes in `C:\Users\nqobi\AppData\Local\Temp\claude\...\tasks\wl9k615xv.output`, `w9czc66nc.output`, `walh9ivqo.output` (may be cleaned; findings are summarised above and in the commit messages).

## Copy (do this right after the mutant run)
Operator approved the wording SENT to the supervisor "as written". The build has slightly different words. Swap `config/copy-overrides.v0.json` ticketNotSentAsk/ticketNotSent to:
- (a) "Your saved request for help was not sent: Crisis features is switched off. The numbers above work now."
- (b) "Your saved request for help was not sent. The numbers above work now."
Keep COPY-UNREVIEWED and ⟦CLINICIAN-UNSIGNED⟧, update `NOT_SENT_ASK` in `tests/e2e/kept-help-queued-ask.spec.ts`, list both in HONESTY_REPORT's needs-a-professional items, record the operator answer in `operator/OPERATOR_ANSWERS_2026-11-08.md`. Re-run the l324 plan after.

## Queue (crisis first)
1. Read the mutant logs; fix anything BAD; ledger L323/L324/L326; gates: L323 re-gate, L324, L326 (`quality-gate` workflow, `full: true`).
2. **L327**: `tests/e2e/offline.ts` goTrulyOffline proof never goes through the worker (Firefox: route-abort only, route can't see worker fetches). Proof must be a navigation to an uncached address returning the help card; Firefox offline legs via the fault proxy. Unproven Firefox claims list already sent to the supervisor/Integration.
3. Mutation-map entries for alert-outbox, flood, crisis-consent, queued-by (build/evidence L902 tool; coordinate the file with Integration local_ba1adaf2).
4. Then: L322 (wip/l322-gate-fixes 82b64c5), L374-L376 gates + staff deny-by-default (`build/post-demo-security`), O6/O3/O9, decrypt-guard on showcase (L432 admin page import), alert-outbox Tier-1 must own its data.

## Operator decisions in force (word for word)
- "Take him to help" (28 Nov): a kept request refused for consent at a flush opens help, numbers first, the same L133 question.
- "just build everything and mark anything that needs a pro to ok it" (28 Nov): never stop for copy/clinical/legal wording; mark it. §12 hard stops still go to the supervisor.
- "And we focus on finishing the crisis pop, and then the screens, and then everything else." + "Keep going, crisis first": this workstream gets first call on usage, the lock and merges.
- Full quality gate on every unit; a BLOCK is never recorded as clean.
- Pending, do not build: F2, F4, SvelteKit 3.0 (§12.3), lockdown ceiling.

## Report to
Supervisor `local_3db51534-d364-4f8a-9167-1f1e363a2542` (reply to the `from` of its messages): each gate result (PASS/BLOCK, commit, branch). Screenshots for visible changes: `Projects/mcsa-shots/<ledger-id>-<screen>-after.png`, 375 px light, taken during runs you already do (L324's is written by kept-help-queued-ask.spec.ts in the mutant run's green chromium pass).
