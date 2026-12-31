# Notes for pull requests still to be opened (local only, nothing pushed)

## Firefox and WebKit, run by helper 1 (reported 26 Dec 2026)
Only `crisis-path.spec.ts`, a fresh database each time. 51 passed, 0 failed, 0 skipped in Firefox and the same in WebKit.
The offline card came from the service worker's cache in all 10 runs. No other browser file, Tier 1 or unit test was in
these runs; those rest on the builder's own runs.
- gemini/taken-requests 13b52ecb
- gemini/booking-lists dbc7118b
- gemini/rally-newest 68871f57
- gemini/write-limits e3780ff6
- gemini/help-path-wait 5a3f0a4e

## Batch 3: joining gemini/left-of-counts 0396fea5 with batch 2's log-out commit (supervisor, 26 Dec)
- left.ts conflicts: keep batch 2's rule (a queue may hold no key but the mark) and its comment, plus my line about counts.
- left.spec.ts: add 'mcsa-queue~2: entries 0, keys 2 (emptied, k)' at the END of `named` (named[4] must stay mcsa-queue).
- Then look again for any leftOf() compared with a bare name; run the files that use it in Firefox and WebKit too.

## Supervisor, 27 Dec: /review
gemini/review-all-waiting f5b7fa67 (F288) joins right after gemini/delete-keeps-help 8a10f7c0. On src/routes/review/+page.server.ts and +page.svelte keep THAT side over more-reports and same-moment-limits; drop their "Mark some of these reviewed to see the rest" there (it asks a reviewer to clear men to see others). Their other pages stay. A test of theirs checking that line on /review: point it at the new count line, don't remove the check.
## Rejoin of batch 1 on the final log-out commit
Clashes: ledger, recover/+server.ts (keep nameOnPhone()), dm + week-checkins (keep leftOf()). Join gemini/help-request-join 1807ab80. Run not-him-log-out + hint-after-log-out first. makeMark() replaces phoneMark(): run un-scan.mjs. help-request.js otherwise belongs to the Crisis builder.

## Later-PR trial (32 PRs, local/dry-28plus 74cc1e2d): put in that batch's notes
- ExpertsScreen `.say` padding 0 var(--lk-m): a line NEITHER PR had (both-sides join would leave 20px).
- To check when the machine is free: ExpertsScreen loading line + search results at 320 px and large text, light and dark; room page bytes (HeavyOffer beside FirstIcon).

## Batch 4: gemini/second-step-faults e7915c1f NEVER without F304 (Crisis builder's third commit, beside settledByQueue() and enqueue())
- Without it the 401 it brings leaves a copy with his name on a phone that can't keep the log-out marker. Test: tests/e2e/logged-out-kept.spec.ts must be there and pass.
## Later-PR batch notes: look change `.say .lk-note { padding-inline: 0; text-align: left }` in ExpertsScreen (loading line in line with cards)

## Batch 1: L888 (gemini/offline-wait f0496a3d), a TEST change to name to the operator
On e79da95f: Chromium 1,517 passed, 15 failed, all 15 at one wait: first Home waited for the answer to /api/dm/receipts, which the app no longer asks for since the final log-out fix (F287). Changed: 13 tests wait for his own copy of Home on the phone (30 s), 2 G81 tests wait for /api/me and prove the slow step was still running. No app code. Only the two files repeated.
Batch 3: helper/fixed-waits (f86601b6; joined on e334aae2 as 16234327) touches the same two files, brings kept-on-phone.ts. Keep ONE reader (phone-has.ts or kept-on-phone.ts).
Batch 3 now has helper/fixed-waits-join 16234327 (helper 1's, L850; tests only, approved for the JOIN by the supervisor). One reader: kept-on-phone.ts. Before 16234327 joined here, not run on it: vitest, whole suite, mobile browsers.
Later-PR batch: the 'Loading the experts…' line starts at the left, in line with filters and cards: its own commit (a LOOK change; looked at in light/dark, normal/large text, 320 px).

## Speed on the crisis path: once per batch, on its FINAL version (supervisor, 27 Dec)
Home to help and "I'm not safe" 25 times each against the batch before it, in turn, machine free (base: lat25.sh; drop its -g so both are measured). Put the middle and slowest value in the notes. Look for the cause before the next batch goes in if the middle of home to help passes 110 ms OR it grows in two batches running.
Batch 1 (e79da95f) against 4b681bb8, home to help: middle 84 (24 runs) against 72 (25), slowest 112 each; earlier 12 each: 92 against 72, slowest 136 / 120. "Not safe", 12 each: slowest 104 / 112. So batch 1 counts as ONE growth.

## Batch 2: gemini/fast-gate (L889), tests only, one commit on f0496a3d (L888)
gate.ts (9 files): contact, dm, first-visit, onboarding-batch-04-part1, phone-mode, protect-offline, sw-proxy-errors, waiting, week-checkins
signal.ts (11 files): access-settings, crisis-path, demo-rehearsal, gc1-help-adversarial, help-csp, journal, offline-cold-open, offline-pages, offline-what-works, saved-pages, theme-switch
plus tests/unit/gate.test.ts (no browser). Chromium 217 of 217. Until it is in: a CI skip because the service worker was not ready = one re-run, cause named.

## Batch 2: gemini/kept-after-log-out 53fd0de6 (F289, F290), crisis path. NAME TO THE OPERATOR
New safety line: with no signal, on a phone where nobody is known, "I'm not safe" now also says it wasn't sent and wasn't kept. help-request.js: the four fixes of 19342e8c stay, plus one line in settledByQueue().
When batch-2-next joins: it and F290 both ask who is here (whose(), cookieMan()): CHECK a man who has just joined can still keep his "I'm not safe" request with no signal.
## Batch 4: from gemini/kept-after-log-out-f300 (79be1bd0, a join branch) take ONLY its tip commit (F304), straight after second-step-faults e7915c1f. Neither without the other.
## Batch 3's early check (77678e7b) ran WITHOUT kept-after-log-out and batch-2-next.
CHECKED on batch 2 efc0c0c8 (before batch-2-next), Chromium: kept-after-log-out, not-him-log-out, hint-after-log-out 40 of 40, help-queue-answer unit. Just joined with the real form, signal lost, "I'm not safe": kept and sent, EXCEPT when the app is opened again before the phone has written him down (3 of 40; older: batch 1 2 of 28, and there he gets NO answer; here he is told it was not sent and not kept). Script: scratchpad zz-joined.spec.ts, run again when batch-2-next joins.
Batch 3 early check on 77678e7b (WITHOUT kept-after-log-out and batch-2-next): Tier 1 1,095 passed + 1 todo; unit 2,523 passed, 2 skipped; 27/27 audits; Chromium 705 + 845 = 1,550 passed, 0 failed, 0 skipped (demo-rehearsal 3 ran); sign-ups 324 / 419. No mobile Chrome, no latency, no Firefox/WebKit.
Joined batch 3 f25a3f63: all 28 log-out files in Chromium, see b3lo.log
OPEN, holds batch 2: F290 (53fd0de6) breaks log-out-two-men.spec.ts:94 "...and he asks for a person there after it", 12 of 12 in Chromium on batch 3 f25a3f63, 2 of 2 on batch 2 efc0c0c8; batch 1 passes. asking() in MockupApp.svelte:631 counts 'sending'/'queued', not 'notSaved', so the log-out notice loses "Your request for a person has not gone yet". The other 296 log-out tests pass.

## Batch 2 rebuilt (27 Dec): efe55721 = 4867f929 + F289 696c676a + build/batch-2-next e03e0078; then 1d7cfa82 = + d9a8cb66 (two WebKit test fixes, cherry-picked). F290 LEFT OUT until its fix
efe55721: Tier 1 966 + 1 todo; unit 2,443 + 2 skipped; 27/27 audits; Chromium 27 log-out files + today-card 294/294. 1d7cfa82: log-out-help-closed + slow-log-out x2 152/152. Full suites, mobile Chrome, latency: on the final version only.
Just-joined gap still there: 3 of 60 on 1d7cfa82 (signedInHint reads only the tag in the queue; F283's cookie is not used). Without F290 he gets no answer at all.
Batch 3 e5ab8523, trial 81e22933.
Batch 3 e5ab8523 (no F290): Tier 1 1,103 + 1 todo; unit 2,537 + 2 skipped; 27/27 audits; Chromium 27 log-out files + today-card 296/296; just-joined gap 1 of 60 (1 of 12 in the case that can fail). Full Chromium started 27 Dec ~06:58, early check only.

## 27 Dec, later. gemini/batch-1 fast-forwarded to f0496a3d (pushed). Helper 1: f0496a3d Firefox x5 100/100, WebKit + mobile Safari 40/40; fast-gate 1d3174f6 20 files Firefox 217/217, WebKit 217/217, no skips
F290 + F305 (d5faa8df) in: batch 2 0f8e51db, batch 3 ae013617, trial 94f7fd9e.
Batch 3 e5ab8523 full Chromium: 1,575 passed, 1 failed (G81 post-offline, every time since e03e0078), 0 skipped; sign-ups 361/425.
OPEN: G81 test. The post is kept at once; "Saved on this phone" waits for F299's notHim() (one digest, 6 s in this test). Proposed test change (g81-proposal.diff, message wait 5 -> 15 s) 10/10, NOT joined, supervisor decides.
DECIDED (supervisor): G81 keeps its 5 seconds; full build fixes F299 (his hash once per page, shared; check as strict). My longer-wait proposal is dropped. Ready: g81-addition.diff (also checks that the post is on the phone while naming goes on, no wait changed): 5/5 on batch 1 f0496a3d, applies to all three. Batch 2's final runs wait for the F299 fix.
Batch 2's final runs wait for TWO fixes: F299 (full build) and F307 (Crisis builder, on d5faa8df; old fault, also on main: a page opened with no signal can send one man's "I'm not safe" under the next man's sign-in). NAME F307 to the operator as a crisis + privacy change.

## Batch 4 trial, 27 Dec: local/batch-4-dry 334051f7 (on batch 3 ae013617). Not pushed.
In: db-time-limits f1158f8d, helper/batch-leaving d0f88e82, same-moment-limits a89226f5, second-step-faults e7915c1f (CONTAINS delete-keeps-help 8a10f7c0: 40+ commits, 12 migrations: worries, the crisis desk, the Net (off), follow-ups, deletion), review-all-waiting f5b7fa67, F304 (79be1bd0, that commit only).
Joined by hand, owner to read: rights.ts purge (crisis side's flow; F231 "papers first" carried in, before his clinical records; now AFTER the door is closed, and a refusal is logged as deletion_sweep_failed, not papers_not_deleted). /review: F288's side, held-post line kept, "until it is decided". load-shed: sign-in pages AND /worried never shed. one inTx (one-turn.ts); net.ts takes it from there. worried page: SubmitFunction from ./$types (kit 3).
Test pointed at the new line, not removed: staff-lists-say-more (/review).
FAILS: write-limits.test.ts: 25 form actions with no limit and no reason (list below). Owner decides.
 "admin/numbers/check default",
 "admin/unreachable close",
 "care/question answer",
 "expert/follow-ups followUp",
 "expert/practice go",
 "expert/ticket/[id] note",
 "expert/ticket/[id] progress",
 "expert/ticket/[id]/end close",
 "expert/ticket/[id]/end giveBack",
 "expert/ticket/[id]/end handOver",
 "expert/ticket/[id]/end takeBack",
 "expert/worries claim",
 "expert/worries/[id] ask",
 "expert/worries/[id] close",
 "expert/worries/[id] putBack",
 "expert/worries/[id] read",
 "grootman/handoff default",
 "grootman/handoff/after default",
 "net answer",
 "net/call call",
 "net/call helped",
 "net/call/[id] back",
 "net/invite default",
 "net/leave default",
 "worried send",
DECIDED (supervisor): batch 4 = db-time-limits, batch-leaving, same-moment-limits (first the ones the supervisor has read). Batch 5 = second-step-faults + F304, then F288, with their 12 database changes: own operator question, each part named; own five-browser runs, Tier 1, and a rehearsal of the database changes on a FILLED database, forward and back. F300 + F304 may move to batch 4 if they stand on d5faa8df alone (Crisis builder asked).
Write limits: the Crisis builder settles the 25 (10 member, 15 staff) on their branch; no exceptions added here.
When the b4 database tests end: keep log papers_not_deleted BESIDE deletion_sweep_failed, then push once as gemini/crisis-join-trial, last commit "for reading only, not to be merged", no PR.
Database rehearsal, FORWARD (27 Dec): the 12 of batch 5 + the 3 of batch-leaving (0180-0182) on two filled copies (batch 3's own browser databases, made-up accounts): 15 applied in 0.7 / 0.8 s; 101 tables, 24,168 / 18,246 rows, no old row or value changed. Small databases: says nothing about time or locks on a big one. BACK (old app on new layout, docs/DEPLOY.md): $S/db-back.sh b3n b4d, waits for a free machine.
To name for going BACK after batch 5 has been used: the old app does not know purge_started_at, so an account whose clinical records are already gone could be signed in to or kept.
Batch 4 (small): use helper/batch-leaving 7e5726a6 (L966: its two id columns settled), not d0f88e82.
Batch 4 (small) rebuilt: local/batch-4-small ee33f8c3a033d79206c4c07fd85ba27732f94218 on ae013617. Not tested yet, not pushed.
Pushed 27 Dec for reading only: gemini/crisis-join-trial 811d9124edcd97d5d52862743215e93aa27af86c. papers_not_deleted is back beside deletion_sweep_failed (test in experts.test.ts).
NEXT crisis trial, purgeOnce() order (Crisis builder + supervisor): close the door, purgeClinical, forgetPapers, purgeAccount. Papers first would hold his health records too while a disk keeps refusing. Both log lines stay; the owner's branch brings the test.
Next crisis trial: cherry-pick ONLY 302c797f (gemini/deletion-order, F309: door, clinical records, papers, account) onto 811d9124.
Batch 2 0f8e51db early checks: Tier 1 966 + 1 todo; unit 2,445 + 2 skipped; 27 audits; 28 log-out files + today-card 320/320 Chromium; just-joined 60/60.
PR 138 vs main, home -> help (27 Dec). Alone, 25 each: main f873c290 middle 88, slowest 152, 0 over 200; 138 4b681bb8 middle 96, slowest 136, 0 over. Busy (2 processors, hint-after-log-out beside it), 30 / 29: main middle ~184-192, slowest 600, 12 over 200; 138 middle 168, slowest 496, 9 over. One 138 run gave no figure (test stopped before measuring; its log was overwritten).
Batch 3: speed test alone, L890, 5182df72bb10038c8700f0f21c2b20c6da5831e9 (local/speed-alone, one commit on ae013617). Name to the operator as a CHANGED CHECK, easier to pass. Not run on GitHub yet; with batch 3's runs do its Chromium part 2 the CI way once. ALSO later, machine idle: what does PR 138 draw more on Home -> Help than main (one 8 ms step)?
ci.yml: three parts for chromium, mobile-chrome, webkit, mobile-safari is coming on PR 138 (484 sign-ups > 480); hash from the supervisor, goes in ALL batches. L890 checked with 3 parts: 31/31.
Batch 4 small now eb736703 (+ L965 be500359 live-banner test). Not tested. Known until then: expert-live-banner can fail when another file sends a help request in the same seconds: name it, don't chase it.
THREE PARTS (e303b2a5, L825 second part), side branches, DON'T PUBLISH until the supervisor says it is on PR 138:
 batch 1: local/batch-1-parts a6e71430 ($S/pt) = f0496a3d + e303b2a5. batch 2: merge a6e71430 (build log clash only).
 batch 3: local/speed-alone c2822567 ($S/sa) = ae013617 + L890 + a6e71430; the 64 count is dropped there (L786 names every step). Later batches take it from batch 3.
Batch 1 full Chromium f0496a3d: 1,531 passed, 0 failed, 2 not run (service worker not ready: journal:162, sw-proxy-errors:82; re-run queued).
Batch 2 = f54faea3 (three parts + F307). mobile Chrome batch 1: bookings.spec:9 failed: APP fault, also on main: a verified expert shows the design's made-up days (Mon 15..Fri 19) until his calendar comes. Reported to supervisor.
BATCH 1 REPORT, three separate lines (supervisor): FAILED bookings.spec:9 mobile Chrome (app fault, also on main; helper 2 fixes it as L967, goes into small batch 4; never take a re-run's pass as proof it's gone) | SKIPPED journal:162 + sw-proxy-errors:82 (service worker not ready) | RUN BY ITSELF: speed test (NOT RUN YET on f0496a3d: do 25x home->help and "I'm not safe" vs 4b681bb8, machine free).
Crisis trial (local only) now c828d755: + 7e5726a6 (L966), F309, F311, L815, F312. Expected red: only write-limits. Deletion tests run in after-b1.sh; export-complete, worried, share-ended still to run after it.
PR 138 green at e303b2a5; operator has the merge question.
Small batch 4 WITHOUT L965 (red in WebKit 2 of 5, helper 1; supervisor sends the hash to use): f1b2a54e68cf054d5e265c6cc8bdc214ebe2a8b1. Old tip kept as local tag local-b4s-with-L965. L967 (booking days) still to come.
Small batch 4: when L968 is there, rebuild with helper/booking-own-days (L967 90a41e6e + L968) and the new L965 hash. Batch 1 mobile Chrome f0496a3d: 1,505 passed, 1 failed (bookings), 8 of slow-log-out cut off by my queue's 2 h limit -> whole file re-run in q1.sh
Batch 4 rebuild: helper/booking-own-days 73bc6689 (L967+L968) + helper/live-banner-test 19c1d3a2 (L965 repaired, may join). Not before batch 1's PR and batch 2. Crisis trial c828d755 deletion tests 170/170.
BATCH 1 = PR 162, draft, 3ef95b2f. Subscribed. Update the description with mobile Safari parts 2+3 when the supervisor sends them. One growth in speed: 96 vs 88 middle.
Ranges: mine L891-L899, L1000-L1099; new entries in ledger/L<n>.md. Small batch 4 also: docs/build-then-sign 4db71e53 (operator decisions, 13 lines; name to operator).
npx size-limit is now part of every batch check (L891).
Batch 5: 8ce899e5 (F313, gemini/deletion-order) merged not cherry-picked, with 811d9124 as ancestor; landed side of batches 1-3 wins; rehearsal way back: older app must refuse a man whose deletion has begun (passphrase, recovery code, passkey, open session).
Small batch 4: live-banner-test 59d8f7aa (L965+L969) instead of 19c1d3a2; live-banner-late-save 960eb18a (L970); merge 2da01ff8 itself.
Batch 2 f54faea3: Tier1 966+1 todo, unit 2456, 27 audits, log-out 324/324, just-joined 58/60: both failures = F310 (known 1 in 20; not in batch 2).
Batch 2 also: F310 813bdb57 (gemini/just-joined-hint) merge; cookie mcsa_here 12 h, name on its own; meets F307 in MockupApp import, offline-queue enqueue, log. help-label-fits hash to come (else batch 3).
PR 162 at 3cb269b9 (pushed, operator yes). Batches 2,3 take it from there; batch 3 has L890 as 5182df72 already: expect a clash, keep both logs once.
Give Home's first-visit size with every batch; measure S1-S4 on top of batch 3 before building them. helper/notes-off-phones (Helper 1) -> batch 3, or batch 2 only if F299 doesn't fit. Batch 2 3fdc18ea = 139.16 kB.
Batch 2 now local/batch-2-v4 in b2k with F314 d792b899 (name on its own: the way to help). Final runs wait for F299 fix (<=0.4 kB) only until batch 1 merged+joined.
Small batch 4: F306 fc104618 (crisis behaviour, own name, unsigned words). Lighthouse now part of every batch's local list (/tmp/claude-0/s/632613733662/scratchpad/lh.sh).
Batch 3: join 243e97d9 (L817 missing answers) unchanged; operator said yes to adding (relayed), record only.

**27 Dec, small batch 4, also join:** claude/upload-limit 42b147c2 (Dockerfile must read BODY_SIZE_LIMIT=6291456 afterwards, src/lib/server/body-cap.ts must exist; its log entry L884 clashes in number with join cf00437c) and PR 142 7ee531ae. Batch 2: build/one-hash 6aebfbde (F299 line) and draft-on-close d9a8cb66 (cherry-pick only). Never build/pro-screens.
**Small batch 4:** join NO commit of gemini/kept-request-alone (3d56cb81 dropped, 50b938da unread) until the supervisor sends a commit AND says the operator agreed to the changed fix (F315).

## PAUSED AGAIN, 27 Dec 2026 ~15:30 UTC
**Batch 1 = 9361554e (gemini/batch-1, PR 162), run 52128556846.** build-audit-test (Lighthouse on Home too) green. Two red, repairs NOT written:
- webkit 3/3, `feel-craft.spec.ts:14`: caused by L893. The test reads the screen's easing right after the page loads; since L893 it is only there once the app's code runs (html[data-ready]). Plan: wait for data-ready before the first look; assertions unchanged. Read from the code, not yet shown in a run.
- chromium 1/3, `notifs-later.spec.ts:15` (the bell, "2 s late"): looks at `held` as soon as the waiting page shows, while the test's own route is still fetching the file. Plan: wait for `held` to pass 0 (expect.poll); still must be over 0. Not yet shown either.
**Batch 2 = 4f1c8e7f (gemini/parked-batch-2).** Size 139.39, unit 2,498, 27 audits, post-offline 70/70. Tier 1 had only started; Chromium, Lighthouse, help speed not run.
**Batch 3 = 6c757c48 (gemini/parked-batch-3)** on 4f1c8e7f, with 243e97d9 and notes-off-phones e3b0729a. Size 138.14, unit 2,616, 27 audits. Hand-settled: MockupApp.svelte, wire.js, onboarding-part2.js, heavy-words.js (values by name, behaviour of batch 3), client-copy.mjs, first-visit-notes.test.ts (n23 lineNote/smsNote are words he reads). No Tier 1, no browsers.
**Next:** the two test repairs on batch 1, push, carry them into 2 and 3, then b2full.sh. Then small batch 4.

**Third red on 9361554e, Firefox 3/3:** `slow-log-out.spec.ts:354` (F279), same message as :332, also right after leftOpen(). Told the supervisor. helper/f279-note 85e14595 would cover both; prove it in Firefox, then join it with the two test repairs. All other browser parts green.

## 27 Dec 18:30 UTC (resumed)
Batch 1 c6e3ab72 (L895: feel-craft, notifs-later waits). Waiting: helper/f279-note 397faead, join only when Helper 1 says proven for :354.
Batch 2 add7b68d (gemini/parked-batch-2). Batch 3 4d615ea7. Small batch 4 = 1aa897c7 on NEW branch gemini/parked-batch-4 (old parked-small-batch-4 is out of date). 2da01ff8 left out: 256 commits, 65 db files; asked supervisor. F300/F304 go with batch 5. Log: L895-L897 used, next free L898.

## PAUSED again, 27 Dec ~19:00 UTC. Nothing restarts until the operator says so (22:00 is not a go-ahead).
- Batch 1 c6e3ab72: one red, expert-live-banner:34 in mobile-safari 3/3 (L965's test fault). Re-run is the supervisor's. Push nothing. If it goes red again: join 59d8f7aa and f83be384 into batch 1, push once.
- Batch 2: parked 0ed02da1 = add7b68d + f83be384 + 59d8f7aa (tests only). On add7b68d: Tier 1 966 passed; Chromium half 1 841 passed; half 2 stopped at 661 of 812, none failed. Not run: rest of half 2, the 4 changed test files, Lighthouse, help speed.
- Batch 3: parked with reported() (L898, WIP). First: put zzt/zz-late.spec.ts + zz-taps-old.ts (old taps) into tests/e2e, show old red / new green, then remove. Waits for e3b0729a from Helper 1. Then carry 0ed02da1 in.
- Batch 4 gemini/parked-batch-4 1aa897c7: first run log-out-help-closed.spec.ts, with and without the tagOf import. F306's join and repair stay LAST; anything new goes before them. 59d8f7aa then comes from batch 2. 2da01ff8 is NOT ours: goes with the full build's stack.
- Next free log number L899, then L1000.

## 27 Dec 19:55 UTC, resumed ("Carry on", operator to me: batches 2, 3, 4; no merges, no push to batch-1)
Batch 1 c6e3ab72 green 19/19, merge held by the supervisor. Batch 2 0ed02da1: Chromium half 2, then Lighthouse + help speed running. Batch 3 bcec8082 (e3b0729a finished, Helper 1). Batch 4 on NEW branch gemini/parked-batch-4b: a3381d98 without F306, 2f712ac4 with. PR text of batch 2: tools/pr-batch2.md (fill HEAD, HOME-SIZE, CHECKS). Log numbers: L899 used, next free L1000. Owed: fonts.spec.ts:10 with claude/smaller-pages.

## 27 Dec 20:35 UTC: batch 2 = PR 163, 08a83332 (branch gemini/batch-2), draft. All local checks done and good. Batch 3 = cde02ec8, Tier 1 then Chromium running. No re-run and no change to first-write.spec.ts:61 if red: tell the supervisor (L1092, Helper 1). Batch 4 goes in WITHOUT F306 (a3381d98's form).

## 27 Dec 20:45 UTC: saved at 92% of the week. Carry on after 22:00 UTC (22:08, past the midnight tests).
Batch 3 cde02ec8: Tier 1 1,103 passed, 1 todo. Chromium was stopped early in half 1: run both halves again (run6.sh without run5), then unit, 27 audits, size, Lighthouse 15x and help speed 25x beside b2k. PR text: tools/pr-batch3.md, waits for batch 2 to be merged; then join new main.
Batch 4: gemini/parked-batch-4-no-f306 3e66bc91 (this is what goes in); gemini/parked-batch-4b 9d0515bb = with F306 last. No Tier 1 or browsers yet.
Batch 2 = PR 163 08a83332: push nothing; a red one is read by the supervisor first, no re-run.

## 30 Dec 19:45 UTC: running again.
Operator to me, to "Do you want the log-out page change merged with batch 4, once every check is green?": "sure" (F306 only). Batch 4 = gemini/parked-batch-4b's form, F306 last.
Batch 3 = 9126ca25 (cde02ec8 + main cd2a9c83, no file differs). Chromium halves running (run7.sh). Then unit, audits, size, Lighthouse, speed, PR.
PR 169 (Crisis builder, F300/F304/F315/F316/F317/F321) may land first. Clashes with batch 3 and 4, all small: MockupApp.svelte's import (named crisis-retry imports + loggedOutHere) and notice title (keep both cases: Help is open, Removed from this phone); log-out-help-closed.spec askedDuring (keep both `writes` and `first`).
Main's red mutation run of 28 Dec (lexicon, triage): too-high baselines and left-out test files, repaired by batch 3 (L789, L799, L804).
The supervisor's session is archived: nobody reads or merges batches until the operator says who.

## 30 Dec 2026, 20:35 UTC: RUNNING
- **Batch 3:** PR 171, head 9126ca25, all local checks clean. GitHub has started none of its 20 checks. Merge when every one is green, after a look at main and PR 169; tell the supervisor before and after.
- **Batch 4:** 6b9fd008 (`gemini/parked-batch-4c`), app code and tests read in full, nothing blocking. Tier 1: 1,167 passed, 1 todo. Full Chromium running. Still to do: Lighthouse, help speed beside batch 3, join with main after batch 3, checks again, commit to the supervisor, one draft PR.
- L1000 may go in: operator, "Yes, include it", passed on by the supervisor. F306: "sure".
- Sign-off questions (documents only) wait at local commit 7dd82aee, to join with batch 4.
- **Found, for a later small fix:** a man's data copy still names his grootman while that grootman's deletion is planned; every screen hides him (`grootmanExport` in `src/lib/server/grootman.ts`). It lets him tell "leaving" from "ended", which L835 set out to prevent.

## 30 Dec 2026, 20:55 UTC: RUNNING
- **Batch 4 has one red, not judged yet:** `interaction-latency.spec.ts:48` "help from the home screen within 200 ms", 216 ms, in the full Chromium run (second half, 3 workers, machine 63 to 94% busy; the figures beside it reached 240 ms). First half: 856 passed. GitHub runs this test by itself (L890). The 25x comparison beside batch 3 on a quiet machine starts by itself after this run (after4.sh) and decides. No limit changed, no re-run to make it green.
- **L1001**, branch `gemini/export-grootman` 99a5ffbc: data copies no longer tell that a man is leaving; a grootman's men by alias (operator, 30 Dec). Full Tier 1 waits in after4.sh. Needs its own yes to merge.
- **Trial of batches 3 + 4 + PR 169 (a5542cf6):** `gemini/parked-join-169` 2b9544ad, not tested yet (after4.sh).
- PR 171: leave its queued runs alone and push nothing to it without a real fix (supervisor, start delays at GitHub).

## 30 Dec 2026, 21:50 UTC: RUNNING
- **Batch 4's one red is answered:** alone, 25 of 25 pass; Home to help 72/104 ms beside batch 3's 72/112. It was the busy machine. Lighthouse 15 of 15, 2,109 to 2,187. Batch 4 (6b9fd008) is ready to join with main after batch 3.
- **L1001** 99a5ffbc: full Tier 1 clean, 1,168 passed, 1 todo. Waits for the operator's yes.
- **Trial of 3 + 4 + PR 169:** 140 of 140 log-out and help browser tests; Tier 1 1,168 passed, 1 red (`firesides` L417). Cause found, also in main: work that was not counted. Fixed as **L1002**, branch `gemini/told-before-stop`; waits for the operator's yes.

## 30 Dec 2026, 22:00 UTC: RUNNING
- **L1001 goes into batch 4** (operator, typed to the batch builder: "Add L1001 to batch 4", asked for a merge once every check is green). Batch 4 = `gemini/parked-batch-4c` 99a5ffbc = 6b9fd008 + 7dd82aee (sign-off documents) + L1001. Its full Tier 1 is clean. L1002 is not in it and has no yes yet.
- L1002 joined into batch 4: 329206cd (operator's "Yes, add it" passed on by the supervisor; the merge waits for it typed to the batch builder). All 27 audits pass there; full checks running (final4.sh). Its tree is what batch 4 will be if batch 3 lands before PR 169.
- L1002 with batch 4: the operator typed to the batch builder "Yes, merge with L1002" (30 Dec), once every check is green.
- Trial of 3 + 4 (with L1001, L1002) + PR 169: `gemini/parked-join-169` 492d1334, joined with no clash; tests not run on it yet.
- Open PRs against that trial (merge-tree only): 172 and the four npm updates and the node image join without a clash; 170 and 142 clash in one file each (142: the build log only, its code is already in batch 4); each fire PR (139 to 161 and older) clashes in 1 to 5 files; 75, 80, 81, 83 in 27 or 28.
- TO ADD to L968's build-log entry when batch 4 next changes for another reason (supervisor, Helper 1's counts, 30 Dec): booking-own-days, bookings and honest-pages, 5 times each with a fresh database, on `helper/booking-own-days` 73bc6689 alone, old base, not batch 4: Firefox 75 of 75, WebKit 75 of 75, Mobile Safari 75 of 75. Chromium and mobile Chrome not run there. Don't push for this alone.
- Batch 4 now 02b965440: + L1003 (a booking test waits for the calendar) and the supervisor's extra results in L967/L968. Local checks done on 329206cd: Tier 1 1,169, unit 2,647, Chromium 1,680 + that one red, speed and Lighthouse clean. Now: full run of the version with PR 169 (j4full.sh).

## 30 Dec 2026, 23:40 UTC: RUNNING
- **PR 171 (batch 3, 9126ca25): GitHub's checks run since about 23:25.** Two red: `semgrep` (tickets/status answer has no helpUrl when it works; in main too; fix = L1004, local 1e690d0b on 9126ca25, not pushed, waits for the operator's yes, then the supervisor's read) and `osv` (28 known problems in tool packages, lockfile same as main; one comment each on the PR). Asked the operator: L1004 in, and merge with only `osv` red?
- Batch 4 needs L1004 through the join with main (the same line).
- Package updates: local branch `gemini/tool-packages`, lockfile only, npm audit then says 0 high, 12 moderate, 1 low. Not installed or tested. The rest needs overrides.
- Batches 3 + 4 + PR 169 (e1d3deab): Tier 1 1,171, Chromium 1,705 passed, 1 red: early-press-stuck.spec.ts:148 ('mcsa-messages' still noted as open). Cause not proven, nothing changed; told the supervisor.

## 31 Dec 2026, 00:20 UTC: RUNNING
- **Operator, 31 Dec: "Yes to both"**: L1004 and L1005 into batch 3, and merge it when every check except `osv` is green. That exception is for batch 3 only; batch 4 needs its own yes.
- PR 171 = ab154c899, pushed 00:16 after all local checks passed. Waiting for GitHub. Before merging: main still cd2a9c83, PR 169 not being merged, tell the supervisor before and after.
- Batch 4 joined locally: 95c5cf2c (02b96544 + ab154c89), not pushed; full local checks running (scratch b46.sh).
- L1005 was needed because `node-forge` got a high-rated warning: the required check fails on every PR until batch 3 is in main.
- Next free ledger number: L1006.

## 31 Dec 2026, 01:05 UTC: RUNNING
- **Batch 3 merged:** main 1a59cd86 (same files as ab154c89).
- **Batch 4 = draft PR 174**, `gemini/batch-4` a97adc06. The supervisor has read it: nothing blocking. Help speed on this version is being measured (scratch latb4.txt).
- **I do not press merge any more:** a merge through the connected account puts a personal address on main's commit. The supervisor says the operator chose that it presses merge from the no-reply account. When 174 is green, send it: commit, check counts, osv packages, commits since a97adc06.
- If PR 169 lands first: join main, run everything again, send the new commit.

## 31 Dec 2026, evening UTC: RUNNING
- Batch 3 is in main (1a59cd86). Main has not moved since.
- Batch 4 = PR 174, head a97adc06: 20 checks green, only osv red. Waiting for the operator's yes to L1006 (`ws` update, gemini/tool-ws e7732d59, one commit on top). On a yes: push to gemini/batch-4, update the PR text, 20 checks, read the osv log, tell the supervisor. The SUPERVISOR presses merge, from the no-reply account.
- gemini/checks-stricter fc9f1bc2 (on main 1a59cd86), L1007 to L1015: stricter checks only. Full local run started on this head. Firefox: helper 1. No PR; for main only with the operator's own yes.
- After batch 4 AND checks-stricter are both in main: `src/lib/settings-account.js` and `settings-privacy.js` go (L1014); the config files stay. New counts: type-baseline `hiddenAny` 10, may only go down. Next free log number L1016.
- A worktree with symlinked node_modules gives a false red in dead-code: use `cp -al` of a real node_modules.
- checks-stricter fc9f1bc2: full local run green (Tier 1 1,107; unit 2,790; 27 audits; Chromium 1,657; Lighthouse four of five under 2,500, one 2,582). Its join with batch 4 + L1006 is on gemini/checks-stricter-on-batch-4 (three small clashes resolved): Tier 1 1,173, unit 2,821, 27 audits. Browsers not run on the join.
