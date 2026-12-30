# MCSA: start here for any agent taking over (Gemini, Claude or another)

Kept current by the supervisor at every decision or state change, so whoever comes next can carry on without the last session's chat. **Last updated: 27 Dec 2026, by the Claude supervisor session.**

## 0000000000000000000000. THE PAUSE HAS ENDED FOR EVERYONE, 27 Dec 2026, about 20:00 UTC (wins over everything below)
**The operator, passed on by the parent session: "continue all sessions".** Told by the supervisor: older Crisis, Screens, the generator (no answers yet), and the CI builder that merging is on again. Restarted by the operator in their own chats: the CI builder, the full build, the Crisis builder, Helper 1. Helper 2: told at 19:58 UTC on the operator's own "Yes, tell Helper 2". The parent restarts the look fork. Weekly usage 88%: no long run after 91%, save at 92%, stop at 94%, carry on after the reset at 22:00 UTC.
- **30 DEC, 20:30 UTC.** Batch 3 is PR 171 (9126ca25): read, passed every local run, waits only for GitHub, which has started no checks since 19:32 UTC (cause unknown, no outage shown). Batch 4 is `gemini/parked-batch-4c` 6b9fd008: read, nothing blocking, the operator said "Yes, include it" to L1000; its long runs are going. The Crisis builder merges PR 169, then F320, then F319 (the operator to it: "Merge all three if green"). **PR 169 is on hold:** log-out-help-closed.spec.ts:174 fails in Firefox when joined with the two-tab repair d318f2e4; Helper 1 is testing 9b750eed alone. PR 169 and batch 3 clash in MockupApp.svelte and that test file: first one green goes first.
- **30 DEC, 19:45 UTC: THE SUPERVISOR IS BACK (not archived); usage 36%, the 94% stop stands.** Seen working today: Crisis builder, CI builder, older Crisis, full build, Screens, generator, Helper 2. Helper 1: nothing pushed since 27 Dec 20:35, woken by message, no answer yet.
- **BATCH 3 MAY MERGE once every check is green:** the operator said "Yes, use 97.7" to the supervisor (the `reports` limit). **The CI builder does the merging of batches 3 and 4** (operator to it: "You read and merge"); the supervisor reads them too. This replaces the "ONE THING FOR THE OPERATOR" below.
- **Main's failed mutation run (28 Dec, lexicon 69 and triage 70.4) is about the tests' strength; no app fault was found.** The tool's list left out test files already on main (`not-now-terms`, `lexicon-v2`, `request-status`, `shared-phone-help`), and old scores were inflated by a reused database (L789). Batch 3 repairs both and raises the limits (lexicon 96.6, triage 99.7). Not yet shown by a run on GitHub.
- **Batch 3 (`gemini/parked-batch-3` cde02ec8): app, tool and check code read, nothing blocking. ONE THING FOR THE OPERATOR:** the `reports` limit goes DOWN, 98.4 to 97.7. The 98.4 was not valid (84.0 when measured properly, 97.7 with the new tests), but a lower limit needs their yes. Not merged before it.
- **Yeses recorded in builders' chats on 30 Dec, to be confirmed with the operator before the supervisor merges:** PR 169 (F300, F304, F315, F316, F317, F321), "once every check is green"; F306 with batch 4 ("sure", told to the CI builder).
- **PR 170** (L1147: a verified professional could change checked details; fault on main) is a draft and needs its own yes.
- **Older Crisis lost about twelve hours of work** made on 28 Dec after its last backups, when its machine was replaced; operator: "Rebuild lost work"; it is replaying it.
- **92% OF THE WEEK USED (20:36 UTC): all eight builders told to save and push, no new long runs; stop at 94%, carry on after 22:00 UTC** (a usage stop, not an operator's pause). First after it: F320 (Crisis builder), main's red Firefox test (Helper 1, cause not found yet, notes on `helper/two-tab-log-out` 61f33598).
- **MERGED, 20:54 UTC: batch 2 (PR 163) at 08a83332, 19 of 19 green on its first run, on the standing yes.** Main is now `cd2a9c83`, tree as tested; PR 146 closed with it. **Next: batch 3** `gemini/parked-batch-3` cde02ec8; the CI builder can't wake itself, so it must be messaged after 22:00 UTC. It then takes the new main in, finishes its checks and opens one draft pull request; the supervisor still has to read batch 3's own commits.
- **Pushed:** F320 `gemini/next-man-typing` 0bc87334 (unfinished), F319 `gemini/hide-when-signed-out` 26cf5b92 (WIP, needs F320), batch 3 cde02ec8, batch 4 `gemini/parked-batch-4-no-f306` 3e66bc91 and, with F306 last, `-4b` 9d0515bb, full build 8909102d, Screens 6936536c and 3cd1a30d, older Crisis f1bb15ca and 41ac1e76, the look aac07a1f.
- **Main was `62171293` until 20:54 UTC** (batch 1 merged at 19:54 UTC on the operator's own yes).
- **MAIN IS RED IN ONE FIREFOX TEST (run 52162854344, 20:12 UTC):** `first-write.spec.ts:61`, a log-out in another tab still clearing after 15 seconds; everything else passed. It passed on batch 1's pull request with the same files, so it comes and goes. CAUSE UNKNOWN: Helper 1 first got 70 of 70 passes on main, and doubts it is its two-tab fault (`helper/two-tab-log-out` bbd6b3f4, L1092), because here the tab that logs out is the one that left Home early; it is repeating the test under load, with and without its repair, and recording what the clearing waits for. Not re-run on purpose. The repair needs the operator's own yes.
- **F320, A PRIVACY FAULT ON MAIN (Crisis builder, 27 Dec evening; being repaired on `gemini/next-man-typing`, no merge asked).** On a shared phone, Back brings back what a man was still typing in his journal and hadn't saved, after his log-out (Chromium, Firefox, WebKit, one run each) and after another man signs in; in Firefox a tab left open reloads with it too (2 of 2). Saved entries don't show this way. Other pages with a text box probably the same, only the journal tested. Needs the operator's own yes.
- **F318** (request sent on although he taps a number, `gemini/request-outlives-tap` cead59c2): now proven in the app, WebKit 8 of 8 with it and red without. **F319** ("Only with signal"): built, not committed. Each its own yes.
- **The standing merge yes applies again on its same terms:** batches 2 to 4 (4 with PR 142) and S1 to S4, each only when every check is green and the supervisor has read all of it; back to the operator if anything new touches help, consent or privacy, or a check would be loosened. Batch 4 goes in WITHOUT F306 (`gemini/parked-batch-4b` a3381d98; 2f712ac4 is the form with it) unless the operator says yes to F306.
- **Each still its own yes:** F316, F317, "Only with signal", crisis batch 5, PRs 114, 117, 128, 153, smaller-pages, reports-leave-distress, moderator-area, D3, the two-tab repair, the full build, the fork's newer screens.
- **Older Crisis's three branches are SAFE on GitHub (19:55 UTC, backup only, not gated, never to be merged as they are):** `wip/field-key-rotation-main` ba8f6149, `claude/session-lookup-honest` 9c94ba04, `wip/stuck-phone-alerts` 2a6ca5bd.
- **DON'T MERGE `helper/moderator-area` ON ITS OWN: it carries 81 other branches that main doesn't have** (checked in git by the supervisor, 20:05 UTC). 75 of them are also in `build/pro-screens`, so the full build's stack lands first. The other six are Helper 2's: notices-in-one-step, one-moderator-holds-a-report, power-cut-no-signal, pro-deletion-ends-sessions, second-step-fixes, steady-partner-tests. Main joins the branch only after small batch 4 (25 files clash, two of them log-out clearing). No list yet of which of the 81 the operator has said yes to: make it before asking about the full build's stack.
- **Crisis builder:** main is in `gemini/kept-request-alone` 03d66c2d and the join `gemini/wip-f300-join` 207d79fe; browser checks running since 19:58 UTC. **F316 for the operator, in plain words, once the checks are read:** no new message for him; a log-out dropped in Safari or Firefox is finished on the next page. If he leaves within two seconds of "nothing was deleted from this phone", the log-out is still finished and his private pages go. On an iPhone, a next page that takes longer than two seconds can still drop it as today; phones already in this state aren't cleaned.

## 000000000000000000000. PAUSED AGAIN, 27 Dec 2026, about 18:50 UTC; two builders restarted by the operator (wins over everything below)
**The operator, passed on by the parent session: "pause".** Nothing restarts until the operator says so; the new week at 22:00 UTC is not a go-ahead. No merges while paused, even if green.
- **Restarted, by their own account of what the operator typed in their own chats (19:45 UTC):** the CI builder ("Carry on": batches 2, 3 and 4 only) and the full build. **Still paused:** Helper 1, Helper 2, older Crisis, Screens, the generator. The parent tells the look fork itself.
- **Crisis builder restarted too, 19:55 UTC:** by its own account the operator typed "Carry on" in its chat. Weekly usage 88%.
- **MERGED, 19:54 UTC: batch 1 (PR 162) at c6e3ab72, on the operator's own "Yes, merge batch 1".** Main is now `62171293`, tree as predicted. The pause and the merge hold stand for everything else.
- **F315:** the Crisis builder reports that the operator typed "yep" in its chat, to "Does your yes also cover the corrected repair?" (50b938da). It counts that for F315 only. F316 and F317 each still need their own yes; F315 waits for F316 and the full checks.

### Stop notes (builders' own results)
- **CI builder.** Batch 2 `0ed02da1` (add7b68d plus f83be384 and 59d8f7aa): Tier 1 966 passed; Chromium 841, then 661 of 812, none failed; the rest, Lighthouse and help speed not run. Batch 3 now `bcec8082`: `reported()` is back, its browser proof not run. Small batch 4 1aa897c7: 2,646 unit; no Tier 1 or browser run.
- **Helper 1.** Notes-off-phones e3b0729a: ITS CHECKS ARE FINISHED, 0 failed (browsers: Chromium only), so batch 3 can stop waiting for it. The CI builder may not know: Helper 1's message to it was refused. Two-tab repair e522f25a NOT proven: 15 passed, 1 failed (Firefox, the mcsa-queue test; perhaps the test is too strict). Next-man test on main 2 of 6, stopped.
- **Helper 2.** `helper/moderator-area` ad49ad78, WIP. 4759dddd: 1,621 of 1,622 in Chromium; the one failure was the test's fault, fix 25716d0a not run. Red on newer commits: the pause-a-moderator browser test finds two "Why" boxes; one loose type too many. Migration 0234 goes in before the code.
- **Crisis builder.** `gemini/kept-request-alone` 9f9c1a19: full run stopped early (2,409 unit; WebKit x10 183 of 190 and 136 of 290, none failed), all of it to run again, so F315 with F316, and F317, are NOT ready for the operator. `gemini/request-outlives-tap` efa7571b (F318, keepalive) NOT proven: in WebKit the app's own test still fails with and without it. "Only with signal" is not yet in the operator's decisions file.
- **Older Crisis. ITS THREE BRANCHES ARE STILL ONLY ON ITS MACHINE:** 96a10378 (key change; 3,469 passed, 1 failed: the staff "Contact us" page counts 104 notes, not 103), 86bb18e4, e0181343. It won't push without the operator's own yes typed in ITS chat; the yes given to the supervisor isn't enough for it. Scan found no keys, addresses or numbers. Don't close it.
- **Full build.** `build/pro-screens` 36cd0ece (F356, F357), WIP, now running again.
- **Screens** (PR 74, comment 8127965501). S1 e4db82a1 tested, S3 84cc13d7 green, S2 c2d2c50e and S4 1bbb806b not finished. `--lk-body` 8efebd0f built, full run to do. `gemini/area-first-visit` 9a0307e1; `gemini/area-profile-settings` 5c5767ae (backup). Only on its machine: c2d2c50e, test changes the later steps already carry. S1 to S4 have about 0.5 kB between them on Home.
- **Generator.** `claude/smaller-pages` 8ac2ea24 (font test repaired, L899). Its four branches joined on c6e3ab72: 2,474 unit, 951 Tier 1, 27 of 27 audits, 1,556 Chromium passed, 0 failed. Font test still to run in Firefox and WebKit. type-ratchet: 186 (baseline 207); the 854 was its own setup. smaller-pages waits for the operator's own yes to join a batch.

## 00000000000000000000. THE PAUSE HAS ENDED FOR EVERY BUILDER, 27 Dec 2026 (wins over everything below)
**The operator, typed to the parent session and passed on by it: "continue all the sessions".** Weekly usage 86%; at 92% save and finish up, no long run after 91%, stop at 94%; the week resets at 22:00 UTC.
- **Sent a restart message (each one's own answer still to be seen):** Helper 2, the Crisis builder, older Crisis, the generator. The parent tells the look-polish fork itself.
- **Told later, on the operator's own "Yes, tell all four" in the supervisor's chat:** the CI builder, Helper 1, the full build, Screens. Batch 1's three red tests are with the first two. The operator confirmed the 94% weekly limit stands every week ("remember the limit").
- **Batches, 18:40 UTC.** Batch 1 `gemini/batch-1` c6e3ab72, read: two test repairs, nothing loosened; `slow-log-out:354` still waits for Helper 1. Batch 2 add7b68d. Batch 3 4d615ea7: its hand-settled joins are read and sound, one lost wait (L850's `reported()`) asked back; the rest not read. Small batch 4 `gemini/parked-batch-4` 1aa897c7, not read but for its last commit; Home 139.5 of 140 kB.
- **Changed for small batch 4:** Helper 2's `2da01ff8` is OUT: it carries the full build's work (hundreds of files), so it goes in with the full build's stack and that question. **F306** (0bc6f784 and 1aa897c7, the last two on batch 4) touches the help page and "Yes, let it wait" was not a merge yes: it needs its own answer, or batch 4 goes in without it.
- **F316, a real privacy fault ON MAIN (Crisis builder, 18:25 UTC; WebKit, one run each on 50b938da, 31ee55c1 and cba102d6).** His records stay on the phone for good, sealed, when all of this happens: he confirms a log-out, asks for a person on HELP during it, his sign-in has ended, the app is opened again, and somebody changes page before MCSA answers. The cut-off request is taken for "no signal" and the log-out is called off. Whether somebody not signed in can read them is NOT yet tested. Repair being written on its own; needs the operator's own yes. This explains F315's ten WebKit failures: not caused by F300, F304 or F315.
- **F316, tested further on main (18:40 UTC):** WebKit 4 of 4 and Firefox 4 of 4 fail, Chromium 4 of 4 pass. Somebody not signed in CAN open his journal, and his check-in face when MCSA can't be reached; not his messages. Phones already in this state can't be told apart safely, so they are not cleared on a guess.
- **ANSWERED, "Only with signal" (status/operator-answers.md): the same is true whenever a sign-in simply ends (12 hours) and nobody else has signed in.** F37 was built that way and says so in its limits; the device storage policy's row still reads "OPERATOR TO CONFIRM". Supervisor's recommendation: hide his private pages until he signs in again, delete nothing. The cost with no signal is being looked at.
- **D3's answers** are with Helper 2: staff moderators only, its own daily limit, hidden until "Open to it?" is on; danger to others is the clinician's question.
- **All five working builders are Helper 2, older Crisis, the generator, the Crisis builder and the look fork** (challenge screens, look only). D3 (a moderator passing a report to the on-call professional) waits for the crisis work; three questions are with the Crisis builder.
- The standing merge yes (batches 1 to 4, S1 to S4) applies again on its own terms. Still each its own yes: crisis batch 5, PRs 114, 117, 128, 153, F315 and the log-out repairs, reports-leave-distress, moderator-area, smaller-pages, the full build, the fork's newer screens.
- Two pushes still wait for the operator: older Crisis (three branches) and Screens (`gemini/area-profile-settings`). Both are only on their machines.
- **Generator's stop note (15:50 UTC):** `fonts.spec.ts:10` isn't caused by any of its branches: it passes on CI's preview server and fails on the real one, where the font check answers 304 and the test accepts only 200. `claude/smaller-pages` 3617cb4f: Home's page 29,031 to 6,239 bytes, the whole first visit 967 to 944 kB, main picture 2,115 to 1,961 ms (Lighthouse, 35 each). Its join on batch 1's older head: 26 of 27 audits; `type-ratchet` says 854 errors against 207, cause unknown (first task: is it the join or its setup). Two test joins only on its machine, no new work in them.

## 0000000000000000000. ALL SESSIONS PAUSED AGAIN, 27 Dec 2026, 15:28 UTC (wins over everything below)
**The operator, typed to the parent session and passed on by it: "pause".** Nothing restarts until the operator says so. **The new week at 22:00 UTC is not a go-ahead.** No merges while paused, even if something turns green. Main is still `cba102d6`; nothing was merged today after PR 140.

### Stop notes (15:32 UTC). Results are the builders' own unless it says "read"
- **CI builder, paused.** Batch 1 `gemini/batch-1` 9361554e (PR 162), read by the supervisor, **is NOT green**: build-audit-test passed (Home's speed check too), two tests are red and neither is log-out or help. (1) `feel-craft.spec.ts:14` in WebKit 3/3 and mobile Safari 2/3, caused by the photo repair (L893): the test looks before the app's code runs. (2) `notifs-later.spec.ts:15` in Chromium 1/3: it checks its counter before its own delayed fetch is done. Causes read, not shown by a repeat; repairs not written. Five Firefox, WebKit and Safari parts were still running. Batch 2 `gemini/parked-batch-2` 4f1c8e7f, read: no Tier 1, Chromium, Lighthouse or help-speed result yet. Batch 3 `gemini/parked-batch-3` 6c757c48, NOT read: hand-settled `MockupApp.svelte`, `wire.js`, `onboarding-part2.js`, `heavy-words.js`, `client-copy.mjs`, `first-visit-notes.test.ts`; it holds notes-off-phones before Helper 1 called it finished. Small batch 4 lacks upload-limit 42b147c2 and PR 142. **First:** the two test repairs, shown by repeats.
- **Batch 1's GitHub run at 9361554e has finished: three red tests, everything else green.** Besides the two above: `slow-log-out.spec.ts:354` in Firefox 3/3 (F279's message, another test than line 332; it calls `leftOpen()` too, so Helper 1's cause fits, NOT proven). **On resuming, before anything is joined:** Helper 1 repeats lines 332 and 354 in Firefox, with and without `helper/f279-note` 397faead, then runs mobile Safari; the proven repair then goes into batch 1 with the CI builder's two. No re-run in its place.
- **Helper 1, paused.** `helper/f279-note` 397faead: proven in Firefox (old helper 3 of 3 red, new 3 of 3 green; file 53 of 53) and WebKit (53 of 53); mobile Safari missing, about 5 minutes. `helper/two-tab-log-out` dd049bf8: built, none of its tests has run. Next-man test on main at 15:03: 2 of 2 in Firefox, Chromium and WebKit, nothing private seen or sent; one database check was wrong, is rewritten and has NOT run. Never merge: `helper/wip-join-f315` ce4298bf, `helper/wip-join-live-banner` a6bba6c3, `helper/wip-log-out-probes` d5f8fc95. **First:** f279-note in mobile Safari.
- **Helper 2, paused.** `helper/moderator-area` 4759dddd, NOT read: unit 2,803, database 1,320, 27 audits, 63 Chromium, all passed; no Firefox, WebKit or full browser set. Holds MD-24, N55, L978 to L981 (look up one man). `helper/reports-leave-distress` b7b4732d, read. **First:** D3 (escalation) on the report page.
- **Crisis builder, paused.** `gemini/kept-request-alone` 6ce66b20 (F300, F304, F315): **NOT ready.** In WebKit "nothing written is left after the clearing" fails 10 of 10 (1 check-in record, 2 messages left after 2 seconds); cause unknown. **Don't ask the operator for the F315 yes until it is settled.** `gemini/wip-f300-join` 59521a8f nothing run; `gemini/help-area` 1130131d with the full note in `docs/plan/crisis-paused-2026-12-27.md`; `gemini/form-limits` 35cfbbfa, `gemini/clinical-lead` f5d2f137, `gemini/desk-booking-error` 122a090a WIP. **First:** the ten WebKit failures, also on 31ee55c1 and main.
- **Full build, paused.** `build/pro-screens` a4411101, NOT read, WIP. The 12 failed tests: nothing of a man's stayed on the phone; one real fault repaired (My grootman said "could not load" to a signed-out man), most of the rest were out of date, one passes alone (not proven to be load). All 12 pass in Chromium and WebKit. Session notes work end to end there; no Firefox, no full run. Join it into nothing yet. **First:** the clinician's and lawyer's sheets, then the full run.
- **Generator, no answer yet.** Pushed: 42b147c2, 3617cb4f, a131a4fb, 7ee531ae, 0e987758. It was looking into `fonts.spec.ts:10`.
- **Screens, paused** (its own note: PR 74, comment 8123852800). `gemini/area-first-visit` 3cbb9c77, never built or tested as one: 11 kB less for every man (six staff screens now need signal), the real reason shown while a phone is still being cleared (L1118, 17 pages and the front page), `--lk-body` (L1119, two findings open). **S1:** one of 1,002 browser tests failed and passed alone; no speed test. **S2:** stopped part-way. **S3, S4:** not started. **ONLY ON ITS MACHINE:** the settings section where a man chooses his notifications; it asked the operator to push it to a new branch, `gemini/area-profile-settings`.
- **Older Crisis, paused** (its own note: `status/crisis-security.md`). **ALL THREE BRANCHES ONLY ON ITS MACHINE:** L942 `wip/field-key-rotation-main` 11f16fa0 (key-change exception built and tested; gate 5 not run), `claude/session-lookup-honest` 86bb18e4, L951 `wip/stuck-phone-alerts` e0181343. It asked the operator whether to push them as WIP. A lockdown stops the key tool.
- **Look polish (fork), told by the parent.** `look/polish-majita` 7bd62130 (My crew, Your week, week in check-ins); the wide browser run is owed once.

### For the operator, not while paused
- F315: their yes was for the fix before it changed; ask again when it is proven in WebKit too.
- The server's own hourly key check opens up to five staff values outside the reading limit. "That tool only" didn't cover it: ask.
- Later, each its own yes: reports-leave-distress, smaller-pages, the polish branch, moderator-area, the full build.
- **Answered since 14:50:** the look's two exceptions (yes; two-queues must check the check-in's buttons by name first), upload limit 6 MB, key-change tool (that tool only), the reminders (all nine off).

## 000000000000000000. THE PAUSE IS OVER, 27 Dec 2026, 14:50 UTC (wins over everything below)
**The operator, typed to the parent session and passed on by it: "keep building to 94% of the weekly limit".** Usage was 80% at 14:48 UTC. At 92% everybody saves and finishes up, at 94% everybody pauses; no long run after 91%.
- The standing merge yes applies again, with its limits (status/operator-answers.md).
- **Told to resume:** CI builder (batch 1 first), Helper 1, Helper 2, Screens, both Crisis sessions, the look-polish fork. **Not told: the full build** (`build/pro-screens`); the supervisor's message was blocked by its own auto mode and waits for the operator.
- **Batch 1's photo repair is read (c22f7024, 07c04447): nothing blocking.** The two changed tests let through one exact text, the photo's `fetchpriority` mark, and a new test holds that script to one address: not looser.
- The stop notes in the next section are each builder's starting point.
- **Open with the operator:** the look's two audit exceptions, the nine old reminders, the 1 MB upload limit, the key-change tool and the staff reading limit.

## 00000000000000000. ALL SESSIONS PAUSED, 27 Dec 2026, about 12:35 UTC (wins over everything below)
**The operator, typed to the parent session and passed on by it: "update and pause all sessions".** Start nothing until the operator says to carry on. **No merges while paused,** even if a batch turns green: the standing yes for batches 1 to 4 and S1 to S4 waits too.
Below is what the supervisor knew when the pause went out. The builders' own stop notes are added when they arrive; until then "last commit" is only the newest one pushed.
- **Main:** `cba102d6`, unchanged.
- **Batch 1 (draft PR 162, `3cb269b9`): red, two causes found.** (1) Home's photo: the CI builder reports it repaired (L893: the first screen no longer fades in, and theme-boot.js asks for the photo in Best experience only); 0 of 40 Lighthouse rounds over 2,500 ms, main 5 of 20. Not pushed, not read. (2) `slow-log-out.spec.ts:332` in Firefox is the test's own fault, on main too (1 of 40): `leftOpen()` replaces the app's note instead of adding to it. Helper 1 repairs it on `helper/f279-note`. First on resuming: join both, plus PR 84 `db307437` and PR 115 `3eb6eced`, test, push, read, merge when green.
- **Batches 2 (`5a84b7d4`) and 3 (`c2822567`)** were only on the CI builder's machine; asked to push them to parking branches.
- **Log-out with two Firefox tabs (real fault, on main):** clearing took 5 s to over 80 s. The operator: "Yes, repair it. Also test signing in as the next man while the first man's things are still being cleared. This is not a yes to merge." Helper 1; no results yet.
- **Covering a distressed man's post (L976, L977):** built, `helper/reports-leave-distress` `b7b4732d` (the supervisor read d46b38eb; the last commit is not read). Migration 0231 before the code. Needs its own merge question after batch 1. Next for helper 2: join it into `helper/moderator-area` `5b6a1883` and make warnings, held posts, the burst card and bans ask `mayLandOnHim`.
- **Screens:** `gemini/look-base` `b888114b`. Your profile and Learn left Home's first visit; the full build must keep that version. Size numbers and S1 to S4 commits still owed.
- **Full build:** `build/pro-screens` `8472fc9c` (topics N49, real name and council number F346, my pay N51; none read yet). Owes F299, the late "Saved on this phone" line. Merges main once, after the look changes land.
- **Look polish (fork):** `look/polish-majita` `6d616a81` (titles, A6, crew page; read). Next: huddle, goal, awards; a two-line button at 200%; a softer top edge on the crew page in the light theme.
- **Crisis builder:** nothing new heard; see the section below. **Older Crisis session:** its own note is `status/crisis-security.md` (key branch gate 4 BLOCK, fixes committed; stuck-request alerts built as L951, not gated). Its branches are local only.

### Stop notes (12:40 UTC; these win over the lines above). Confirmed paused: 6 of 9
Results are the builders' own; the supervisor has read none of this new code.
- **Helper 1, paused.** `helper/f279-note` 85e14595 (written, NOT run), `helper/two-tab-log-out` 48883a47 (written, NOT run), `helper/notes-off-phones` e3b0729a (finished; offline, first-visit, search and speed tests still to run), `helper/wip-log-out-probes` 477f86a4 (never merge). **First:** `next-man-while-clearing.spec.ts` on main in three browsers, and report it before anything else. Then f279-note.
- **Helper 2, paused.** `helper/reports-leave-distress` b7b4732d, done; Home 136,955 bytes. `helper/moderator-area` 71157cc4, WIP: L978 (warnings, held posts, bursts and bans leave the review queue's posts alone), MD-24 phone alerts, N55 (its browser test is red). Needs migrations 0231 to 0233. It copied three commits instead of a real merge, which clashed in 21 files. **First:** the N55 browser test, then the full set.
- **Full build, paused.** `build/pro-screens` 65247822, WIP. **12 browser tests failed on dfc61566, cause unknown, 7 of them about what stays on the phone after a log-out in another tab: join it into nothing until settled.** Session notes (F352, migration 0174) half built. F299 IS DONE: `build/one-hash` 6aebfbde, 0.06 kB, needs `build/draft-on-close` d9a8cb66 beside it; for batch 2. **First:** those 12 tests alone, on dfc61566 and on main. Note: PR 83, comment 8120474224.
- **Look polish (fork), paused.** 283ef6f7, all done and pushed. **First:** /crews; 0.07 kB left on Home on that branch.
- **Generator, paused.** All pushed; a local test join can be remade.
- **Screens, not confirmed.** S1 e4db82a1, S2 725cf004, S3 84cc13d7, S4 1bbb806b (same files as b888114b) and the cut 85c95351 were on its machine only at 12:35. Joined with batches 1 and 2: 138.93 of 140 kB. **For the operator before S1 to S4 go in:** two audits get an exception (token-diff: the app's own dark colours; two-queues: dragging on the check-in and Home's fire), consent buttons wait until they work, Heavy opens help, and what stays on the phone after a deletion. Note: PR 74, comment 8120226077.
- **CI builder, paused.** PR 162 is still 3cb269b9. Batch 1's next version is `gemini/parked-batch-1` 07c04447: photo repair (c22f7024, 07c04447) plus PRs 84 and 115; 138.01 kB; 2,441 unit; 386 Chromium passed when stopped. **It changes two existing checks** (`phone-mode.test.ts`, `theme-switch.test.ts` forbade the word "fetch" in theme-boot.js; now only the photo's `fetchpriority` mark is let through): the supervisor reads them, and asks the operator if they are looser. Not run: Lighthouse on the joined version, the help speed test, send-early-tap in Firefox and WebKit, Tier 1. **First:** join `helper/f279-note` once it has been run, finish those checks, then push to `gemini/batch-1`.
- **Batch 1's GitHub run at 9361554e has finished: three red tests, everything else green.** Besides the two above: `slow-log-out.spec.ts:354` in Firefox 3/3 (F279's message, another test than line 332; it calls `leftOpen()` too, so Helper 1's cause fits, NOT proven). **On resuming, before anything is joined:** Helper 1 repeats lines 332 and 354 in Firefox, with and without `helper/f279-note` 397faead, then runs mobile Safari; the proven repair then goes into batch 1 with the CI builder's two. No re-run in its place.
  Others, all on older versions of batch 1, so each needs rebuilding: `gemini/parked-batch-2` 5a84b7d4 (not built or tested, F299 not in), `gemini/parked-batch-3` 0a1c9be0, `gemini/parked-small-batch-4` 9830ecae, `gemini/parked-crisis-trial` 7fba9f42 (cherry-picks: rebuild with real merges). `gemini/parked-notes` 6a77e77f: never join.
- **Crisis builder: not confirmed.**
- **Old reminders:** nine of them, set by the Crisis and CI builders for PRs 1, 3, 4, 41, 63 (all merged) and "Carry on building", still fire daily and fail. Deleting them waits for the operator.

## 0000000000000000. Update, 27 Dec 2026, 11:50 UTC, merge rule changed 12:15 UTC (wins over the sections below where they differ)
**Main is `cba102d6`** (PR 140 merged with the operator's yes). **Batches 1 to 4 and S1 to S4 now have the operator's yes, each only once green and read by the supervisor** (exact limits in status/operator-answers.md). Every other merge stays on hold. "Read" means the supervisor read the code; results are the builders' own. No real phone was used.
- **Batch 1, draft PR 162, `3cb269b9`: 13 PRs, checks RED; the next push adds PR 84 `db307437` and PR 115 `3eb6eced`.** (1) Lighthouse: Home's photo sometimes misses the first frame and paints at 3.1 s, limit 2.5; main does it too. The CI builder repairs the race; the limit stays. (2) Firefox, slow-log-out.spec.ts:332 (F279): the phone still owed the log-out after 15 s. Unexplained; helper 1 repeats it on batch 1 and main. Changed checks to name: L886, L887, L888, L890 (Help speed test alone, easier to pass), L892.
- **Batch 2** waits for the full build's F299 late line (at most 0.4 kB); it also has F310 `813bdb57` and F314 `d792b899` (HELP label). Home's first visit is 139.16 of 140 kB: nothing may be added to it. Run size-limit AND Lighthouse locally.
- **Batch 3** also gets L817 `243e97d9`. **Small batch 4** also gets F306 `fc104618`, L970 `960eb18a`, L965/L969 `59d8f7aa`, docs/build-then-sign `4db71e53`. **Batch 5 (crisis)** is built on `gemini/deletion-order` `8ce899e5` with real merges.
- **New jobs, all with the operator's yes to build:** topics for professionals (full build); stuck-request alerts (older Crisis session, after its gate 4); the note on worries in his download (Crisis builder); staff notes off phones `helper/notes-off-phones` (helper 1).
- **Look polish:** the fork works on `look/polish-majita`; Timeout notice and Sticker picker done (`d2a68175`), crew page next.
- **Sign-off items** go in `docs/quality/signoff/items/clinician|lawyer/<screen code>.md`; the supervisor joins them into one document per profession at the end.
- **New log entries** are own files `ledger/L<number>.md`: CI L891-L899, L1000-L1089; helper 1 L1090+; helper 2 L970-L999; Screens L1100-L1199; full build L1200-L1399; Crisis L1400-L1499; fork L1500-L1599. Helper 2's migrations: 0189, 0230-0249.

## 000000000000000. Update, 27 Dec 2026, 10:45 UTC (wins over the sections below where they differ)
**New order of work: finishing screens comes first** (operator, 27 Dec, passed on by the parent session; words in status/operator-answers.md). It lifts "no new features until about 10 PRs are open". Merges, holds, tests, one yes per batch and the section 12 stops are unchanged.
- **Who:** Screens: first visit, profile, Better Man, messages, shared, Majita last. Full build: its late "Saved on this phone" fix, then professionals, grootman, admin/partners/research. Crisis builder: F310, F306, kept-request-alone, F308, the purge step back; then checks the existing help screens; then builds. Helper 2: the desk banner (L970), then moderators. Helper 1 and the CI builder: tests and batches. The fork `mcsa-supervisor-fresh-fo` polishes the look on `look/polish-majita`, working Majita screens only.
- **How:** partly built ones that need no clinician, lawyer or content first; one branch per area, no new PRs; new faults interrupt only for safety, privacy or lost data; WhatsApp and USSD last. Screens pushes `gemini/look-base` (S1 to S4 on main) to build on; it is never merged itself.
- **Start, "works" on main / best claim on any pushed branch / total:** first visit 13/17/49, Majita 48/49/60, Better Man 16/18/58, help 8/16/55, messages 25/26/35, profile 25/35/59, grootman 0/12/54, professionals 4/15/76, moderators 2/7/40, admin 1/13/58, shared 8/22/51, WhatsApp and USSD 0/0/17. All 150/230/612. The builders' own marking, not checked by the supervisor.
- **Batch 1 is draft PR 162** at `3ef95b2f` (opened with the operator's yes; merging needs its own). WebKit 1,505 and Firefox 1,514 passed; mobile Safari parts 2 and 3 running.
- **PR 140** (no personal email in the documents) at `3eec1255`: needs its own yes once green. The address stays in the git history.
- **Small batch 4 also gets** `helper/booking-own-days` `73bc6689` (L967, L968) and `helper/live-banner-test` `59d8f7aa` (L965, L969); both read; Firefox and WebKit runs with helper 1.
- **L970, Helper 2:** the desk's banner can, rarely, miss a request saved late while another is claimed in the same 5 seconds. The request is in the queue and shows on reload. Main has it too.

## 00000000000000. Update, 27 Dec 2026, 10:00 UTC (wins over the sections below where they differ)
**PR 138 (the log-out fix) is MERGED** with the operator's own yes ("Yes, merge 138", 09:55 UTC). Main is `8de74a1e`, same tree as `e303b2a5`, which had 19 of 19 checks green on its first run (7,344 browser tests). **All other merges stay on hold;** one yes per batch. "Read" means the supervisor read the code; results are the builders' own. No real phone was used.
- **`e303b2a5`** splits every browser into three CI parts (one server counted 484 sign-ups, stop at 480). Every batch carries it.
- **Batch 1, next:** local `a6e71430` = `f0496a3d` + the split; app code the same. Chromium 1,531 passed, 0 failed, 2 skipped (passed on a second run); mobile Chrome 1,513 passed, 1 failed (bookings.spec.ts:9, an app fault main has too, L967); Firefox 1,514 passed; WebKit part 1 803 passed; WebKit part 2 and mobile Safari running. The CI builder joins main, pushes `gemini/batch-1` and opens a draft PR once main's own run ends. Then its own question to the operator, crisis, consent and privacy items named separately.
- **Batch 2, local `f54faea3`:** now with F307 (`31ee55c1`, `gemini/never-the-next-mans-name`, read). Its final five-browser runs wait for the full build's fix for F299's late "Saved on this phone" line. F310 joins only if it is in time.
- **F310** (local `27eea95c`): just signed in, no signal, on a shared phone: his "I'm not safe" could be deleted unsent (main too). Needs one more cookie, `mcsa_here`, 12 hours at most. The operator allowed it in the Crisis builder's session (passed on by it: "Allow the cookie"); name it in that batch's question.
- **F306** (the "Yes, let it wait" change) is local on F307, full runs under way. **F300 with F304** stands alone: `gemini/kept-request-alone` `35ab92ac`, local; small batch 4.
- **Batch 3, local `c2822567`,** with L890: the Help speed test runs by itself. That makes the check easier to pass; tell the operator so. The limit stays 200 ms. Measured: on a busy machine main and PR 138 both go over it.
- **Small batch 4:** db-time-limits, batch-leaving `7e5726a6` (L966), same-moment-limits, rally-full-notice (not read), claude/upload-limit, look commit 91d33268 (a look change), Helper 2's `2da01ff8`, the booking fix `helper/booking-own-days` `90a41e6e` (L967, read; L968 follows). **Keep `helper/live-banner-test` `be500359` out:** the test sets its hold too early in WebKit; the app's banner is fine (8 of 8). Helper 2 repairs it.
- **Batch 5 (crisis), own question:** reading copy `gemini/crisis-join-trial` `811d9124` (never merge). `gemini/deletion-order` `1b331fd7` (F309, F311, L815, F312; read) goes on top. Deletion order: close the account, clinical records, papers, account row. Only write-limits.test.ts should still be red. F308 (names could be guessed through "I'm worried about him") is local.
- **"Save my goal" in Firefox:** the test browser loses the press, not the app (17 of 600 on a bare page, 19 of 600 on ours).
- **For the clinical lead's list:** a request goes without a name when the phone names somebody else than when he pressed (F307); 20 wrong names an hour, then a neutral answer, five more a day, then refused with the numbers (F308); a claimed worry goes back at once when its holder leaves (F311). **For the operator and the lawyer:** whether a worry somebody raised about him belongs in a man's own data file (left out for now).

## 0000000000000. Update, 27 Dec 2026, 07:40 UTC (wins over the sections below where they differ)
**Still no merges.** "Read" means the supervisor read the code; results are the builders' own. No real phone was used.
- **PR 138 is now at `4b681bb8`** (operator: "Yes, put it on"; a fast-forward). Its 14 checks started 07:31 UTC. It is a draft; merging needs its own yes, asked only when all checks pass. Then the order is: PR 138 alone, batch 1, 2, 3, 4 and later, one yes each.
- **`4b681bb8` results:** unit and Tier 1 3,268 passed; 27 audits; Chromium 1,490 and mobile Chrome 1,468, no failures; Firefox 1,465 passed, 2 failed; WebKit and mobile Safari 1,457 passed, 1 failed each. The failures: the demo rehearsal at a wrong address (9 of 9 at the right one) and one test that left Home too early (F298).
- **Tell the operator with the merge question:** tests that changed (slow-log-out lock check polls up to 10 s, was one look at 1.5 s; dm F20 waits for the page's own restart; "stays open" waits for the marker); "Allow both leftovers" in Firefox to confirm directly; the limits that wait for batch 2 (handle trace, F283, F285, F295, F299: on a slow line block and report fail, with no signal the next man sees the last man's inbox; these are on main too).
- **Batch 1: `gemini/batch-1` goes to `f0496a3d`** (adds L888, a test change; Firefox x5 100/100, WebKit and mobile Safari 40/40). Helper 1 runs it whole in Firefox, WebKit and mobile Safari; the CI builder in Chromium and mobile Chrome.
- **Batch 2, the CI builder's local join, last told `1d7cfa82`:** now also `build/batch-2-next` `e03e0078` (read), `gemini/fast-gate` `1d3174f6` (L889, read), F298's test commit `d9a8cb66` only (the rest of `build/draft-on-close` is F296, later), and `gemini/kept-after-log-out` `d5faa8df` (F289, F290, F305; read). Never F290 without F305: it lost his live request. Early checks clean; full five-browser runs still to come on the final version.
- **Batch 3 local `e5ab8523`**, early checks clean. **Batch 4:** `gemini/second-step-faults` `e7915c1f` (Tier 1 1,099 passed) never without F304 (`79be1bd0`, the tip commit only, once F305 is joined under it).
- **Known gap, with the Crisis builder, not in batches 1 or 2:** a man who has just joined and opens the app again at Help at once, with no signal: his "I'm not safe" is not kept (about 1 in 20). The numbers show every time; with F290 he is told.
- **Helper 1 looks for:** "Save my goal" in Firefox sometimes does nothing on an early press (3 of 50 on main too).
- **Helper 2's line:** `helper/pro-deletion-ends-sessions` `934bbb83` (L963), then `helper/power-cut-no-signal` `5b9395f8` (L851). Both read.
- **Screens:** told to base its local S1 trial on `4b681bb8`.

## 000000000000. Update, 27 Dec 2026, 01:30 UTC (adds to the section below)
- **A waiting "I'm not safe" request could be deleted unsent** when his sign-in had just ended (409 taken as final). True, also on main by reading. Fix F300, Crisis builder, local on top of `gemini/second-step-faults` `55f92ffa` (F293, read, nothing blocking). Only one fix goes in: the older session's caf2a623 is dropped. First in batch 4, named separately. Limit: another man signing in first still loses the request; whether it should then reach the team without a name is for the clinical lead.
- **"Held, and no answer yet"** is built (F301, local), light look only.
- **Clinical lead** becomes a server setting; queued with the Crisis builder.
- **Helper 2:** `helper/notices-in-one-step` `51b32737` (L847, L960 to L962; read, nothing blocking; full run under way) replaces second-step-fixes, second-step-tests, notice-once-tests and steady-partner-tests: join only this one. L963 next. Its ledger numbers: L960 to L969.
- **Shared list for long lists** ("how many more, and how to reach them"; messages, crews, professionals, rally "Older words") waits for the backlog.

## 00000000000. Update, 27 Dec 2026, 00:50 UTC (wins over the sections below where they differ)
**Still no merges.** PR 138 is still `0149a8b6`. Results are the builders' own.
- **Log-out version `4b681bb8`, full runs under way.** Unit and Tier 1: 3,268 passed. Firefox parts 1 and 2 of 3: 981 passed, 1 failed; WebKit part 1 of 3: 487 passed, 1 failed; that failure is demo-rehearsal.spec.ts at a wrong address, and the no-signal test after it did not run, so helper 1 (Firefox, WebKit, mobile Safari) and the CI builder (Chromium, mobile Chrome) run it properly. Late inbox: 150 of 150 clean. Helper 1's name-trace count is still to come.
- **Batch 1 candidate: local `e79da95f`** on 4b681bb8, with the corrected not-him test (clean in all five projects). help-request.js there is `19342e8c`, the right one; do NOT take it from `claude/queue-rehearsal`. Its long runs start once 4b681bb8 is clean.
- **Batches 2 and 3 and the later-PR trial still hold the unrepaired help-request.js** and must be rejoined on the final batch 1 and rerun. Batch 3's 1,497 Chromium passes do not cover the repair.
- **Crisis builder:** `gemini/second-step-faults` `6a2cf012` (F291, F292; read, nothing blocking; browser runs and audits to come); F293 (requests held by a professional who leaves go back; main has the fault) local; then a settle time in the purge; then the "Held, and no answer yet" list. All batch 4, named separately.
- **For the clinical lead:** how long a professional may leave a man unanswered before the request goes back (perhaps per tier), whether "still with him" may stop that without a limit, whether the man is told. With the security reviewer: how many closings by one account are too many (nothing watches it).
- **PR 115** `3eb6eced`: read, nothing blocking, needs its own yes.
- Commits here must use the MrsNqobiG no-reply address: `git config user.email` before each commit.

## 0000000000. Update, 27 Dec 2026, 00:05 UTC (wins over the sections below where they differ)
**Still no merges.** PR 138 is still `0149a8b6` and must not be merged as it stands. "Read" means the supervisor read the code; results are the builders' own.
- **Log-out version under test: `build/own-logout-final` `4b681bb8`.** App code same as `c3a75b9e`, read by the supervisor and the parent session, nothing blocking. It closes F284 fully: an answer to a question asked while a log-out was owed is never kept. The version before it (`db24fd19`) still let the next person read his inbox; main has the same code by reading. Full runs under way; helper 1 repeats the riskiest files and measures the handle trace.
- **Tell the operator with the PR 138 question:** two tests changed (dm.spec F20 waits for the planned restart; the lock test waits up to 10 s, was one look at 1.5 s); two tabs making the phone's first marker at once; the known limits in the ledger; and confirm directly "Allow both leftovers" (Firefox).
- **Batch 1:** repair branch `gemini/help-request-join` `9a61d2a4`. Two WebKit failures in not-him-log-out.spec.ts are faults in the test, not the app (shown by the Crisis builder, 100 + 100 clean). Its corrected lines are not on the branch yet; the repair counts as ready once they are.
- **Batch 2 also gets:** `gemini/unknown-names` `30b28bb6` after ledger-files (first commit read, the addition not read); `build/recovery-one-step` `0cdd9f00` (F297, read; name it separately, an account change); the Crisis builder's settledByQueue() and enqueue() commits (local); `build/named-late-draft` `ecda9a6f` must be rejoined on 4b681bb8.
- **Batch 4 or later:** `claude/upload-limit` `994a984b` (read); Crisis builder's `gemini/second-step-faults` on delete-keeps-help (local, F291, F292).
- **`helper/pro-fixes` `48e5020e`** (read) joins with the full build's stack. The operator said to leave its draft pull request unopened. Helper 2's ten second-step faults: `helper/second-step-tests` `b799971c`, red on purpose, never join as it is. Nos. 4 to 9 are helper 2's, 1, 3 and 10 the Crisis builder's, 2 the full build's.
- **PR 115:** the CI builder rewrites it on its own branch as one list for the clinician; nobody else pushes there. `config/lexicon.v2.json` stays as it is.

## 000000000. Update, 26 Dec 2026, 23:13 UTC (wins over the sections below where they differ)
**Still no merges.** PR 138 is still `0149a8b6` and must not be merged as it stands. "Read" means the supervisor read the code; results are the builders' own.
- **Final log-out candidate:** being joined on `build/own-logout-final`: `4fec387f` + `gemini/hint-stale-answer` `e04c7c7b` (F287, both missing cases; read by the supervisor and the parent session, nothing blocking) + F284. **F284 is a real leak, on main and 4fec387f too:** after a log-out with no signal, Messages opened with signal keeps his inbox again and the next person can read it offline. Its fix needs the owes() check in add() (message-store.ts), the import, and the empty 'out' record let through. Also to settle: slow-log-out.spec.ts:434 in Firefox (a lock still held once in 8).
- **Then:** full runs once on that exact hash, the parent's rerun, helper 1, then ask the operator about putting it on PR 138.
- **Limit to name:** no marker and no name cookie (a sign-in cut off before /signin/next): the late answer is still believed. F283 closes it and comes first among batch 2's log-out changes.
- **Batch 1:** use `gemini/help-request-join` `1807ab80`, NOT help-request.js from `claude/queue-rehearsal` `a131a4fb` (older). Reviewed twice, nothing blocking. Firefox and WebKit runs asked of helper 1. PR 138's final version uses tests/e2e/left.ts, so `claude/firefox-emptied-store` `610e2278` is not needed. Approved commits (126 and 132 too) are not changed: clashes are settled in the batch join.
- **Batch 2 also gets:** `build/named-late-draft` `bd988400` (F281 to F285, read); the queue's answer to a copy he has said isn't his (Crisis builder, own commit); a handle check on the /api/me call after a flush.
- **Batch 3 also gets:** `helper/fixed-waits` `f86601b6` (read, tests only).
- **Helper 2, read, nothing blocking, waits with the pro-supervision stack:** `pro-offers-a-time` `e72244ef`, `spam-burst-timing` `1112acba`, `look-again-tests` `9964a1c6`, `admin-access-label` `deaf9013`.
- **`claude/smaller-pages` `3617cb4f` (no PR):** security read done, nothing blocking in its code; private pages stay unpacked on purpose. Open before it joins: it checked Fly, but hosting is Render. If the host's own proxy packs private pages, that protection is lost; test on the real host, or mark private answers no-transform.

## 00000000. Update, 26 Dec 2026, 22:50 UTC (wins over the sections below where they differ)
**Still no merges.** PR 138 is still `0149a8b6` and must not be merged as it stands.
- **Log-out candidate:** `build/own-logout-final` `4fec387f` (1a39e175 plus the Crisis builder's F287). **Not final:** the parent session found two cases where the "someone was signed in" hint is still written after a log-out, so another person's "I'm not safe" can go out as the first man's: no marker on the phone yet, and a late /api/me answer. The Crisis builder fixes both on top of 4fec387f. Then: join, one full run, both reads, helper 1, then ask the operator about putting it on PR 138.
- **Handle trace:** not rare after a log-out with no signal. The operator was told and answered again: "Yes, until batch 2".
- **Batch 2 log-out work:** `build/named-late-draft` `ac9fff00` (F281, F282, F283). App code read by the supervisor, nothing blocking; tests not read line by line; the wider runs are not finished.
- **Batch 1 `ad70d07d` has a fault and must be redone:** pressing "I'm not (name)" after another tab's log-out keeps a new copy and says it is saved. `claude/queue-rehearsal` `a131a4fb` (reference only, never merge) has the fix in help-request.js; keep batch 1's line `if (run.gone) await unkeep(run);` as well. Crisis review before it counts.

## 0000000. Update, 26 Dec 2026, 22:36 UTC (wins over the sections below where they differ)
**Still no merges.** "Read" means the supervisor read the code; results are the builders' own unless GitHub CI is named.
- **PR 138 is still `0149a8b6` and must not be merged as it stands:** a slow page can save the last man's words after his log-out, and the next man can read them.
- **Its replacement is `build/own-logout-final` `1a39e175`** (F277 to F280, on 0149a8b6). Read by the supervisor. The parent session ran its store cases on it in Firefox and Chromium (the store files alone, not the whole app): nothing blocking, two rare leaks listed as limits. Its app code is closed, except for one Crisis commit: `rememberSignedIn()` in offline-queue.js, so that another person's "I'm not safe" is never kept or sent as the last man's. Not on GitHub yet.
- **Then:** the full build joins it and runs the full tests once in three browsers; the parent reads that part; helper 1 reruns. Then ask the operator to put that exact commit on PR 138, naming the limits; CI; and a separate merge question.
- **Operator:** "Yes, until batch 2" to the rare handle trace after a log-out (status/operator-answers.md). Helper 1 also passed on "Allow both leftovers" (an emptied Firefox store may keep an unused key and the phone's random number); have the operator confirm that directly with the PR 138 question.
- **Batch 2 also gets:** the sign-in gap first (session set before the name is), F281 for both named() and belongsTo(), the random number written in the same step as the "emptied" check, Home hearing the log-out too early, and the Crisis builder's enqueue() work.
- **After the Crisis commit:** /review shows only the 50 oldest distress posts and does not say when more wait (src/routes/review/+page.server.ts:27, on main too). Found by reading; the Crisis builder confirms it with a test. Do not change the order without the operator.

## 000000. Update, 26 Dec 2026, 13:41 UTC (wins over the sections below where they differ)
**Still no merges.** "Read" means the supervisor read the code; results are the builders' own unless GitHub CI is named.
- **Log-out fix:** `build/own-logout-only` `a430b16e` (PR 138) is the commit under test. Read by the supervisor and the parent session: nothing blocking. CI was still queued; helper 1 runs it too. Known narrow gap: a second tab clears the phone, one delete is slow, and he presses "I'm not safe" then; if the app closes he can still be signed in and is wrongly told nothing was deleted. The full build fixes that and two smaller points on `build/own-logout-followup`, for batch 2.
- **Batch 1:** `gemini/batch-1` `ad70d07d`, on a430b16e. All twelve approved commits are in it; hand-settled joins read, nothing blocking. Tier 1 and Chromium still running. Next: its own yes, after the log-out fix's yes.
- **Batch 2:** ledger-files `e2010021` first, then PR 146 `0e987758` with experts-search `3a578e13`, booking-lists `dbc7118b`, rally-newest `68871f57`, export-complete `d4e7bbcd`, write-limits `e3780ff6`, taken-requests `13b52ecb`, help-path-wait `5a3f0a4e`, deletion-guard `372cf7f2`, ai-test-own-post `82768aa3`, and the log-out follow-up. Name export-complete, write-limits and taken-requests separately when asking.
- **Batch 3 (planned):** db-time-limits `f1158f8d`, helper 2's `helper/batch-leaving` `d0f88e82` (replaces L830, L831, L833 to L837). missing-answers `243e97d9` only after the operator has seen its text.
- Waiting on the full build's stack: HP-32 `2e5a690e` (read), report hold `02e91353` (not read). On that stack at `5a68aea5`, helper 2 reports a failing dead-code audit and a failing "F71" test.
- Crisis builder: `gemini/delete-keeps-help` `bc291fa9` (new commits not read); its F270 to F276 are now F280 to F286.
- **Design:** the operator wants every section to have something to touch, in the spirit of the fire and the check-in, and always looking good. The prototype shows it for Rooms, a room, Learn, a lesson, You and the map. The Screens builder has the rule; it waits behind the backlog. Help and crisis stay plain.

## 00000. New way of working, 26 Dec 2026, 13:22 UTC (wins over the sections below where they differ)
**Operator, word for word: "Yes, switch"**, to "Switch to batch merging once the log-out fix is in?" **Not a merge yes:** the hold stands, and each batch gets its own yes.
Why: 60 pull requests open; all of the newest 80 unmerged branches change BUILD_LEDGER.md and 53 change MockupApp.svelte (many are stacked).
1. The log-out fix goes first, alone. Finished on the full build's side (`312b3879`, not pushed at the time of writing).
2. Then batches of 5 to 10 reviewed branches, joined on `batch/<n>` by the CI builder, full tests once on the joined commit, one question to the operator. Crisis, consent and privacy changes keep their own tests and review and are named separately. A failing branch comes out; the rest go on.
3. Batch 1 is the approved queue (103, 100, 101, 102, 122, 125, 126, 129, 130, 131, 132, 124). Batch 2: small clean fixes; the list is still to be set.
4. New ledger entries get their own file (CI builder, own branch). MockupApp.svelte is split by area only after the backlog is in: splitting now would break the open branches.
5. Backlog before new features, until about 10 pull requests are open. Then shared parts first, and whole journeys per builder.
- Newly read, nothing blocking: helper 2's `messages-while-leaving` `039b0fad` and `no-joining-while-leaving` `b098c733`; PR 146 `0e987758`; `gemini/experts-search` `cdfc5cf9` (on PR 146). `build/pro-supervision` `691cffc8`: F268, F270 to F273 not read yet.
- For the operator later: a fixed list of what experts help with, so the topic buttons can come back.

## 0000. Update, 26 Dec 2026, 12:58 UTC (wins over 000, 00 and 0 where they differ)
**Still no merges.** Limits first: "read" means the supervisor read the code; results are the builders' own unless GitHub CI is named.

### The log-out fix: d4ef4565 is NOT final
- `claude/early-press-kept` `d4ef4565` joins all the parts, but the parent session's second read found a blocker the supervisor had missed. Confirmed by reading, not yet run in a browser: after an unanswered log-out, "Try again" runs the whole log-out with no name, and every man's journal on that phone is deleted. Main does not do this.
- Two smaller ones, fixed with it: a second tab finishes the clearing and the first says "nothing was deleted" and forgets the sign-in still owed; and a confirmed log-out dropped when he asked for a person and closed the app, so his journal stays readable (finish the log-out at the next open, keep only his request).
- The full build fixes all three on `build/own-logout-only` (PR 138) on top of d4ef4565, tests first. Not pushed at the time of writing.
- Then, on the new hash: helper 1's full runs, the CI builder's trial join, the parent's second read, the supervisor's review, CI on PR 138, and one yes from the operator.
- PR 102's join: `gemini/join-102-help-request` `f8aba42f` (read, nothing blocking), to be redone on the new hash. PR 102 itself is unchanged; the new commit needs the operator's yes.
- Waiting for that hash, not pushed (Crisis builder): F270 one more try before a log-out, F271, F272, F275.

### New operator answer, word for word
- "Yes, let him reply" (to "May the other man reply to someone whose account deletion is planned?"). Until the account is gone. A yes to build, not to merge. Helper 2 builds it.

### Other work
- Draft PR 146 `1968e6e2` (every verified expert is listed): the operator asked for another builder's review; the CI builder has it. Do not merge.
- Helper 2, read, nothing blocking, browser tests not run: `helper/no-community-writes-while-leaving` `e398161e` (on 2061f0c8); `helper/share-ended-line` `36a050a5`, which replaces share-stops-on-deletion and brother-plans-stop-on-deletion in the merge order.
- Helper 2 next: replies to a leaving man; the community actions L834 left out; HP-32; PR-22; a hold on a report while a moderator reads it (MD-07, MD-08, MD-18).
- Full build `build/pro-supervision` `5a68aea5`: its review fixes (`e7b2fd0c`) are read, nothing blocking. F268, F270 and F271 there are not read yet.

## 000. Update, 26 Dec 2026, 12:35 UTC (wins over 00 and 0 where they differ)
**Still no merges.** Limits first: "read" means the supervisor read the code; results are the builders' own unless GitHub CI is named.

### The log-out fix
1. PR 138, `build/own-logout-only`, `14b7c091`: read, nothing blocking. Two CI checks red. Chromium: 1,397 passed, 1 failed, the first "I'm not safe" tap at 224 ms against 200. Phone Chrome: all 1,376 passed, then the sign-up guard failed the job (580, limit 480).
2. `gemini/log-out-help-kept` `88e6e8ff` holds part 1: read, nothing blocking.
3. `gemini/split-phone-part` `007a0d2c`, on 88e6e8ff: Chromium and phone Chrome in two CI parts. No limit changed. Read. No full CI run yet. At PR 103's join take 103's side in ci.yml.
4. `claude/early-press-kept` (screen generator) is joining all of it. That commit will be the final one: full runs by helper 1, trial join by the CI builder, second read by the parent, supervisor's review, CI, then one yes from the operator.
- Speed: helper 1 ran the tap test 15 times each on main, 14b7c091 and 88e6e8ff. Medians 64, 56 and 64 ms, slowest 88. Not slower than main; the 224 was not reproduced and its cause is unknown. Never raise the 200.

### Two cloud helpers (the operator asked for them, 26 Dec)
- **Helper 1:** runs tests for all builders; ledger L850 to L869. **Helper 2:** a second builder; L830 to L849, migrations 0180 to 0189, branches `helper/<name>`.
- Helper 2's work, all read, nothing blocking, browser tests not run: `share-stops-on-deletion` `37a17805`, `no-posts-while-leaving` `2061f0c8`, `moderators-land-on-review` `cb7af5cb` (after `gemini/never-shed-posts-signin` `ec257524`), `brother-plans-stop-on-deletion` `11304751`.

### Operator answers, 26 Dec, word for word
- "Yes, crew brothers too" (goal-sharing answers also cover a plan shared with a crew brother).
- "Keep heavy words" (from a refused post, until a person has read them; lawyer has not seen it).
- "Keep private messages" (they keep working while a deletion is planned; other community actions are refused, 16 Dec no. 5).
- "Longest waiting first" (professionals' urgent list). "The clinical lead" (supervises the professionals; not named).
- "yep" (typed to the parent session): when a shared plan ends, the other man sees a neutral line with no reason. Helper 2 builds it.

### Other branches, read, nothing blocking
`gemini/staff-refusals` `03a714a3` (at the join `/staff/huddle` needs its own requireStaff), `gemini/missing-answers` `243e97d9`, `gemini/free-scans` `693c7dc4`, `gemini/data-mode-render` `e6b2da36`, `build/pro-supervision` `bc0d6047`. `gemini/db-time-limits` `f1158f8d`: Tier 1 half and Chromium still running. crisis-path passes in Firefox and WebKit on taken-requests, booking-lists, rally-newest, write-limits and help-path-wait. `gemini/crisis-first-install` `30e643cc`: all checks passed.
- Not pushed yet (Crisis builder): alerts for a deleted man's request stop after one round and one backup round; "Let it complete" at log-out.

## 00. Update, 26 Dec 2026, 11:35 UTC (wins over section 0 where they differ)
**Building goes on. No merges** until the log-out fault (L795) is fixed, reviewed and the operator has said yes to it. Limits first: "read" below means the supervisor read the code; test results are the builders' own reports unless GitHub CI is named. Nothing has been tried on a real cheap phone.

- **Operator, word for word:** "Resume only the log-out fix. Give it to the full build, and keep all merges on hold until it's fixed, reviewed and I've said yes." "Let them keep going" (the other builders). "Always continue with other things while waiting FOR ANYTHING". The supervisor also supports the full build and Screens sessions while idle. None of these is a merge yes.

### The log-out fix: three parts, one pull request
1. `build/own-logout-only` (full build, draft PR 138), `7499ec40`: NOT final. Two home page gaps still to be pushed: Home stays open after the man's session ends in another tab, and `still()` in `private-store.js` can keep the old man's place while the `mcsa_named` cookie is there. It was also asked to merge `gemini/signup-room` `8660f560` first: CI's one failure on `7499ec40` (mobile Safari, `slow-log-out.spec.ts:106`) was the tests' own sign-up limit (429). That test must pass on mobile Safari on the final commit.
2. `gemini/log-out-help-kept` (F261, Crisis builder) `39e0c270`: read, nothing blocking. Firefox, WebKit and phone runs open.
3. `claude/early-press-kept` (L805, screen generator) `479196e2`: joins after the final commit.
- **Then:** the supervisor names the final commit; the builders join and test all three; the parent session gives a second read; one question to the operator. Recommended: ONE pull request, merged before the queue. The queued ones then need updating (ledger clashes) and the operator's yes again, because their commits change.
- **Tell the operator plainly:** a help request that hasn't been sent is lost if he closes the app or leaves Help before signal is back after a log-out (he is told). `claude/earlier-logout` is not to be merged.

### After the log-out fix
- The approved queue in section 0, same order and commits. In PR 102's clash in `MockupApp.svelte` keep BOTH halves (the request watch and `holdLogOut()`).
- Recommended next: the crisis pieces, before the full build's newer branches (32 files clash). Stack: crisis-worried-screens, crisis-desk, crisis-follow-ups, crisis-number-checks, crisis-grootman-handoff, crisis-net, `gemini/crisis-review-fixes` (`4a7697d5`). All read. They need main merged in once, and the operator's yes.

### Finished or nearly, each needs the operator's own yes
- `gemini/crisis-first-install` `30e643cc` (F239): read; Tier 1 938 passed, five browser setups passed; the 27 audits still to re-run on that commit, then ask.
- `gemini/taken-requests` `13b52ecb` (L812, the expert desk showed only the first 20 requests held): read; Tier 1 926 passed; browser files next.
- `gemini/booking-lists` `dbc7118b`, `gemini/rally-newest` `68871f57`, `gemini/write-limits` `e3780ff6`, `gemini/help-path-wait` `5a3f0a4e`, `gemini/deletion-guard` `372cf7f2`: read, nothing blocking; some runs open.
- `gemini/export-complete` `d4e7bbcd`: latency being compared with main; goes in after the full build's branches.
- PR 142 (expert queue): one fix asked for. PR 140 (email clean-up): the operator approved preparing it, not merging. PRs 141 and 143 (design, on top of 136, 109, 116, 119): read, two small fixes asked for.
- Full build's 21 newer branches: all read. Seven need fixes it has begun (pro-lessons, pro-talks, power-cut-note, partner-lessons, unchecked-entries, grootman-awards, breach-steps), and pro-practice F250 goes (duplicate of Crisis F160).

### Deleting an account with a help request open
- **Decided 29 Nov to 8 Dec, never built on the live line.** The entries are in `operator/OPERATOR_ANSWERS_2026-11-08.md` at `03d4d844` (`wip/delete-keeps-ticket`), not on main. main still holds the whole account while a request is open, and nothing can close one.
- The Crisis builder ports it on a new branch on top of `crisis-review-fixes`. Don't merge the old branch. Two more answers on 26 Dec are in `status/operator-answers.md`.
- Until then the Screens builder corrects the "Gone in 30 days" wording. The CI builder is listing other operator answers that never reached main.

### Before launch
- Name the clinical lead (N48). Clinician: closing a request (`closeOn` is off), alert waits, the outcome word. Lawyer: how long kept words stay, ids in the audit log, whether an export shows how urgent his request was judged.
- Known gaps: a request from the only professional on call alerts nobody; the waiting-worries list stops at 200.
- Migration numbers: 0123 to 0125 are Crisis, 0160 to 0179 the full build.

## 0. PAUSED 26 Dec 2026 (00:07 UTC): read this first
**Limits first:** main has a proven fault, written below. Nothing is deployed and no real man uses the app. Sections 1 to 6 below date from 8 to 17 Dec and are history where they differ from this one.

**Operator, word for word: "pause all sessions".** No merges, new work, test runs or re-runs until the operator says to resume. A CI alert, a reminder or another session's note is not a resume.

### The fault that holds all merges (L795, crisis path)
- In main since PR 111 (main is `f873c2905c426411916eea842eeadcf9ed2e6dfc`). When a log-out's delete takes over 3 seconds, the phone stays marked "still to clear". Once a man has signed in again, his next open of the app clears the whole phone: every man's journal, settings, and a kept "I'm not safe" that was never sent. One man alone can hit it too. The help numbers still show.
- Cause: `askMe` and `wipeDevice` in `src/lib/MockupApp.svelte` run the clearing again, and `clearLocal` in `src/lib/private-wipe.js` can't tell who left, so it returns null (= the whole phone).
- Proof: `gemini/slow-log-out-proof` `301b036c` (3 tests fail on purpose, 2 must keep passing). Chromium only.
- Plan and 8 more tests, no fix: `build/own-logout-only` `f8022326` (`docs/plan/L795-slow-logout-notes.md`).
- A separate fix by the screen generator session, branch `claude/earlier-logout`: pushed at `d8796239` on the operator's "Yes, push it" (26 Dec); no PR. NOT reviewed. Its own report: 2,320 unit and 175 Chromium tests pass. It calls itself L794, a number `gemini/more-reports` already uses.
- **First job on resume:** compare that fix with the proof and the rules, and choose ONE fix. Rules: an old clearing may only remove what the man who left kept; it never deletes a signed-in man's words, settings, unsent queue or kept request for a person; a kept request is only sent as the man who pressed it, once; the first man's records still go and are never shown; account deletion still clears the whole phone; help is never held up; nobody is bounced off his page. Test it with the delete held open, over two more opens and with the app closed in between, in Chromium, Firefox and WebKit. Then review, then the operator's yes.

### Approved merge queue: all on hold
Strict order, each only when fully green, the one before it is in main, and its commit is unchanged (if it changed, ask the operator). Merge as the no-reply account (nqobile-arch), not UchiG. Nobody pushes to these.
1. 103 `01a68f8daa6365c9b7377daffeae3da9d1d43fb6`
2. 100 `e230495732ff00ec761e1ea46227a310b04e1955` (its one re-run is used; Firefox 2/3 passed)
3. 101 `a9c190ee6e6fb53dece4eef4dc42704c40c94edb`
4. 102 `4f49eae3a6c068da4f4034aafc71b577ce205e60` (red on L795; don't re-run)
5. 122 `477ed40fafd4181740b124e22e8bdcc837a43f3f` (red: `tests/tier1/crews.test.ts:82`, a fixed pause; one re-run allowed, not used)
6. 125 `3253e8070cb8c8041d47c5854e4a996f40f02e95`
7. 126 `e30c55aca7d580e38cab9d53ab456eed5cd139cc`
8. 129 `fd48dec62ccdd2ab4d9c19d876f6c230206df06a`
9. 130 `a7e46558872d3d4b9ebef48c7e587eac86eda0d1`
10. 131 `fcd36d70e40671e748fd6400241101b35744c954`
11. 132, now `205d2ba8208ef6101969d7c81f103cdf8687b408`: operator chose "After PR 131". It clashes with the queue in BUILD_LEDGER.md, so it needs an update and the operator's yes to the new commit.
12. 124, now `6f39514e7fd2eb45a700aae0881ce5e983b7a3aa`: operator: "Yes, merge 124 after 132, once it's updated and its checks are green."

After those: 84, 91, 74 (after fixes and a re-review), then the full build's 18 through 83. Each needs the latest main and every check green. The L795 fix's place is not decided: the supervisor recommends it goes first, which would mean new commits for the queue, so ask the operator.
**No yes confirmed with the supervisor yet:** 128 (`0a571573`; the full build says the operator approved it there), 108, 109, 110, 114, 116, 118, 119, 120, 123 and every branch below.

### Where each builder stopped
- **Integration & CI (confirmed stopped).** Done, reviewed with nothing blocking, no PR: `gemini/ci-gate-names` `ff259e08`, `gemini/fixed-waits` `78b25f0a`, `gemini/more-reports` `14043ccc`. Unfinished: `gemini/mutation-clean-db` `21cebffd` (ten scores to measure; review `gemini/audit-queue-score` `ee63b81e` with it), `gemini/store-gone-checks` `dfc82abe` (rework after 132), `gemini/signup-room` `8660f560` (old, unreviewed).
- **Screens (confirmed stopped).** `gemini/first-visit-lighter` `0fa855d8` (full run stopped partway), `gemini/offline-page-true` `4ac6d440` (no browser tests), `gemini/fire-rest` `6a57dc14` (untested since main went in), `gemini/delete-keeps-box` `9c3076a1` (full run passed), `gemini/screens-batch-4-backup` `06d25b00` (for PR 74). PR 108 is at `4c37dc36` and needs a re-review. Only on its machine: main merged into 109, 116, 118, 119, 120 and 123 (can be redone).
- **Full build (confirmed stopped).** `build/breach-steps` `1d88e672`, `build/numbers-page` `7acbea15` and `build/grootman-heavy` `ff7239fd` are done (known failure F71 only); `build/power-cuts` `37b21ce0` has had no full run. Count: 200 of 612 working, before power-cuts. Next free: ledger F244, migration 0154. On resume it was to fix L795 first.
- **Crisis & security (told to stop; no confirmation when this was written).** `gemini/crisis-first-install` `9cda97b6` (F239, the help card on a first visit): the last commit is WIP, not run, and `slow-network.spec.ts` still needs its import. Not reviewed by the supervisor.
- **Screen generator (told to stop; its queue reminder is deleted).** Owns 126, 132 and `claude/earlier-logout`.
- **Supervisor.** Only on the operator's laptop: `docs/calls-plan` `306f67f4` and `docs/ussd-callback-plan` `0111dc63`. The approved look is on `design/fire-brief` `753560fe`.

## 1. History, 8 to 17 Dec (section 0 wins)
- **17 Dec: six free quality tools added** (operator 16 Dec: "Yes, all six"): size-limit, Knip, Lighthouse CI, Unlighthouse, Trivy, Dependabot, on branch `build/quality-tools` (599fe43, pushed 17 Dec on the operator's yes, not merged). Found: home and /access load slower than the bar (hero photo appears only after the app's code runs: a design fix is open); cross-spawn CRITICAL fixed by an override; SvelteKit HIGH (CVE-2026-128120) accepted until 31 Jan 2027 because the app uses no remote functions (guard test); 32 unused exports listed for cleanup. Ledger entry K2.
- **15 Dec: new 612-list screens get their own page; states stay inside their screen** (operator-answers 15 Dec). Skeletons from `tools/gemini/scaffold.mjs` (branch `tools/scaffold`) say `// STUB <code>` and 404 outside demo builds: replace both files, write the test, set the status with evidence. Branches pushed, none merged: `build/ui-kit`, `tools/screens-612-tracker`, `tools/scaffold`.
- **13 Dec: UI kit approved and built** (operator-answers 13 Dec): `src/lib/look/kit/` on branch `build/ui-kit` (e647704, not merged). Every new screen uses it through `$lib/look/kit/index.js`; never import bits-ui/superforms directly; never on help/crisis. Gemini's download (Downloads/MCSA-Gemini-all, 7 files) was re-packed with the kit and the READ-FIRST "The kit" section.
- **12 Dec: six screen decisions made** (A13, A4, A5, A25, E5, A16; see operator-answers 12 Dec). Scope reminder: the build is the **612-entry** list (handoff/docs/claude/MCSA_Screens_List_v1.md), not only the 40 mock-up screens; a 612 tracker is being set up.
- **Gemini is working in the browser (10 Dec)** from a zip (`MCSA-for-Gemini.zip`, built from `claude/journeys-dec1` @ 24fe6fc + kb/vault + the three WIP diffs). It can't push. The operator saves Gemini's changed files in `C:/Users/nqobi/Projects/MCSA-v2/gemini-handback/` (git-ignored; README there), plus `NEXT-AGENT-update.md`. **Claude, when you resume:** (1) lay those files over a fresh worktree of 24fe6fc; (2) review every change line by line against CLAUDE.md and the operator's bars (crisis numbers, consent wording, plain help screens, security, invented facts); (3) run audit:all, vitest, e2e and the quality gate; (4) commit only what passes, on a new branch, and tell the operator what was kept and what was rejected. Never merge Gemini's work unreviewed.
- **Crisis and security, 8 Dec evening: PAUSED** per the operator ("pause all the builds and prepare for gemini to take over until tomorrow"). Handover in `status/crisis-security.md`: L402 unit on `wip/delete-keeps-ticket` @ `03d4d84` — all 57 gate-7 findings fixed or answered, gate 8 pre-gate nearly done, gate 8 NOT run, branch NOT gated. Its three wip branches are pushed to origin as ungated WIP (user's yes, 8 Dec): never merge them. Gate-7 journal saved: `audits/gates/l402-gate7-rerun-2026-12-08.md`.
- **CLAUDE BUILDS PAUSED (8 Dec, evening); GEMINI TAKES OVER UNTIL TOMORROW (9 Dec).** Operator, word for word: "pause all the builds and prepare for gemini to take over until tomorrow". The three Claude cloud workstreams were told to stop cleanly, push their work branches to origin as **un-gated WIP**, and write handover notes in their `status/*.md`. Check each status file says "handover" before you rely on it; if a branch isn't on origin yet, that work isn't reachable.
- **Your first job, Gemini:** read the three status files, then ask the operator what to work on. Good candidates, in the build order: (1) Crisis's gate-7 re-run fixes on `wip/delete-keeps-ticket` (17 blockers; the operator's answers are in operator-answers.md, 8 Dec); (2) Integration's next infra gaps; (3) Screens' next mock-up screen. Don't merge anything into a build branch, and run the repo's own checks (`npm run audit:all`, `npx vitest run`, e2e) before you call anything done.
- **Bars that apply to everything** (8 Dec): nothing below peak mastery by today's standards, in UI/UX, graphic design, psychology, backend, security, system safety, network, full-stack and technology. All stand together. See §3.
- **Waiting on the operator:** the "App experience" consent line still says "Remember your rooms and your streak." (streaks were removed 17 Oct, so it's untrue; changing it makes a new consent version, an operator + lawyer call); the Render free-tier answer (done: `docs/deploy/render-setup.md` §1a on the WIP branch; nothing is created on Render without a yes). The SECURITY.md contact is answered (hoezit@mcsa.space); the file is not written yet.
- Where each workstream stopped and what's next: `status/crisis-security.md`, `status/screens-look.md`, `status/integration-ci.md` (this branch). Read those three before doing anything.
- Every operator decision, word for word and dated: `status/operator-answers.md`. Later entries win.
- **Integration and CI, 8 Dec (HANDOVER written):** un-gated WIP `claude/busy-archimedes-a2ljpi` @ `940ccbf` (Render setup, free-tier render.yaml, DATA_MODE sign-up gate, address probe, migration-number check). NOT gated; `build/evidence` stays @ `937dc0d`. Next step: re-gate L930e+L933+L934. See `status/integration-ci.md`.
- **Screens and look, 8 Dec (HANDOVER written):** `claude/journeys-dec1` @ `24fe6fc`, pushed and green. 32 of 40 screens fully working (U9 A17 Saved, U10 D1 Room health, U11 A15 Member profile, U12 A2b explainer). Un-gated WIP: `wip/a16-search-u13` (one failing unit test, the fix is named in the status file). Audit (design, psychology, technology): PARTIAL, method only, at `docs/design/design-psych-audit-2026-12-08.md`. Next step and the don'ts: `status/screens-look.md`.

## 2. The rules you must follow
1. **The constitution is `CLAUDE.md` at the repo root** (build branches, not this vault branch). Despite the name, it applies to every agent. Its [LOCKED] items are never changed. Its §12 stop points are hard stops: deployment, paid or cloud resources, new dependencies, crisis numbers, anything that weakens a LOCKED item. Those need the operator's yes.
2. Operator decisions in `operator/OPERATOR_DECISIONS_2026-10-19.md` (build branches) beat CLAUDE.md where they differ.
3. **Never invent facts:** no phone numbers, organisations, laws or statistics unless they're copied from `/docs` or given by the operator. Never type a helpline number; import it from `docs/extracted/crisis-lines.json`.
4. **No AI or ML anywhere on the crisis path.** The help card works offline, with JavaScript off, and stays under 50 KB.
5. Lead every report with limitations: what's stubbed, unverified or weaker than it looks.

## 3. Operator working preferences (copied from the Claude supervisor's private memory, which you can't read)
- **Build order (6 Dec, word for word):** "finish the foundations then the mock up screens then we finish the directory stuff the we do screens then harden". Foundations means crisis path, sign-in and identity, the data stores, and consent. The crisis path gets first call on usage and merges.
- **Zero defects, keep the loop, go faster:** every unit runs the full regression. A shortfall must be proven unavoidable, not assumed.
- **Pre-gate score ≥ 91** before any full quality gate: Stryker mutation and coverage ≥ 91%, Semgrep, types, axe and audits clean. A score under 91 must be proven unavoidable.
- **The full 9-lens quality gate** (`.claude/workflows` / skill `quality-gate`) runs on crisis, consent and security units. Other units get tests, checks and one reviewer.
- **Bring solutions, not problems:** each problem comes with the expert method and one recommended fix. State limits plainly.
- **Build it and mark it for the professional.** Don't ask the operator about wording. Build it and tag it `⟦CLINICIAN-UNSIGNED⟧`, `⟦UNREVIEWED⟧`, LAWYER, and so on. §12 stops still ask.
- **Backend, security, safety, network, full-stack (8 Dec):** "peak mastery by today's standards" in all five. Measured against named standards (OWASP ASVS 5.0, STRIDE, NIST SSDF/SLSA, STPA/FMEA). Crisis audits, ranks the gaps and shows the operator before big rework.
- **EVERYTHING (8 Dec):** "only peak mastery, by today's standards of technology in its entirety". "Nothing else" means nothing below peak mastery; every bar below still stands.
- **Graphic design + psychology (8 Dec):** "only peak mastery in graphic design and human psychology across all screens and nothing else". Named practice (Gestalt, cognitive load, SAMHSA trauma-informed, SDT, COGA); no dark patterns; crisis screens stay plain.
- **EVERYTHING (8 Dec):** "only peak mastery, by today's standards of technology in its entirety". "Nothing else" means nothing below peak mastery; every bar below still stands.
- **Graphic design + psychology (8 Dec):** "only peak mastery, by today's standards in graphic design and human psychology across all screens". Trauma-informed, no dark patterns, men's help-seeking framing; help/crisis stay plain.
- **Design:** "expensive without being expensive", with "peak mastery" on every screen. Rich motion and sound only in Best experience mode, and sound is opt-in. Help and crisis screens stay plain.
- **Hosting: Render, Frankfurt** (6 Dec). Synthetic data only until a lawyer signs off the POPIA s72 cross-border transfer. Creating any Render resource is a §12.2 stop.
- Plain, short English to the operator. Relay operator decisions word for word, and mark your own reading as yours.

## 4. How the work is organised
| Workstream | Owns | Status file |
|---|---|---|
| Crisis and security | crisis path, sign-in, stores, consent, privacy branch `wip/privacy-wipe-together` | `status/crisis-security.md` |
| Screens and look | consent screens, design units on `claude/journeys-dec1`, Better Man content | `status/screens-look.md` |
| Integration and CI | merges, pushes, CI (`.github/workflows`), the graph | `status/integration-ci.md` |

- **Merge order:** foundations units first (Crisis, including the privacy branch), then Screens. Only Integration merges.
- Unit loop, lock rule and tools: `docs/mcsa-workflow-v2.md`. Handoffs per workstream: `handoffs/*.md`.
- Code graph: `graph/graph.json` (see README.md for the graphify commands).
- Research for Better Man (coping content, clinician-unsigned): `docs/research/better-man-research-2026-12-06.md` and `…-gaps-2026-12-06.md`. Item 6 (sleep) goes under Courses; the rest go under Better Man.

## 5. Open questions waiting on the operator (ask these when resuming)
1. ~~Crisis, deletion branch~~ ANSWERED 8 Dec ("Accept all four"): see status/operator-answers.md. Crisis is fixing the gate-7 findings on the combined privacy + deletion branch.
1a. **Crisis, sign-in during a started purge:** built as "refused like a wrong passphrase" (the option text the operator picked in the Crisis session). The supervisor's relay adds "sign-in says the account is being deleted" and "cancel on sign-in" — confirm which you want.
1b. ~~Crisis, handover push~~ ANSWERED 8 Dec ("Push as WIP"): pushed, ungated, no merge.
2. **Integration, L917:** record and push now, or show the numbers in place (plus ticket replay) first? See `status/integration-ci.md`.
3. **Integration, re-gate 11:** a CDN in front passing X-MCSA-App? Rolling deploys? (Written for Fly; hosting is now Render.)
4. ~~Consent screen, "What each one means"~~ ANSWERED 8 Dec ("plain explainer with an expansion option in a button leading to the full notice"); built as U12 (`24fe6fc`). The labels are still COPY-UNREVIEWED and LAWYER-UNSIGNED.
2a. **Integration, Render free tier:** it runs a synthetic demo at $0, but a first visit while asleep shows a 1-minute loading page with no numbers, and the database expires every 30 days. Accept, take the $7.25/month fix, or add the proposed free static-site crisis card? (render-setup §1a.) Also: write the Frankfurt decision into OPERATOR_DECISIONS.
5. Not answered yet: the callback feature idea (dial or star-code for a callback, for men without data). Should Crisis write a design-only spec?
7. **Screens and look:** A13 map (location or design), A4 demo posts mixed with real ones, A5 feeling pick (health data, consent): each needs an operator decision before it can be fully real. E5, D3 and A25 are left to Crisis.
6. ~~Screens and look, U7~~ ANSWERED 8 Dec ("Roll it out"); done as U8. Still open: review the copy 'Sounds' / 'A soft tap when your reaction or message goes through. Best experience only.'

## 6. What a non-Claude agent can't reach, and what to use instead
- **The live board** (a claude.ai artifact) can't be reached from other tools. This vault (`status/`, this file) holds the same truth.
- **Claude cloud sessions** can't be messaged by you. Hand work over through this vault: write it in the workstream's status file, or here.
- **Claude's private memory** is copied in §3 above.

## 7. How to write to this vault
Work in a throwaway worktree off `origin/kb/vault`, change only files under `status/`, `handoffs/` or `docs/`, commit, then `git push origin HEAD:kb/vault`. Never push code branches unless you're doing Integration's job with the operator's go. **When you stop, update §1 and §5 of this file**, so the next agent can carry on.

6. (8 Dec) SECURITY.md contact address: the operator said they will give one; not yet given.
7. (8 Dec) Render free tier: Integration checking whether it can run the app; the operator wants free if possible.
