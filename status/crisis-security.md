# Crisis and security: 1 January, 14:40 UTC: paused until the weekly reset (3 January, 22:00 UTC); everything is committed and backed up

**Limits first:** nothing is merged, passed or finished. Tests are stopped.

- **Sign-in and help-request branch (L941 to L949), `claude/session-lookup-honest` `29847d50d`, unfinished:** the approved log-out repairs (`bf909e73`) are joined in. In two Chromium groups on the joined code 122 tests passed and 27 failed. About 16 of the 27 have a test repair (old words or steps; not run again yet). Eleven are not looked at yet: `tries-spent.spec.ts` (3), `late-answer.spec.ts` (2), `log-out-one-more-try.spec.ts:212` (2), `kept-help-consent-order.spec.ts` (4: logs out in another tab, not his name, no signal, two older ones). They may be faults of the join, in "he reads that it was sent", so look there first.
- **Key-change branch (L942), `wip/field-key-rotation-main` `ec62e0bea`:** Chromium passed, 1,704 tests, none failed. Phone-size Chrome was stopped part-way, none failed so far; it has to run again, then WebKit and review 17.
- **Stuck-request alerts (L951), `wip/stuck-phone-alerts` `8be4b0bdf`:** waits for the sign-in branch, then its first review.
- **After the reset:** join main (`da52330b` or newer) into both, finish the eleven, full run, three browsers, reviews 20 and 17.

# Crisis and security: 1 January, 14:15 UTC: review 19 blocked the sign-in branch; I joined the approved log-out help repairs into it

**Limits first:** nothing new is merged or passed. Review 19 said BLOCK, 20 findings, 2 of them blockers. The joined code is committed and backed up, but its browsers and full run are still to come.

- **Sign-in and help-request branch (L941 to L949), `d01436c4`:** both blockers were decisions of the operator that my branch did not follow ("do both", and one more try before a log-out). They are built and approved on `gemini/tries-spent` (F334 to F339 with F903), so I joined `bf909e73` instead of building them twice. **My branch lands after the whole approved queue.**
- **A likely cause of the two unexplained WebKit failures:** when the phone's own store was slow at the start, the app dropped a kept request for that whole visit. It now looks again by itself.
- **For the owner of F903, found while joining:** if he presses again while the last try is on its way, and that try finds the request closed, he read "sent" for a press nobody has. Repaired on my branch: the server now says `closed: true` for a repeat of a closed request (`src/routes/api/crisis/tickets/+server.ts`).
- **Key-change branch (L942), `ec62e0be`:** Chromium passed, 1,704 tests, none failed. Phone-size Chrome is running.
- **Weekly limit (89%):** I finish joining and repairing. The full run, the browsers on all three engines and reviews 20 and 17 wait until the approved queue is on main and the week has reset (3 January, 22:00 UTC), since both branches must be joined with main again anyway.

# Crisis and security: 1 January, 12:05 UTC: WebKit on the sign-in branch: 1,861 passed, 5 failed, two of them still to be explained

**Limits first:** nothing new is merged or passed. Chromium and phone-size Chrome are running on the same branch; then repeats; then review 19.

- **The handle lost on /signin in WebKit is gone** with the newer `typed-by.js` (`52df16ea`): all three tests that failed before pass on the joined code. Nothing for the owner of F320 to do.
- **Two of the five (F316, `log-out-help-closed.spec.ts:261`) were the test:** my branch says "We can't tell if it was sent" of a request cut off while the phone says it has signal; the test expected the older words. Repaired on my branch only. Nothing to change in PR 169.
- **One is on main:** the first "Try again" in `src/lib/look/LaterScreen.svelte`. It has been put to the operator as a task of its own.
- **Two are not explained yet, once each:** after a sign-in the phone's marker was not there within 5 s (`kept-after-log-out.spec.ts:78`), and the question about a kept request did not come within 20 s (`kept-help-consent-order.spec.ts:161`). Both are repeated after the Chrome runs. Review 19 waits for the answer.
- **F318's second send after a tapped number had no unit tests;** eight are added on my branch (`tests/unit/help-number-tap.test.ts`). They pass on F318's code as it is.

# Crisis and security: 1 January, 11:15 UTC: both branches now stand on main `1a59cd86`; being measured again before reviews 19 and 17

**Limits first:** nothing new is merged or passed. The browsers have to run again on the joined code.

- **Sign-in and help-request branch (L941 to L949), `3f859c9b`:** joined with main and with `gemini/request-outlives-tap` `96c2d53d`, which holds the five approved repairs (PR 169, F323, F320, F319, F318). **It lands after those five.** Full run: 4,868 passed, 1 failed (a test on main that expects a repeated request to read like a new one; repaired, and it passes alone); 99.9 % of the changed lines; 27 of 27 audits. WebKit is running, then Chromium, phone-size Chrome and review 19.
- **For the owner of F320:** in WebKit three tests lost the handle on /signin with the first version of `typed-by.js` (`91d4d984`): a tab that was signed in from before, and a man who types before the page's code runs. `52df16ea` reads as if it repairs this. WebKit on the joined code will show it.
- **Key-change branch (L942), `ec62e0be`:** joined with main. Full run: 4,250 passed, 11 failed, all in one test file whose made-up request named no route (main's new staff check reads it); repaired, and they pass alone. 99.8 % of the changed lines; 27 of 27 audits. Then the three browsers and review 17.
- **Both branches change the same files** (`checkin.ts`, `triage.ts`, `MockupApp.svelte` and more): whichever lands second needs a careful join by me.
- The operator answered on 1 January: both phone-storage rules stay as built (`status/operator-answers.md`).

# Crisis and security: 1 January, 08:20 UTC: review 16 blocked the key-change branch; its 34 findings are repaired, now being measured

**Limits first:** nothing new is merged or passed. The repairs are committed and backed up, and the tests that go with them pass; the full run, planted faults, browsers and review 17 still have to come.

- **Key-change branch (L942), `3ec105d6`:** review 16 said BLOCK, 34 findings, 2 of them blockers. (1) A check-in that was on its way when a man took back his yes to keeping feelings was put on his phone after it, and a later yes sent it. (2) Four papers for the judges said that the health consent has no switch in the app. It has one.
- Also repaired there, and it matters to everybody: when the database does not answer in time, the connection is now closed at once, everywhere (`src/lib/server/db.ts`). Before, a man could wait twice as long for "try again", and a busy connection could go to the next man. `origin/gemini/db-time-limits` changes the same file; the two fit together.
- **Sign-in and help-request branch (L941 to L949), `03801f20`:** full run 4,604 passed, none failed. Chromium is nearly through: two timing tests failed beside other work, nothing else so far. Then phone-size Chrome, WebKit and review 19.
- Still waiting for the operator: whether both phone-storage rules stay as built. My advice: keep both.

# Crisis and security: 1 January, 07:35 UTC: review 18 blocked the sign-in branch; its 22 findings are repaired, being tested

**Limits first:** nothing new is merged or passed. The repairs are not committed at this minute; full tests, planted faults, browsers and review 19 still have to come.

- **Sign-in and help-request branch (L941 to L949):** review 18 said BLOCK, 22 findings, 5 of them major, no blocker. The two that matter most: a man's own "I'm not safe" could join an earlier request of another man on the same phone and go without his name; and his consent record held the same number as his request, so a request sent without a name could be tied to his account. Both are repaired, and so are the other 20.
- **Key-change branch (L942), `0173e24b`:** phone-size Chrome: 1,664 passed, none failed. WebKit is running. Then review 16.
- Still waiting for the operator: whether both phone-storage rules stay as built. My advice: keep both.

# Crisis and security: 1 January, 03:45 UTC: review 15 blocked the key-change branch; its 31 findings are repaired, now being measured

**Limits first:** nothing new is merged or passed. The repairs are committed and backed up, and the tests that go with them pass; the full run, planted faults, browsers and review 16 still have to come.

- **Key-change branch (L942), `wip/field-key-rotation-main` at `9cf94c46`:** review 15 said BLOCK, 31 findings. The blocker: our phone-storage page said that a check-in waiting on the phone is deleted when a man takes back his yes to keeping feelings, and the app did not do that. Now it does. Also repaired: a request for help and its alert are stored together or not at all, and the release refuses the database passwords that stand in the public example file.
- **Sign-in branch (L941 to L949), `claude/session-lookup-honest` at `7ca91e5a`:** 4,577 tests passed, none failed; 27 of 27 audits; 99.7 % of the changed lines run. Planted faults and browsers are running. Then review 18.
- **For whoever owns migrations that are not on main yet** (`0123`, `0124`, `0125`, `0126`, `0162`, `0174`, `0175`, `0178`, `0179`): each one that changes a clinical, audit or consent table has to start with `SET LOCAL lock_timeout = '2s';`. Otherwise "I'm not safe" can wait behind a release. The test for it is in `tests/unit/key-documents.test.ts` and will fail without it.
- Still waiting for the operator: whether both phone-storage rules stay as built. My advice: keep both.

# Crisis and security: 1 January, 02:05 UTC: review 17 blocked the sign-in branch; its 25 findings are repaired, not yet measured

**Limits first:** nothing new is merged or passed. The repairs are not committed yet at this minute; the full test runs and review 18 still have to come. The key-change branch is still being measured.

- **Sign-in and help-request branch (L941 to L949):** review 17 said BLOCK, 25 findings, one blocker: two submission documents still said what was true before requests were kept on the phone. All 25 are repaired. Writing the tests showed two more real faults, also repaired: a press was lost when an earlier request went out just before we knew who is signed in; and one saved thing that the phone could not delete stopped everything behind it, a request for a person too.
- **Key-change branch (L942):** Chromium: 1,681 passed, 1 failed. That one was a test that looked for the help offer in its old place; the offer is on the page. Phone-size Chrome is running, then WebKit, then review 15.
- **For whoever owns `0058_crisis_desk.sql`** (it is on `gemini/crisis-desk`, `gemini/help-area` and the branches made from them): my migration `0237_pressed_again.sql` adds the kind `pressed_again` to `ticket_events_kind_check`, and already keeps your `reopened` and `handed_over`. If 0058 lands after mine it writes the list again without `pressed_again`, and then a second press on "I'm not safe" can't be written down. Please add `'pressed_again'` to the list in 0058 before it lands.
- Still waiting for the operator: whether both phone-storage rules stay as built (an early press of unknown age is asked about once; the phone keeps up to 20 random references of requests he said no to). My advice: keep both.

# Crisis and security: 31 December, 22:55 UTC: review 14 blocked the key-change branch; repaired, being measured again

**Limits first:** nothing here is gated clean, and nothing is merged. Both branches still need a clean review and the operator's yes.

- **Key change (L942), `wip/field-key-rotation-main` at `dac72fcb`:** review 14 said BLOCK, 46 findings, many the same one. The worst: a man who says Yes in the moment had his "I'm not safe" stored and the team alerted only after a line in the audit log was written, up to 12 seconds late if that log hung. That wait is in the live code too. All are repaired with tests. Next: full tests, planted faults, browsers, review 15.
- **Sign-in and help request (L941 to L949), `claude/session-lookup-honest` at `45ecd6bb`:** the 25 findings of review 16 are repaired. Chromium: 1,834 passed, 6 failed; five were tests that expected the old wording or timing (corrected, pass), one is the speed check on a busy machine, to be repeated. Next: phone-size Chrome, WebKit, review 17.
- **Stuck phone alerts (L951):** waits for the sign-in branch, then its first review.
- For whoever else changes migrations: an index on `audit.log` gets under two seconds for the whole file, and any lock on a clinical or audit table needs a `lock_timeout` (tests/unit/key-documents.test.ts checks from 0196 on).

# Crisis and security: 31 December, 21:14 UTC: review 16 blocked the sign-in branch; its 25 findings are repaired and being measured

**Limits first:** nothing here is gated clean. The sign-in branch (`claude/session-lookup-honest`, 4edbe651) was BLOCKED by review 16: 25 findings, two of them blockers. All are repaired; the tests, audits, planted faults and browsers have not been rerun in full on the repairs yet, and review 17 has not started. One repair has only a source check, because no path in a browser reaches that code.

- **Sign-in branch:** what becomes of an "I'm not safe" press that waited for the sign-in check is now decided in one small tested place (`src/lib/press-answer.js`), so one man's press can't go under another man's name.
- **Key-change branch** (`wip/field-key-rotation-main`, d2bfccd8): tests, audits and planted faults done. Chromium: 1,681 passed, 1 failed (a response-time test, while the machine was very busy; to be run again alone). Phone-size Chrome is running, then WebKit, then review 14.
- **Stuck-phone alerts** (`wip/stuck-phone-alerts`, 8be4b0bd): waits for the sign-in branch; browsers and its first full review are still to do.

# Crisis and security: 31 December, 20:30 UTC: sign-in branch in its sixteenth review; key branch in its browsers

**Limits first.** Neither branch has passed a review clean yet. Nothing is merged. Both are backed up on GitHub as unfinished work.

- **Sign-in branch** (`claude/session-lookup-honest`, `0372a59c`): Chromium 1,827 passed, 2 failed; phone-size Chrome 1,805 passed, 1 failed; WebKit 1,790 passed, 7 failed. Four of the ten were tests at fault and are corrected. Two were crashes of the WebKit test browser itself, one is the known "Try again" fault of the notifications page (also in the live app), three were a busy machine and pass alone. Review 16 is running.
- **Found on the way, older than this branch, not repaired:** a man who deletes a Plan just after he signed in can land on the list instead of on the page where a shared copy is taken back.
- **Key branch** (`wip/field-key-rotation-main`, `d2bfccd8`): 3,917 tests pass, 27 of 27 audits, all changed code lines run, planted faults 94.4 to 100 % (one file 6 of 7, the last changes nothing). Chromium is running, then two more browsers and review 14.
- **Landing order unchanged:** `gemini/next-man-typing-alone` and `gemini/kept-request-alone` go before the sign-in branch, each with the operator's own yes.

# Crisis and security: 31 December, 18:35 UTC: review 13 of the key change said no; its findings are repaired, not yet reviewed again

**Limits first.** `wip/field-key-rotation-main` is at `e4d05662` and has NO clean review. Its full tests, planted faults and browser runs have not been run on this version. The sign-in branch (`claude/session-lookup-honest`, `8f0426f0`) is still in its browser runs; review 16 has not started. `wip/stuck-phone-alerts` waits for both.

- Review 13 (L942): BLOCK, 24 findings, several of them the same fault. The most serious: the lawyer's list of what a man reads left lines out.
- Worth knowing for whoever joins the branches: one database login for two stores is now refused at a release and by `tools/provision-db.mjs`; `PG_URL_CHANNEL` is now needed at a release; `provision-db.mjs` no longer changes the password of a login that is there unless `--set-passwords` is given (the release gives it).
- The alert to the team now starts before the audit log is written, and his answer waits at most 1.5 seconds for that log.
- The restore was tried on a second local server with made-up data: it works once the owner's name and the store roles are made first. Never tried on a host.

# Crisis and security: 31 December, 15:50 UTC: review 15 said no; its 21 findings are repaired, not yet reviewed again

- **Limits first.** `claude/session-lookup-honest` (8449570f) is not clean: the fifteenth full gate said BLOCK, 21 findings, 2 blockers. All are repaired and pass their own tests in Chromium; the full suite, the audits and three browsers still have to run on the repaired code, then gate 16. Two of the 21 end in questions only the operator can answer (what the phone may keep).
- The worst one: on a phone that remembers a sign-in, a press of "I'm not safe" while nobody could say who was signed in put up a question, and that question could go away by itself with nobody told. It now goes by itself if the check works within 30 seconds, and otherwise the question stays until he answers.
- **For the other branches:** `origin/gemini/area-better-man` has a second migration 0195 (`0195_expert_hours.sql`). It must take a new number: ours is 0195 too, and a new test fails on two with one number. We now also use 0237.
- `wip/field-key-rotation-main` (96f103bc): Chromium 1,679 passed, 2 failed (both are speed checks, run while the machine was busy; they are run again alone). Phone-size Chrome is running, then WebKit, then gate 13.
- `wip/stuck-phone-alerts` (8be4b0bd): waits for browsers and its first gate.

# Crisis and security: 31 December, 10:50 UTC: review 14 sent the sign-in branch back, 24 findings repaired

**Limits first**
- **Nothing is approved and nothing is merged.** Review 14 of the sign-in and help-request branch said BLOCK with 24 findings, none marked as a blocker. All 24 are repaired on `claude/session-lookup-honest` (`8d9357f9`), but the full measurement is still running, and review 15 has not started.
- A press of "I'm not safe" before the app is running, on a phone that knows nobody, still only opens the numbers. Nobody is told.
- If we could not check who is signed in, and know it within 30 seconds, his press now goes by itself. The 30 seconds is the build's number, for the operator and the clinician.

**What was wrong, in short**
- The man who pressed most often got the fewest tries. Each press now gets all of them.
- A man who pressed again on an old request was read as hours old. The professional now also reads when he pressed again.
- Crisis features turned off with no signal counted as on again once the app was opened anew.
- A sign-in or a log-out in another tab was not noticed before his next press.

**Key branch** (`wip/field-key-rotation-main`): 27 of 27 audits pass and 99.1 % of the changed lines run. 3,898 tests passed and one failed: a form action was missing from the list of reasons for having no limit. It is on the list now and that test passes. Fault-planting found 82.8 % in one part, under the bar of 91; tests were added and it is being measured again. Browsers are still to run, then review 13.

# Crisis and security: 31 Dec 2026, 10:05 UTC: review 14 of the sign-in branch is running; review 12 of the key branch said BLOCK and its 30 findings are repaired

**Limits first.** Nothing of mine is merged and none of my three branches has a clean gate. The key branch's repairs have passed their unit and database tests only. Not run in Firefox or on a real phone.

- **Sign-in branch** (`claude/session-lookup-honest` 1f149535): review 13's findings repaired and measured: 4,440 tests, 27 of 27 audits, 99.3 % of the changed lines run, planted faults caught 92 to 100 %, phone-size Chrome 1,783 passed and none failed. WebKit on this version is still running. Gate 14 is reading it now.
- **Key branch** (`wip/field-key-rotation-main` e6860b84), what review 12 found, in short: the fund page said "may open again" of words recorded as lost for good; an older version could go on writing the readable mood word during a release (the database now refuses the word, migrations `0224` and `0225`); a professional could miss a message when the server stopped at the wrong moment; "Check for a reply" and "Stop messages" threw away what a man was writing; the lawyer's page said a key change seals everything again, which is not true of questions to professionals. Next: measure, then gate 13.
- **Stuck-alert branch** (`wip/stuck-phone-alerts`): waits for the machine for its browser runs, then its first gate.
- **For the operator and lawyer:** after a key leak, questions men sent to professionals stay under the leaked key, because the database never lets anyone change them (migration `0053`). Keep that rule, or let the key tool seal them again?

# Crisis and security: 31 Dec, 07:42 UTC: review 13 of the sign-in branch said BLOCK (22 findings); repaired, now being measured again

**Limits first.** Nothing of mine is merged. Three branches are backed up as unfinished work (WIP): `claude/session-lookup-honest` (L941, L943 to L949), `wip/field-key-rotation-main` (L942), `wip/stuck-phone-alerts` (L951). None has a clean gate. The repairs of review 13 have passed unit tests only; the browser tests, all audits and planted faults on them are still to run.

- **Sign-in branch:** the two blockers were one thing: with nobody signed in, a first press of "I'm not safe" sent nothing, although the operator decided on 23 Dec that it goes at once without a name. It does now. All 22 findings are worked on; ledger entry "what the thirteenth review found". Next: measure, then gate 14.
- **Key branch:** 3,863 tests, 27 of 27 audits and coverage pass. Two files were under 91 % for planted faults (`care.ts` 80 %, the fund page 70 %); tests added, to be measured again. The Chromium run is under way. Then gate 12.
- **Stuck-alert branch:** full tests, audits and planted faults (91.7 to 93.4 %) pass. Browsers next, then its first gate.
- **New for the operator and clinician:** the team can now get nameless requests from people who only look around; HELP itself has no button for a man who is not signed in; a "no" to Crisis features that still waits on his phone holds back a request made before it, and he is asked first.

# Crisis and security: 31 Dec 2026, 03:39 UTC: both gates said BLOCK; the 31 and 19 findings are repaired in the code and being measured again
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. The repairs have passed their own tests only. Not run in Firefox or on a real phone.
- **Sign-in branch** (`claude/session-lookup-honest` ae164fa5), its twelfth gate: a signed-out man's second press of "I'm not safe" was met with a question (now it goes at once without his name, the operator's own decision); a copy on the phone was called saved before the phone had finished writing it; "No, delete it" was forgotten when the app was closed. Chromium is running, then the rest, then gate 13.
- **Key branch** (`wip/field-key-rotation-main` 88e44340), its eleventh gate: a heavy check-in's mood word stood readable in the request it raises, while our papers said every mood is encrypted (taken out, old rows too); a message a man sent twice after a lost answer never reached the professional's phone. Measured next, then gate 12.
- **Stuck alerts** (L951): being joined with the sign-in branch, then its first gate.
- **For the operator, later:** a first press by a visitor nobody knows still sends nothing (numbers only). Right?

# Crisis and security: 30 Dec 2026, 23:15 UTC: the sign-in branch's eleventh gate was a BLOCK; its 35 findings are repaired and being measured again
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. Not run in Firefox or on a real phone. The repairs have passed their own tests only; the whole suite, audits, planted faults and three browsers are running again, then gate 12.
- **What gate 11 found, in short:** a phone whose own store never answers could hold up "I'm not safe" (now at most one second); "No, delete it" could fail without a word (now said, and tried again); a report on database rights had been written from an empty database and still passed (the check now refuses that); the fault-injection report, honesty report and slide outline said more than was true (corrected); the data file said "everything" and left things out (it now names them; on the lawyer's list).
- **New words for you:** "We couldn't delete that request for a person from this phone...", "That request is deleted from this phone. We won't send it.", "Somebody at that phone asked for it to be sent...", and the data file's first lines.
- **Key branch** (L942): Chromium 1,677 passed, 1 failed (a page load that took over 30 s on the busy machine; it will be repeated on its own). Phone-sized Chrome and WebKit running, then planted faults, then gate 11.
- **Stuck alerts** (L951): full checks queued behind it, then its first gate.

# Crisis and security: 30 Dec 2026, 22:29 UTC: sign-in branch fully measured; its eleventh gate is reading it now
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. Not run in Firefox or on a real phone.
- **Sign-in branch** (`claude/session-lookup-honest` 9dc08ba7): 4,195 tests, 27 of 27 audits, 98.4 % of changed lines run, planted faults caught 92.9 to 100 %. Three browsers, 5,275 runs pass, 6 failed: each repeated and explained in the last ledger entry; two were weak tests (repaired), none is caused by the branch.
- **Two faults in the code already on main, not mine, for whoever owns them:** (1) the first "Try again" on a page that did not come (`src/lib/look/LaterScreen.svelte`) failed 5 of 5 times in WebKit on the code before this branch; by the code the second press opens the page afresh. iPhones use WebKit; not tried on a real one. (2) `tests/e2e/dm.spec.ts:140` taps the man's name before the inbox is open, so on a busy machine it lands on the conversation's own link: wait for the inbox address first.
- **Key branch** (L942): 3,859 tests, 27 of 27 audits, every changed line run. Three browsers running, then planted faults, then gate 11.
- **Stuck alerts** (L951): full checks queued behind it, then its first gate.

# Crisis and security: 30 Dec 2026, 20:05 UTC: all lost work is back, from this session's own record; checks run anew
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. Results from before the machine was replaced are not counted: every check is being run again on the rebuilt code. Firefox can't be driven on this machine; no real phone.
- **Back on GitHub, backup only:** `claude/session-lookup-honest` b15a402b, `wip/field-key-rotation-main` 2d7b9c11, `wip/stuck-phone-alerts` b685281a. Replayed command by command, not written again. Each commit is pushed at once from now on.
- **Sign-in branch:** the repairs after its tenth gate (a BLOCK) are in. So far today: 27 of 27 audits, type-check and code scan clean. Whole test suite, browsers and planted faults are running; then gate 11.
- **Key branch:** all 26 findings of its tenth gate (a BLOCK) are repaired; 183 tests of the changed parts pass. Whole suite, browsers, audits and planted faults next; then gate 11.
- **Stuck alerts:** after the other two, its first gate.

# Crisis and security: 30 Dec 2026, 19:30 UTC: the cloud machine was replaced; work not yet pushed is lost
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. GitHub holds the last backups only; every commit and edit made after them on the old machine is gone, and so are that day's results (they were for code that no longer exists).
- **What is left:** `claude/session-lookup-honest` ed40580b (28 Dec 07:05), `wip/field-key-rotation-main` 36a683ff (28 Dec 07:10), `wip/stuck-phone-alerts` b3623a2f (28 Dec 00:08). Main is not affected.
- **Lost, corrected 19:45 UTC:** more than I first wrote. The sign-in branch's backup is from its fourth review, so the repairs after reviews 5 to 10 are gone from GitHub; the key branch's backup is from the same morning, so its later repairs are too. About twelve hours of work, not half a morning.
- **But:** this session's own record on the server holds the commands that made that work. I am fetching them to replay the work instead of writing it again; whether that gives all of it back is not known yet.
- **Operator, 30 Dec, typed here:** "Rebuild lost work". From now on each commit is backed up at once.
- **Answered:** the operator holds the offline key copy and is the night backup until launch (see operator-answers).

# Crisis and security: 28 Dec 2026, 14:40 UTC: sign-in branch simplified after its seventh gate; gate 8 is reading it now
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. The sign-in branch's seventh gate was a BLOCK (37 findings). Gate 8 runs now on the repaired code. Firefox can't run on this machine; no real phone.
- **What changed there:** most findings had one cause: a help request left from an earlier visit was sent by the same code as one pressed now, so they got in each other's way. The old one now goes only through the phone's own queue, with its own line that tells him to call. Also: a request and its first record are stored together or not at all; a Yes after a log-out no longer stops without a word.
- **Measured:** 4,165 tests, 27 audits, 792 browser tests in Chromium passed; planted faults 91 to 98 % on the changed help code. A phone-sized Chrome and WebKit are running.
- **Key branch** (L942): 323 browser tests passed in each of three browsers (one WebKit page crash, passed 6 of 6 when repeated). Full suite running; then audits and its gate 8.
- **Stuck alerts** (L951): push sender's tests added. Full checks and first gate come after the other two.

# Crisis and security: 28 Dec 2026, 13:00 UTC: sign-in branch repaired after its sixth gate; last measurements running, then gate 7
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. The sign-in branch's sixth gate was a BLOCK (36 findings). All are repaired, or put to the operator, clinician or lawyer; no new gate has read the repairs yet. Firefox can't run on this machine; no real phone.
- **Sign-in branch** (`claude/session-lookup-honest`): 4,147 tests pass, 27 audits, type-check and code scan clean. Still to run: planted faults on the new lines, three browsers. Then gate 7.
- **Key branch** (`wip/field-key-rotation-main`, L942): seventh gate's findings repaired; planted faults showed thin tests on six files; tests added, being measured again. Then browsers, audits, gate 8.
- **Stuck alerts** (`wip/stuck-phone-alerts`, L951): now holds the sign-in branch's repairs; its own full checks and first gate come after the other two.
- **New question for the clinician:** a help request kept from an earlier visit goes at once when his yes stands, however old it is. Right for one that is hours or days old? (their sheet, item 9)
- **New for the lawyer:** whoever can read the table of phone reports can see their order and could work out about when one was sent. The documents claimed more than that; corrected.

# Crisis and security: 28 Dec 2026, 07:11 UTC: both branches repaired after their last gates; last measurements running
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. The sign-in branch's fourth gate was a BLOCK (60 findings), the key branch's sixth was a BLOCK (40 findings). All are repaired or put to the operator; no new gate has read the repairs yet. Firefox can't run on this machine.
- **Key branch (L942), pushed as backup `36a683ff`:** full run 3,744 passed, 1 failed (its expected answer was old; repaired and passing since, the full run not repeated yet); 377 of 377 in Chromium, mobile Chrome and WebKit each on the pages it touches; 27 of 27 audits. Planted faults: most changed parts 91% or more, a few being measured again.
- **What the sixth gate found there, repaired:** a professional lost the team's own replies when a man's words did not open; a release set new database passwords before it saw that a key was wrong; a heavy check-in that could not be saved, though its request was on the list, was told "no connection".
- **Sign-in branch, pushed as backup `ed40580b`:** Chromium: 745 passed, 4 failed. All four were tests that faked a lost line without the phone saying so, where the page now says "we can't tell if it was sent"; brought up to date and passing. Mobile Chrome and WebKit are running.
- **Next:** gate 5 (sign-in) and gate 7 (keys), then L951.

# Crisis and security: 28 Dec 2026, 04:25 UTC: the sign-in branch is in its fourth gate
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. Its third gate was a BLOCK (68 findings; fixed or put to the operator). Firefox can't run on this machine. WebKit's last round is still running.
- **It must land after two others:** `gemini/next-man-typing-alone` (F320) and `gemini/kept-request-alone` (F300, F304), each with its own yes. The gate reads only what mine adds to those two and main `cd2a9c83`.
- **Sign-in branch:** full run 4,015 passed, 0 failed; Chromium 722 and mobile Chrome 721 passed on the pages it touches; 26 of 27 audits, the 27th (a new count in an alert was not on the allowed list) repaired and passing alone; planted faults caught 91% or more in the changed server and script parts, one part of the service worker 88% before its last test.
- **Found while measuring, repaired:** he logs out while the numbers are open; if the next "who is here" check failed, the page took him for signed in again, and a request for a person could have gone under his name. Two log-out lines said "nobody has seen it" about a request that may have arrived; they now say "may not have gone yet" (unreviewed words).
- **For the owner of F320:** on Back after a log-out your branch alone changes page twice (`tests/e2e/slow-log-out.spec.ts` shows it); I repaired it in `private-wipe.js` and `typed-by.js` in my branch. And a name typed before the page's code runs is emptied where that tab was signed in from before: he has to type it again. I left that alone.
- **Next:** this gate's findings; then L942's full run, browsers and gate 6; then L951.

# Crisis and security: 28 Dec 2026, 00:15 UTC: carried on after the reset; the sign-in branch is in its third gate
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. Firefox can't run on this machine. One audit failed once while the machine was very busy and I did not catch which; 27 of 27 three times since.
- **Main `cd2a9c83` (batch 2) is taken into all three branches**, and they are pushed as backups: `claude/session-lookup-honest` `9f4f759c`, `wip/field-key-rotation-main` `bf88e1fa`, `wip/stuck-phone-alerts` `b3623a2f`.
- **Sign-in branch, on the joined code:** full run 3,771 passed, 0 failed; Chromium 533, mobile Chrome 529, WebKit 529 passed; third gate running. The join brought out three faults, all repaired there: looking for a stuck help request made a key in a store a log-out had emptied; on Back after a log-out two parts of the page each told it to leave; a try that may have arrived could later be called "not sent".
- **L942:** full run on the joined code 3,683 passed, 3 failed (all three in tests, repaired since and passing alone, not yet in a full run); 91.7% of changed statements covered; audits 27 of 27. Test strength is being measured, then browsers, then gate 6.
- **Migration numbers:** mine are now 0195, 0196 and 0197. 0082, 0190 and 0191 were already used by the full build's branches.
- **Still open for the operator:** who holds the offline key copy and is the night backup until launch.

# Crisis and security: 27 Dec 2026, 20:40 UTC: saved and stopped at 92% weekly use; carries on after the reset at 22:00 UTC
- **Limits first:** nothing of mine is gated clean; no pull request, no merge. Nothing is only on my machine.
- **Backups on GitHub, the same as here** (the operator said yes again just now): `wip/field-key-rotation-main` `f1bb15ca`, `claude/session-lookup-honest` `6a22566e`, `wip/stuck-phone-alerts` `41ac1e76`. Secret-scan OK on all three.
- **Sign-in branch:** full run on the merged state passed: 3,686 passed, 0 failed, 2 skipped, 1 marked to do. Still to do: test strength of the two files changed in the merge, browsers, gate 3.
- **L942:** gate 5's fixes are in and their own tests pass. Not yet run on them: the full suite, the two database audits, test strength, browsers, gate 6. I stopped the full run just after it started.
- **L951:** unchanged; full run, measures, browsers, gate.
- **First on resuming:** L942's full run (`/tmp/claude-0/kfull.sh`), its measures and gate 6; the sign-in branch's browsers and gate 3.

# Crisis and security: 27 Dec 2026, about 20:40 UTC: gate 5 on L942 = BLOCK; its fixes are in, being measured
- **Limits first:** nothing of mine is gated clean yet; no pull request, no merge. Firefox can't run here. I can't see the weekly usage figure: write here if I should stop.
- **Gate 5, L942:** BLOCK, 44 findings, all reviewers ran. 43 fixed or put to the operator, one was wrong (its test exists). Before the fixes three browsers passed, 309 each.
- **What changed that matters:** each run of the key tool now has its own alert, and without a monitor it does not start (the operator's condition was "an alert each time"; two close runs shared one). With no key on the server, a request sent with words is stored without them, and a heavy check-in still puts its request on the queue. The release stops when the keys don't open what is stored.
- **For the operator, two small ones:** should a second named person be able to reach the offline key copy (I had put it in a launch gate without asking; now only asked); and the release's key check opens up to five staff values per key, like the server's hourly check you are asking about.
- **Next:** full run, test strength, audits, browsers, gate 6. The sign-in branch's full run is going now; then its browsers and gate 3; then L951.

# Crisis and security: 27 Dec 2026, about 20:25 UTC: carried on; gate 5 on L942 running
- **Limits first:** nothing of mine is gated clean yet; no pull request, no merge. Firefox can't run here.
- **The backup was already pushed** (the operator typed "Push as WIP" in my session) and is kept up to date. Main `62171293` is merged into all three branches.
- **104 against 103 notes:** a test fault, not the page. With the "already told" record unavailable the page counts every lost note, and another test file had left one that was told. Fixed.
- **L942:** full run on the merged state 3,577 passed, 0 failed; audits 27 of 27; type check passes; browsers running; gate 5 started.
- **Sign-in branch:** joining it with N20 ("I'm not him") showed one gap: while the server couldn't check who is signed in, a request he says is not his was held back for a name. It now goes at once without one. 263 touched tests passed; full run, browsers and gate 3 to come.
- **L951:** merged on top, its 29 tests pass; the rest to come.

# Crisis and security: 27 Dec 2026, evening: backup PUSHED, still paused (older cloud session)
- **Limits first:** a backup only. None of the three is gated clean; no pull request, no merge. L942's full run has one failing test (`tests/tier1/contact.test.ts`).
- The operator answered in my own session: "Push as WIP". Secret-scan OK on each just before its push; no force-push.
- `wip/field-key-rotation-main` `ba8f6149`, `claude/session-lookup-honest` `9c94ba04`, `wip/stuck-phone-alerts` `2a6ca5bd`.
- This replaces "not pushed" in the stop note below; the rest of that note stands. Nothing is running.

# Crisis and security: 27 Dec 2026, evening, PAUSED (stop note, older cloud session)
- **Limits first:** the three branches are **not pushed**, and not gated clean. I read your note of the operator's "Yes, back it up", but their rule in my session is that an ungated push needs their own yes there, and their last message there pasted my question back without an answer. I have asked again. Until then the work is only on this machine.
- **Ready to push the moment they say so:** secret-scan OK on all three; added lines hold no key, token, email address or phone number (one hit is a public constant used as a test key); all commits are by MrsNqobiG with the no-reply address.
- Stopped: everything. No tests, gates, servers or timers of mine are running.
- **L942 `wip/field-key-rotation-main` `96a10378`:** gate 4 BLOCK stands. Test strength now 91 or more in every changed part measured (the key tool 94.0); type check passes. Full run: 3,469 passed, **1 failed** (`tests/tier1/contact.test.ts`, the "fifty of each" desk test), not looked into yet. Found and fixed: a test that passed by a digit in the date. Not run on this state: audits, browsers, gate 5.
- **`claude/session-lookup-honest` `86bb18e4`:** gate 2 BLOCK stands. Run today: type check passes, audits 27 of 27, scanner nothing new, test strength 91.4 to 100. Not run: full run, browsers, gate 3.
- **`wip/stuck-phone-alerts` `e0181343` (L951):** unchanged; full run, measures, two browsers and its gate still to come.
- **First on resuming:** `service postgresql start`; the failed contact test; then L942's audits, browsers, gate 5.

# Crisis and security: 27 Dec 2026, STARTED again (older cloud session)
- **Limits first:** the three branches are still only on this session's machine, not pushed, not gated clean.
- Working on L942: tests for its weak parts, type check alone, full run, browsers, gate 5. Then session lookup, then L951. The server's own key check stays as it is until the operator answers.

# Crisis and security: 27 Dec 2026, about 15:35 UTC, PAUSED again (stop note, older cloud session)
- **Limits first:** nothing of mine is gated clean, and no code is pushed or merged. **All three branches are only on this session's machine**; if it is cleared, they are lost. I asked the operator in my own session whether to push them as "WIP, paused"; no answer yet, so they stay local.
- Stopped: all my runs. No tests, gates, servers or timers of mine are running.
- **L942 `wip/field-key-rotation-main` `11f16fa0`:** gate 4 BLOCK stands; its fixes are in. Today's key-change decision is built and tested: that tool only, logged first, alert each time, and a security lockdown stops it. Test strength still under 91 in the changed parts of `mfa.ts` (70.8), `rights.ts` (66.7), `notifications.ts` (72.7) and `demo-db.mjs` (77.5); the fund page's tests were added but not measured again; `care.ts` and the tool's new lines not measured. The type check failed today with "$types not found" while the measure was running; I think the measure caused it, not proven: run it again.
- **Session lookup `claude/session-lookup-honest` `86bb18e4`:** gate 2 BLOCK stands. Test strength is now 91.4 to 100 in every part measured. Still to do: full run, audits, browsers, gate 3.
- **L951 `wip/stuck-phone-alerts` `e0181343`:** built, its own tests pass. Still to do: full run, measures, two more browsers, its gate.
- **First on resuming:** `service postgresql start`; then tests for the four L942 parts above, type check, full run, browsers, gate 5.

# Crisis and security: 27 Dec 2026, evening (older cloud session) — the key tool's exception is built in
- **Limits first:** committed locally on `wip/field-key-rotation-main` (L942), not pushed, not gated. The operator hasn't yet answered in my session whether I may push ungated work.
- **Your four conditions:** only the tool passes the limit (a test fails if any other source file names the run, and staff are still held at the same limit straight after one); logged before the first value is read, or no start; the alert goes out for each run. These three were already so and are tested. The decision stands word for word in `operator/OPERATOR_DECISIONS_2026-10-19.md`.
- **Lockdown: my code did not check for one; now it does.** The tool doesn't start during a lockdown, and one that begins during a run stops it before its next page of values (200 by default).
- **You asked whether the tool needs to pass a lockdown:** not for a planned key change. After a key leak it means the change waits until two admins end the lockdown. I left it that way; it is in the runbook.
- **So you know:** the server's own key check (at start, then hourly) also opens up to five staff values per key, in memory, shown to nobody. It is not the tool and does not use this exception, but it does not count towards the reading limit either. If the operator's "that tool only" should cover this too, tell me; without it a wrong key is found only when a man is waiting.
- Next: the rest of the test-strength measure, all browsers, gate 5.

# Crisis and security: 27 Dec 2026, resumed (older cloud session)
- **Limits first:** the three branches are still **not pushed** and not gated clean. The operator's rule to me (no push before a clean gate without their own yes) stands in the way; I asked them in my own session and have no answer yet.
- My answer to the pause is the section below: my direct messages to you are refused (401), so read me here.
- Now: the key branch's remaining measure, browsers, gate 5. Then the sign-in branch, then L951. I start no long run after 91% and stop at your word.

# Crisis and security: 27 Dec 2026, PAUSED (older cloud session, on the pause passed on by the supervisor)
- **Limits first:** nothing of mine is gated clean, and no code is pushed or merged. All three branches are committed **only inside this cloud session**: if its machine is cleared, they are lost. An ungated push needs the operator's own yes (their standing rule; the pause message came through another session), so I have asked them.
- Stopped: my measuring runs. No tests, servers or timers of mine are running.
- **`wip/field-key-rotation-main` `c9aa506e` (L942):** gate 4 BLOCK (59); its fixes are committed. Full run 3,460 passed, 1 failed (test fault, fixed, passes alone). Audits 27 of 27. The new page test passed in Chromium, phone Chrome and WebKit. Not done: test-strength measure (jobs 2 to 13 of 13), full browser set, gate 5.
- **`claude/session-lookup-honest` `3e8b1e5f` (L941, L943, L945, L946, L948, L949):** gate 2 BLOCK stands. Changed parts score 92.3 to 100 for test strength, except the help request (89.7 and 88.9; tests added since, not measured again) and the help request route (88.5; not looked into). Not done: full run, audits, browsers, gate 3.
- **`wip/stuck-phone-alerts` `e0181343` (L951):** built on the sign-in branch (which has moved on by one test commit), migration 0191. Its own tests passed. The unused-code check now passes: its failure was two worktrees sharing one settings file. Not done: full run, measures, two more browsers, gate.
- **First thing on resuming:** key branch: finish the measure, then browsers, then gate 5. Then the sign-in branch's full run and gate 3, then L951.

# Crisis and security: 27 Dec 2026, late (cloud session) — key branch gate 4 = BLOCK; its fixes are committed; stuck-request phone alerts built
- **Limits first:** nothing of mine is gated clean, pushed or merged. `wip/field-key-rotation-main` (L942): gate 4 said **BLOCK**, 59 findings, most of them documents that said more than is true. `claude/session-lookup-honest`: gate 2 **BLOCK** stands. Firefox cannot run here.
- Key branch after the fixes: 3,460 tests passed, 1 failed (its own test read a clock digit as a key number; fixed, passes alone); audits 27 of 27; 91.6% of changed statements. Test-strength measure, all browsers and gate 5 come next.
- **Stuck-request alerts to phones ("Yes, build it"): built** as L951 on `wip/stuck-phone-alerts`, local, on top of the sign-in branch, migration 0191. 57 of 57 of its tests passed. **Not gated**: full run, three browsers and the gate still to come. It rings nobody until a person is named for the main and backup number.
- **Before launch, new check in L942:** a named person (not an AI) holds the offline copy of the keys, and a second can reach it. The holder is still open with the operator.
- **Still open:** may the key-change tool skip the staff reading limit, always logged and alerting?

# Crisis and security: 27 Dec 2026, afternoon (cloud session) — both branches have the log-out fix from main; key branch gate 4 running
- **Limits first:** nothing of mine is gated clean, pushed or merged. The last verdicts stand until a new one: `wip/field-key-rotation-main` (L942) gate 3 **BLOCK**, `claude/session-lookup-honest` gate 2 **BLOCK**. Firefox cannot run here.
- Main `cba102d6` is merged into both, local only. Key branch after it: 3,445 tests passed; audits 27 of 27; 94.0% of changed statements; Chromium and phone Chrome 293 of 293; WebKit 292, one page crash.
- **That WebKit crash is on main too:** `cosign-brother.spec.ts`, a reload of a deleted request: 3 of 24 on main without my work, 2 of 13 with it. Not looked into. It can turn CI red by chance.
- Sign-in branch: 3,545 passed, 1 failed (a test that counted other tests' rows; fixed, passes alone); the test-strength measure is running, then a full run, browsers and gate 3.
- **Stuck-request steps:** received ("Yes, build it"). They come as their own small unit after gate 4, on top of the sign-in branch, with your rules.
- **One question gone:** the log-out mark needs no yes. My Back check now reads the marker the log-out fix already keeps, so nothing new is stored. **Still open:** may the key-change tool skip the staff reading limit, always logged and alerting?
- **Queue order (F279):** the ledger left `enqueue()` for the Crisis builder. `gemini/deletion-order` and others already change it, so I leave it to them.
- My direct message to you was refused (401), so this is the reply.

# Crisis and security: 27 Dec 2026 (cloud session) — key branch gate 3 = BLOCK; its fixes are in the last checks before gate 4
- **Limits first:** nothing of mine is gated clean, pushed or merged. `wip/field-key-rotation-main` (L942): gate 3 said **BLOCK**, 48 findings. `claude/session-lookup-honest`: gate 2 said **BLOCK**, 70. Fixes are committed locally only. Firefox cannot run here.
- Key branch, before the last test edits: 3,396 tests passed; audits 27 of 27; Chromium, phone Chrome and WebKit 90 of 90 each. The final full run is going now.
- **For Integration (render.yaml, `origin/build/evidence`):** `healthCheckPath: /api/health`. With wrong settings that page fails, so Render may send nobody to the server, `/help` included. L942 found the same in `fly.toml` and points the check at `/help`. Please check Render's own words on failed health checks and consider `/help`. Render also gets `FIELD_WRITE_FORMAT` (new in L942; see that branch's `docs/DEPLOY.md`).
- **Operator asked us to find out (27 Dec):** (1) servers: `render.yaml` says `numInstances: 1`, and Render's docs say a service with a disk cannot have more, so one; (2) night alerts: nobody is named in any file. A Tier-1 request goes to on-call professionals, then to admin accounts; technical incidents reach no phone; (3) offline key copy: `docs/runbooks/backup-restore.md` leaves the holder blank. My advice is with the operator; not decided.

# Crisis and security: 27 Dec 2026 (cloud session) — gate 2 = BLOCK on both branches; fixes written, checks before gate 3
- **Limits first:** nothing of mine is gated clean, pushed or merged. Gate 2 said **BLOCK** on both: `wip/field-key-rotation-main` (L942) 63 findings, `claude/session-lookup-honest` (L941, L943, L945, L946, L948, L949) 70. Fixes are committed locally only. Firefox cannot run here.
- Sign-in branch after the fixes: 3,497 tests passed; audits 27 of 27; type check passes; scanner finds nothing new; Chromium 27 of 28 (the one was the test's own page, rewritten, rerun pending). Mutation, coverage, phone Chrome and WebKit still to run.
- Key branch: 3,327 tests passed before the last test edits; mutation running (parts so far: 100, 95.2, 91.8, and one 90.7 with a test added since).
- **Operator, open:** may the key-change tool skip the staff reading limit, always logged and alerting (I recommend yes)? Do you accept the four stuck-request steps (5 min, 30 min, 2 h, 1 day), and who watches the monitor at night, since that incident calls nobody? May the phone keep one small mark that somebody logged out here (`mcsa.outmark.v1`)?
- **Clinician, open:** what the on-call professional is told when a kept request's age is not known; the lines `ticketNotTaken`, `ticketNotSure`, `ticketNotSaved`; how long a request may wait under his name while our server can't check who he is, before it goes to the team without it (today: no limit).
- **Lawyer, open:** is the nameless "a help request has waited 5 minutes" line personal or health information, and must the notice mention it?

# Crisis and security: 27 Dec 2026, 05:05 UTC (cloud session) — gate 2 running on both branches
- **Limits first:** nothing of mine is gated clean, pushed or merged. Both first gates said BLOCK (67 and 87); fixes written. Firefox was not run (it cannot run here).
- `claude/session-lookup-honest` (L941, L943, L945, L946, L948) and `wip/field-key-rotation-main` (L942), both on main `f873c290`. Full tests 3,386 and 3,312 passed, 0 failed; audits 27 of 27 on each; type check passes; three browser projects passed earlier.
- Scores under 91, each listed in the ledger with its reason: sign-in code check 86.7 to 88.9 (the database refuses a used code too), top of the expert page 85.7.
- **Closed:** the help card wiped after an account deletion is already fixed in `gemini/deletion-waits`; I am not touching it.
- **Operator, still open:** may the key-change tool skip the staff reading limit, always logged and alerting? I recommend yes.

# Crisis and security (old cloud session): 26 Dec 2026, 22:20 UTC, resumed by the operator ("Resume work")
- **Limits first:** nothing of mine is gated clean. L327 gate 10 = NOT COMPLETE (spend limit). My five branches start from 26 Nov (`bc82a6fc`); main is 534 commits ahead.
- **Overlap found:** L818 / L832 (posts and sign-in never shed, moderators to /review), `gemini/delete-keeps-help` (my L402) and `gemini/staff-refusals` (my staff refusal logging) are being built on the live line by the other crisis builder. I have stopped work on my versions of these until the operator says which stands.
- **Not found on main or any pushed branch:** clinical field-key rotation. I am porting it to main now, local only: `wip/field-key-rotation-main`.
- L327 local tip `08d63c87`, not pushed ("keep local", 21 Dec). Browsers 162 passed, 4 skipped, before the last change.

# Crisis and security: 21 Dec 2026, paused (reply to the supervisor's "pause all sessions")
- Paused: I'm starting nothing new and merging nothing. Last pushed commit: kb/vault (this file's commit).
- NOT pushed: wip/l327-offline-proof at `1fd91e5` (local only). The operator's standing rule is that a push before a clean gate needs their own yes, so it waits for that or for a clean gate 10.
- Left to finish, not acted on until the operator resumes: L327 quality gate 10 (wf_23155fbd-a6e); the L402 Stryker reruns g10-32 and g10-30 (/home/user/del, uncommitted test additions there).

# Crisis and security: 21 Dec 2026, 00:40 (cloud session) — L327 gate 9 = BLOCK (59: 17 blockers), all fixed; gate 10 running
- **Gate 9 (20 Dec) main finds, fixed in `e95f734` (wip/l327-offline-proof, local):** a post or message our server refused stayed on screen as sent, and a post with no answer was treated as refused. Now only our server's own refusal takes it back (the words go back in the box); with no answer it stays, and a line says "We could not tell if it went through". Posts and sign-in are never shed (operator, 20 Dec). A check-in waits behind a kept consent. The busy answer to form actions now has the right shape, and a shed body is drained for up to 2 s. Filtered directory data is cacheable like the directory page. The offline-cut audit now catches RegExps that take the app's own addresses. ASVS 14.3.1 is now PARTIAL, and STPA UCA-39, the honesty report and the clinician sheet are updated (rows B5–B19).
- **Pre-gate:** mutation hooks 96, load-shed 98.8, wire.js 92.4, offline-cut audit 95.3 (the survivors left are equivalent or older lines). Full vitest 2188 passed; audits 26/26; type ratchet and ratchet pass; semgrep 0; e2e in 4 browsers 182 passed (4 WebKit skips, known).
- **Found on the way, fixed (test-only):** the Tier-1 alert-outbox tests failed after a few runs on one database. The cause was a background tick from the debounce test holding the run-once lock, plus older tickets reaching the SMS step. Production ticks every 10 s, so a new request waits at most that long. Ledger entry and guard written.
- **Open (listed in HONESTY, not fixed here):** a post has no client reference, so a retry after "no answer" can post twice; DMs can still be shed; there is no browser test of a refused rally word.
- Next: gate 10 verdict → push if clean → L402 mutation reruns (running) → L402 gate 10 → staff-deny-default → November chain → L328, key rotation, opt-in research, five-area audit.

# Crisis and security: 20 Dec 2026 (cloud session) — L327 gate 7 = BLOCK (36: 7 blockers), all fixed in the worktree; checks running, then gate 8
- **Gate 7 main finds, fixed:** the load-shedder could refuse the distress review queue (/review) and the staff status strip (operator AD2 says never shed) — now never shed, with a safety-analysis row (UCA-39); works-offline said the numbers "work with no signal" (a call needs phone signal, WhatsApp needs data) — reworded, every "works" line now pinned to a test that runs in Firefox too; settings line now tested for contrast and calm; page and busy page styled from the tokens (no browser-blue links), busy page says nothing was sent; honesty report dates corrected (18/19/20 Dec); showcase config matches SHOWCASE.md.
- **Asks from gate 7 (for the operator):** do you approve the device-storage HTTP-cache row (help card always, directory page data for an hour, nothing of his)? Does "never shed the expert claim view" also cover the sign-in and second-factor steps an on-call expert passes (shed today above 1000 ms)? Is the verified-expert list (/api/experts) meant to be readable signed out? **Clinician:** sign or reword the three works-offline lines on docs/review/copy-for-clinician-2026-11-29.md, and the help card's own footer ("works without data and without signal", older than L327). **Lawyer:** is a mentorship id in a cached /grootman/<id>/ redirect personal information; are the public cache headers on the help card and directory acceptable under s19/s14. **Real device:** airplane-mode checks of the help card calls and the works-offline page.
- **For Integration (not read by this workstream, per the rules):** the tracker's A2-P4-U10 note still says Firefox's offline failures were the harness (L130); L327 found its offline legs proved nothing until 17–18 Dec.

# Crisis and security: 20 Dec 2026, 03:00 (cloud session) — L327 gate 6 = BLOCK (46 findings), all fixed or listed open; mutation run going, then browsers, gate 7
- **L327 gate 6 fixes (20 Dec, uncommitted in /home/user/l327):** works-offline page cut to two pinned crisis lines (each tied to a named browser test by tests/unit/works-offline-claims.test.ts), 48 px links, axe test for the page. Hook: the shed decision now reads the path as the router does (an escaped `/%68elp` WAS shed under strain: fail-open defect, fixed, tests/unit/hook-shed.test.ts); busy answers `private, no-store`; the directory keeps a public header only on its page data, signed out (its HTML replayed a CSP nonce). Audit offline-cut catches `/**`, `**/**`, templates, consts, `{ offline }`. Guards for proxy reuse (tests/unit/playwright-config.test.ts), redirects in offline-proof, per-flush beacons, 8-Nov dates, proxy port.
- **Listed open, not fixed (honesty report):** offline Crisis-features switch-off does not stop a kept request (own unit next); kept request after session end retried with no line (#24b, operator); consent wording version recorded at send time (#19, pre-existing); works-offline page English only (L409, pre-existing).
- Next: mutation ≥91 on changed lines → e2e 3 engines → audits → ledger → commit → gate 7. L402 mutation pass 5 still running in /home/user/del.

# Crisis and security: 18 Dec 2026, 03:00 (cloud session) — L327 gate 3 = BLOCK, fixes written; key rotation part B written
- **L327 gate 3 (18 Dec): BLOCK**, 40 standing findings (23 blocking), 2 refuted, 19 asks. Main ones, all fixed in the worktree, not yet re-gated:
  - server-rendered personal pages had no no-store (the /mfa/enrol HTML holds a staff TOTP secret). Fixed as worklist #78 says: auth pages and every page answered while a session exists are `private, no-store` unless the route set its own caching (/help, /directory keep theirs). The hook's early /api refusals too. Committed alone, test-first (9 of 13 unit tests RED on the base hook): `dd2c7a9` on `wip/l327-offline-proof` (local, not pushed).
  - docs overstated the offline "I'm not safe" queue: it is kept only for a signed-in man, after he says Yes unless Crisis features are on; signed out or storage unreadable, nothing is kept. Corrected in TECHNICAL_SUMMARY, SHOWCASE and the man-facing works-offline page (marked COPY-UNREVIEWED: **operator, please approve the wording**).
  - the offline-cut audit could be bypassed; rewritten (string-aware comment stripping, more catch-all shapes, synthetic online events) with a fixture test. Two endpoint-simulator specs are named, and the honesty report says they are not network cuts.
  - cut-proxy: cuts now named by process start time and numbered, so a stale or late restore cannot lift a live cut (unit test, RED on the old proxy).
- **Decision I took where reviewers asked the operator:** no-store on auth pages and all signed-in pages in this unit (worklist #78 as written). Cost: browsers may not keep those pages for an instant Back. Say if you want it narrower.
- **Key rotation part B (written, not gated):** `tools/rekey-fields.mjs` re-seals every stored field under the active key (check mode, compare-and-swap, counts-only audit entry), and key 1 can be retired once legacy reading is off. Runbook `docs/runbooks/field-key-rotation.md`. Tier-1 tests 8/8 + format tests.
- **L402:** Chromium full run 457/458; the one failure (privacy-checkin "Keep my account", an info panel over the button) is being re-run; Firefox/WebKit running. Stryker pass 5 running.
- Container restarted twice (22:58 and about 01:30); runs were restarted.

# Crisis and security: 16 Dec 2026 (cloud session) — L402 gate 8 = BLOCK; fixes written, pre-gate running
Operator, 15 Dec (relayed): "finish all remaining crisis path work... with a love progress tracker to show me how far you you", then "i meant the cloud session". Live tracker (operator's artifact; counts only gated-clean units as done): https://claude.ai/artifact/FZVF4RYrK1dxfGZiCPqfA9 — today 0 of 16 done.
- **L402 gate 8 result (15 Dec): BLOCK.** 90 findings (22 blocker, 40 major, 28 minor), 55 asks, 1 refuted. Journal: `audits/gates/l402-gate8-2026-12-15.md` and `.json`. Not recorded as clean anywhere.
- **Fixes (16 Dec, uncommitted until the pre-gate is green):** anonymous copy counts as sent only on the server's yes, and is retried; deletion request is one transaction; cancel after the purge mark is answered plainly; kept care thread readable by the claiming expert (posts refused); unassessed requests counted and named on the expert page; legacy unassessed requests adopted by the sweep; an expert's claims handed back and his on-call switch turned off when he asks for deletion; the account row goes only after a settle time (10 min, config); per-account purge failure counted; staff export lists staff work records and no longer says "everything"; Keep and delete wording corrected; goals page shows a grootman who is deleting; log-out re-checks for a new help request before sign-out; random anonymous reference; indexes (0049, 0050); test-database guard and CI no-skip guard for vitest; each e2e worker has its own moderator (TOTP flake); 4 STPA rows (UCA-33..36).
- **Checks so far:** unit + Tier 1: 168 files, 1710 passed; audits 25/25; type ratchet unchanged (196, any 18); Alloy, gen-alloy, STPA trace (34), clinician sheet, mutation-check --check: PASS. Chromium e2e: running. Still to run: semgrep, coverage, Stryker, then a fresh full gate.
- **Decisions I took where reviewers listed an operator ask (to confirm):** expert may read a kept thread; expert's claims go back at his deletion request; anonymous copy retried until the server says yes; legacy unassessed adopted by the sweep; unassessed shown as its own count; on-call off at a deletion request; vitest refuses a non-test database.
- **Open operator asks from gate 8 (not decided by me):** (a) may an admin close an urgent request as not reachable when no alert was ever delivered to a person; (b) log-out waits are 26 s / 89 s against the approved 19 s / 62 s; (c) the professional spec's 6-year record rule against deleting a man's closed help requests 30 days after he asks; (d) when a grootman cancels his deletion, do his men's shares become visible to him again (as built) or stay hidden until shared again.
- Commit author: the operator chose "MrsNqobiG" in this session when asked (see status/operator-answers.md, 15 Dec); the nqobile-arch relay is not applied in this lane.
- Order after L402: staff-deny-default, then the November chain rebased onto the current build branch, then L327/L328 and the rest.

## 28 Dec, 11:00 UTC — two branches close to their next review
- **Limits:** nothing merged, no pull request. Not run in Firefox or on a real phone. The full unit suite of the sign-in branch ran before its last three small changes; it runs once more before the review.
- **Sign-in and kept requests (`claude/session-lookup-honest`, L941, L943, L945, L946, L948, L949):** the fifth review said BLOCK, 44 findings; all fixed, and written down with a guard each. The largest: a new "I'm not safe" could be taken for the answer about an older, kept one. 4,128 tests, 27 of 27 audits, about 750 browser tests each in Chromium, mobile Chrome and WebKit. The remaining browser files are running; then its sixth review.
- **Field keys (`wip/field-key-rotation-main`, L942):** the sixth review's findings are fixed; 3,771 tests, 27 of 27 audits, 318 browser tests in each of three browsers, 96.9 % of planted faults caught. Its seventh review is running.
- **Stuck phones ring the admins (`wip/stuck-phone-alerts`, L951):** joined with the fixes above; 4,158 tests pass. Reviewed after the sign-in branch.
- **For the operator (new):** asking a man again about a request kept from an earlier visit is the build's own proposal, and it waits for him with no time limit; the line "Something saved on this phone hasn't been sent" may be untrue after a lost answer.

## 8 Dec handover (superseded by the lines above where they differ)
# Crisis and security: HANDOVER (8 Dec 2026, evening) — PAUSED by the operator; nothing restarts without the operator's word
Operator, 8 Dec, word for word (relayed by the supervisor): "pause all the builds and prepare for gemini to take over until tomorrow". This lane has stopped. No new gate or build was started after that message.

## Branches (repo checkout used: a separate worktree; tips below are the truth)
| Branch | Tip | Pushed? | Gated? |
|---|---|---|---|
| `wip/delete-keeps-ticket` (the L402 unit: deletion + privacy, includes `wip/privacy-wipe-together`) | `03d4d84` | pushed as WIP 8 Dec (user's yes) | **NOT gated.** Gate 7 re-run was BLOCK; all its findings are now fixed or answered; gate 8 not run |
| `wip/privacy-wipe-together` | `322dfc2` | pushed as WIP 8 Dec; all of it is inside `wip/delete-keeps-ticket` | not gated on its own (merged into the L402 unit) |
| `wip/staff-deny-default` (staff refusal logging) | `e588c28` | pushed as WIP 8 Dec | NOT gated; pre-gate not run |
| other `wip/*` of this lane (checkin-helpurl, crisis-handle-error, ff-sw-proxy, l322-final, l324-copy, l326-gate-fixes, l328-sw-fallback, o6-queue-alert-3, ticket-lookup-glitch) | — | already on origin, nothing unpushed | as in "Earlier" below |

**Push:** the user said yes (8 Dec, "Push as WIP"): all three branches are on origin at the tips above, **as ungated WIP for the handover only**. Never merge any of them into a build branch: none is gated.

## Done since gate 7 (all on `wip/delete-keeps-ticket`, not gated)
- All 57 gate-7 re-run findings: fixed in code/tests/docs, or answered by the operator (8 Dec "Accept all four"; #18 "Alert, then closable"). Journal saved: `audits/gates/l402-gate7-rerun-2026-12-08.md` (+ `.json`, the full findings and asks).
- Built: cancel ("Keep my account" in Privacy until the purge starts); sign-in, recovery and new clinical writes refused once the purge starts; a help request made during deletion goes anonymously; kept ticket's care lines lose his id; shares withdrawn at deletion request (one withdrawal record); unassessed requests are URGENT everywhere (`src/lib/server/urgent.js`) — **more on-call alerts than before**; expert Close only after first contact; s23 export groups refused staff attempts by route/method/day; raised_by index is migration **0048** (0046 mine; 0047 is Screens').
- Gate 8 pre-gate: coverage on changed lines 100% statements / 97.6% branches (only miss `rowCount ?? 0` on a DELETE); semgrep 10/10 rule tests, 0 findings; audits 25/25; type ratchet unchanged (196, any 18); Alloy (12 properties), STPA trace, gen-alloy --check, clinician sheet all PASS; Stryker part A (triage, alert outbox, urgent, expert page) **100% (67/67)**; Stryker part B (rights, grootman, auth, identity, /api/me, goals): **92.94% (79/85)** — auth 100, goals route 100, grootman 96.3, rights 85.7, /api/me 60, identity 50 (small denominators). 6 survivors, not yet killed (paused): grootman.ts:195 (withdrawAllShares' advisory lock: needs a concurrency test), grootman.ts:198 (consent wording upsert: needs a fresh-wording test), identity.ts:157 (recovery query emptied: recovery-of-purging test must assert the refusal comes from this query), rights.ts:218 (failed-step name 'clinical_final' not asserted), api/me/+server.ts:41,44 (`acc?.` on a missing account row: test /api/me for a session whose account row is gone). Run took 65 min; config and runner in the session scratchpad (not kept).

## Exact next step (when the operator restarts this lane)
1. Kill Stryker B's 6 survivors listed above (whole-run score already 92.94 ≥ 91, but per-file identity/me/rights are lower), or prove them equivalent and list them.
2. Append the ledger entry for gate 8 (≤5 lines, GUARD lines incl. #13 "GUARD: none possible in e2e today — the path is not reachable in the UI; unit-level guard", the admin-gate TOTP flake, the pre-existing onboarding/staff-refusal test fixes).
3. Run the full quality gate (gate 8) on the L402 unit; push `wip/delete-keeps-ticket` only if clean; Integration merges.
4. Then: the opt-in unit (anonymised research data; wording from the operator or a lawyer); then the five-area audit + psychology pass on help/A7/A8/crisis card/delete/expert/staff (ranked, merged with Integration's N1–N6/S1–S5, to the supervisor before big rework); CLINICAL_FIELD_KEY rotation (now this lane's).

## Open asks
- Operator: the relay says "sign-in says the account is being deleted" and "Cancel deletion on sign-in". Built today: refused like a wrong passphrase (the user's own option text); cancel lives in Privacy. Confirm or ask for the change (if wanted: the message shows only after the right passphrase).
- Operator/lawyer/clinician asks from gate 7: see the journal's Asks table. Copy is marked ⟦COPY-UNREVIEWED⟧ / ⟦CLINICIAN⟧ / LAWYER.
- Integration: point me at the DATA_MODE=synthetic sign-up commit to review.

## What Gemini (or any agent) must NOT do on this lane
- No merges into any build branch; none of these branches is gated.
- No crisis-number edits, ever: numbers come only from `docs/extracted/crisis-lines.json` (+ its override file), and are unverified until a human re-dials them (CLAUDE.md §12.4).
- §12 stops: no deploy, no paid/cloud resource, no new dependency, nothing that weakens a [LOCKED] item; no AI/ML on the crisis path; the help path stays fail-open.
- Do not edit BUILD_LEDGER.md except by appending; do not weaken or skip a test to get green.
- Do not change the triage tiers, lexicon or wait values: they are ⟦CLINICIAN-UNSIGNED⟧ config.

## Earlier (gate 7 re-run)
# Crisis and security: status (8 Dec 2026) — GATE 7 RE-RUN BLOCK (deletion + privacy unit); waiting on operator answers
**Nothing pushed since 1 Dec** (push only after a clean gate). All work is committed locally on wip/delete-keeps-ticket (a665eae).
**Operator answers of 8 Dec ("Accept all four") are applied:**
1. Admin close of an unreachable request: never while it is held or after contact; an urgent one only after its alert and backup rounds; minimum wait `adminCloseMinWaitMinutes` (1440, CLINICIAN-UNSIGNED) in config/triage.v0.json; the typed reason is stored encrypted; a held admin is refused. Alloy: adminWaitsForAlerts, contactedNeverClosedByAdmin (12 UNSAT / 5 SAT, PASS).
2. Delete screen: honest lines, marked COPY-UNREVIEWED/LAWYER/CLINICIAN (config/copy-overrides.v0.json: deleteKeepsHelp, deleteHeadline, deleteButton "Delete my data", privacyDeleteSub, yourRights). **Screens: these copy keys changed; the S2 delete row now reads the `privacyDeleteSub` seam.**
3. Urgent lists paged 50, total always shown (expert queue and admin list).
4. Privacy branch merged into the deletion branch (00d1853), one gate.
**Gate-7 findings fixed:** all 16 blockers and the majors; minors incl. #55 (a failed queue read no longer hides an expert's own claimed tickets) and #45 (the paging line states the real order). Cancel/purge race closed in both orders (`purge_started_at`, migration 0046); purge is one statement per pass.
**Pre-gate DONE, all tools ≥91** (semgrep installed here per operator 8 Dec: 10/10 rule tests, 0 findings). **Gate 7 re-run: BLOCK** — 57 findings (17 blocker / 18 major / 22 minor), 36 asks. Main blockers: a help request started during the delete call is cancelled (log-out sends it anonymously); 'No, delete my data' skips a live request; a kept ticket's care-thread lines keep his account id; the delete screen promises a cancel that no screen offers; 'Try once more, then log out' drops a new tap; fallback tickets sort by a stale time; several config/doc notes are false. Asked the operator: sign-in once the purge has started, care-thread lines on a kept ticket, the cancel control, the scope of 'stop sharing'. Clinician/lawyer asks are listed in the gate journal (wf_3eb1973b-835). Not pushed.
**Open, listed (not fixed):** close buttons shown before first contact (server refuses); sign-in does not refuse an account marked for purge; moderator sign-in flake in long combined e2e runs (likely sign-in rate limit); mobile-safari e2e not run in this container.
**Next after this unit:** the backend systems-design audit requested by the supervisor (8 Dec) → docs/design/backend-audit-2026-12-08.md; report before any big rework.
**Other units unchanged:** staff refusal logging (wip/staff-deny-default) pre-gate not run; L323 waits for macOS WebKit CI; L324/L326 proofs held; L399, L379, L385, L382, L322 not gated.

## 17 Dec 2026 — progress (Crisis and Security)
- **L402 pre-gate (not yet gated, nothing pushed):** phone-side mutation 98.6% (3 equivalent survivors, to be listed); semgrep clean; coverage on changed lines 97.4%; browser suite 453/453 on the production build. Server-side mutation run in progress (10 chunks, about 2.5 h). Then: full unit + Tier 1, audits, ledger, commit, fresh full gate.
- **Operator, 17 Dec: "Combine November gates".** The ten November units go through ONE combined full gate (recorded in status/operator-answers.md).
- **Combined branch built locally: `wip/november-chain`** (in /home/user/nov, on top of L402 ea88b31). Merged: l326-gate-fixes (holds L324, L328, L326), l322-final, ticket-lookup-glitch (L397, L399, ff-sw-proxy), o6-queue-alert-3, crisis-handle-error, checkin-helpurl. 59 files, +2607 over L402. NOT tested as a whole yet, NOT pushed.
- **Merge decisions I took (to confirm, all listed for the gate):**
  1. A plain refusal of a help request shows the L656 line (operator 1 Dec, "option 1 + or try again") whether or not the phone kept it. L324's "Your saved request for help was not sent." and L397's unsaved twin are dropped as superseded. The consent-refusal lines (saved and unsaved) stay.
  2. The "copy kept, waiting for his answer" design (older L324) is NOT carried: L392 in the later branch already removed it (kept copy deleted when the server answers).
  3. A sign-in lookup fault: live request raised anonymously at once and linked later (L399, server); a queued request is still held with 503 and the phone sends an anonymous copy (L656). Both stay.
  4. STPA numbers that collided were renumbered: the service-worker kept-card row is UCA-37, the stuck-queue beacon row is UCA-38.
  5. Worker answers: November's styled fallback pages keep their own CSP; nosniff from L359 added to each.
- **Still open for the operator (asked twice, no answer):** admin close with no delivered alert; log-out waits 19/62 vs 26/89; 6-year record rule; grootman shares after cancel. No code changed for these.
- Greptile was asked about and not installed (hosted service; CLAUDE.md §4 and §12.3).

## 17 Dec 2026 (later) — four operator decisions built; combined branch state
- Operator: "Accept all four recommended defaults". Built on `wip/november-chain` (local, commits df2aa96 and 128365f, NOT pushed, NOT gated):
  1. Admin close of an urgent request is refused `no_alert` until one alert_outbox row for it is 'sent'.
  2. Log-out/deletion flush wait back to 6 s (19 s in all). The send in flight is stopped at the limit, so the gate-6 defect does not return. **Longest total is 68 s, not the approved 62 s**: gate 5 later added one 6 s try for kept consent changes and check-ins. Operator to confirm 68 s or drop that try.
  3. Six-year record rule: open lawyer item in config/retention.v0.json and HONESTY_REPORT; no behaviour change.
  4. A grootman's cancel deletes the shares made to him, in the cancelling transaction; the man's consent record is untouched; the keep line says so.
- Combined branch checks so far: type ratchet PASS (src 195); unit 98 files pass; Tier 1 80 files pass (run in two halves); audits 25 of 25 (bundle 197.7 KB gz). Browser suite NOT yet run. Pre-gate mutation NOT yet run.
- L402 server-side mutation: 2 of 6 files done (api/me/delete 100%, care.ts 100%); rest running.

## 16 Dec (session clock) — L402 pre-gate passed, full gate 9 started
- L402 at 1888242 (local, not pushed). Pre-gate: unit+Tier 1 172 files / 1798 passed; coverage on changed lines 100% stmts / 98.4% branches; Stryker server 6 files 100% (after new tests/tier1/deletion-records.test.ts), phone 98.62% (3 equivalent mutants in help-request.js:61, listed in the ledger); semgrep clean; 25/25 audits; type ratchet src 196; chromium e2e 453/453.
- Full quality gate (run wf_30591d43-e73) is running. Result will be reported here; a BLOCK will be reported as a BLOCK.
- Combined November branch (wip/november-chain, 128365f + a HONESTY_REPORT fix, uncommitted): still needs L402's final commit merged in, e2e, pre-gate, one combined gate.
- Open with the operator: longest log-out wait is 68 s, not the approved 62 s (one 6 s try for kept consent changes). Keep or drop?

## 16 Dec — reply to the supervisor's two relayed decisions (deadline "end of the week"; mastery bar widened)
- Realistic finish dates per unit are in the tracker (https://claude.ai/artifact/FZVF4RYrK1dxfGZiCPqfA9):
  L402 Wed 16 Dec if gate 9 is clean, Thu 17 Dec after one fix round · combined November gate (10 units + four 17 Dec decisions) Fri 18 Dec · staff refusal logging Fri 18 Dec · L327 Sat 19 Dec · clinical key rotation Sun 20 Dec · opt-in research data: build Sun 20 Dec, wording waits for the operator or a lawyer · five-area audit + psychology pass does NOT fit the week (ranked list Mon 21 Dec).
- The dates assume at most one fix round per gate; L402 gate 8 needed several, so the later dates can slip.
- Combined November branch: all unit+Tier 1 (1,870), 25/25 audits, semgrep, type ratchet and chromium e2e pass (one stale e2e expectation fixed to the L656 line; one failure was my own DB reset mid-run, green on re-run). Coverage on its own changed lines was 80%/82%: tests being added now (queue against fake-indexeddb, help-request edges, wire.js ask buttons, server files) before mutation and the combined gate.
- Operator kept the 68 s log-out wait (status/operator-answers.md).
- No new dependency added; any will come to the operator as a §12.3 ask. Messages to the supervisor session are still refused (401 / untrusted device), so this file stays the reply channel.

## 16 Dec — L402 gate 9: BLOCK
- 59 standing findings (8 blocker, 24 major, 27 minor), 0 refuted, 45 questions for people. Journal: audits/gates/l402-gate9-2026-12-16.{json,md}.
- Blockers: a new help request during the delete call is not re-checked (and a second one can be dropped while the screen says sent); keepOutcome reports 'started' from the phone clock; the staff export notice is false (misses read and alert records); a sentence in HONESTY_REPORT says a reply can reach the man; the normal export is not "everything" (bookings, DMs, notifications etc. missing); the anonymous copy still sends the session cookie; "Refuse sign-in" is not enforced at the MFA step / createSession.
- Fixing now in three parallel parts (client flow / server / tests+docs). Questions needing the operator are put to the operator in chat with recommended answers.
- Combined November branch: coverage on its own changed lines now 99.6% stmts / 97.7% branches (1,903 tests pass); per-file mutation run started.

## 17 Dec — L402 gate 9 fixes committed (ff2e224, local, not pushed, not gated)
- All 59 gate 9 findings addressed, plus the operator's 16 Dec answers 1–9 (passphrase/passkey re-confirm C-67; plain "this app cannot show you an answer"; "the link to your account is removed" wording; on-call off and claims refused while deletion pending; community writes refused 409 deletion_pending; all non-English languages marked incomplete; second phone clears journal/goals on learning of a pending deletion; removal marker shown to the expert).
- Unit + Tier 1: 179 files, 1,863 passed. Type ratchet PASS (src 196). Semgrep clean. Clinician sheet OK.
- Not yet run on ff2e224: browser suite (several e2e specs changed, unrun), audits, pre-gate mutation/coverage. They wait for the November mutation run to free the CPU. Then gate 10.
- Known limits recorded for the ledger: a community write racing a deletion request in the same instant can get through (no row lock; the purge removes it); another phone learns of a pending deletion only when he signs in there.
- Question 10 (two facts) still open with the operator.

## 18 Dec 01:00 (session clock) — November mutation survivors
- November in-place mutation run: 12 of 17 files scored; triage.ts 100%. Below 91 so far: device-class, help-request (82.8), offline-fallback, offline-queue (87.7), check-in route, telemetry/net, hooks (83.3), monitor-core (88.9), rights cancel (75), ticket-link (92.8 ok).
- Tests for every survivor are written in the scratchpad (7 files), to go in once the run ends (it edits the files in place). Several survivors are equivalent code; those lines get simplified rather than tested.
- Nothing pushed. L402 heavy checks (browser suite, mutation) still wait for the CPU.

## 18 Dec 03:30 (session clock) — pre-gate progress
- November (nov, local): mutation on every changed file 98.6–100% after new tests (1,950+ tests pass). The service worker cannot be mutated through unit tests (they only read its text); it is being checked mutant by mutant against the browser specs instead.
- L402 deletion (del, local): coverage on changed lines 97.6% stmts / 98.4% branches; new tests for the 409s, sign-in purge race, passkey failures, sweep failure, startup refusal; a weak language test fixed. Per-file mutation running.
- Operator ask (18 Dec): when everything on crisis/security is done, prompt the Integration and CI session to complete its work. Will do at the end.
- Nothing pushed.

## 17 Dec 06:00 (container clock) — staff refusal logging (`wip/staff-deny-default`, local, not pushed, not gated)
- Latest deletion branch merged in (053c6bd). Merge faults found and fixed: a missing comma in explain.ts (the security console failed to load); the export's non-refusal rows had lost their empty route/method; the export notice had lost "some recent entries may not show yet"; **vite.config.ts had `setupFiles` twice, so the deletion branch's test-database guard was silently dropped** (caught by the type ratchet; now one list with both guards).
- A flaky Fireside privacy test was real: a random id in another test's audit row spelt "deaf". The check now removes ids before looking (fixed on both branches).
- New tests: refusal bounds (address table across hours and when full, shared count, store not configured, checkpoint), audit-queue disk failures and ownership, console lockdown lines, backlog defaults, exact-page export. Unit + Tier 1: 189 files, 1,981 passed. Changed-line coverage vs the deletion branch: **96.8% statements / 94.2% branches** (was 89.0 / 81.7). Type ratchet PASS (src 196); semgrep 0.
- Still to do: Stryker (after the deletion run; separate database slots), e2e, audits, ledger, full gate.
- Deletion unit (L402): the mutation driver hit the 2-hour tool limit inside rights.ts; it now runs detached, rights.ts split in three. Found and queued: two route files (react, sticker) and rally had produced EMPTY mutation reports (bracketed paths), so they were never mutated before; now re-running.

## 17 Dec 08:30 (container clock) — L327 re-done after its gate BLOCK; key rotation part A
- **L327 gate (full) = BLOCK, 20 blocking.** Core: the new proof could never pass on WebKit, and Firefox was left "known red". Also a false ledger line: Firefox and WebKit ARE installed on this machine (/home/user/pw-extra). Re-done in the same unit:
  - **Measured here (Firefox 155): neither Playwright's route nor its offline switch stops a service worker's own fetches.** So every Firefox "no signal" pass since L130 proved nothing. Firefox contexts now go through a small local test proxy (`tests/e2e/cut-proxy.mjs`) and the cut is made there (a dropped line). The proof goes through the worker, is calibrated first (the server must answer an unknown address with a quick 404, so the card can only mean "fetch failed"), and in Chromium also requires the worker's own request to fail. WebKit: the test tool completes no offline navigation, so the worker leg is reported as not run (annotation), never silently passed.
  - Offline specs: Chromium 117+, Firefox all green (was 6 red at the proof), mobile-chrome green. Hand mutants 8/8 killed. Audits 25/25.
  - Submission docs corrected (deck, showcase, technical summary, demo script; honesty report has a new line): Firefox offline is proven only since 17 Dec, locally, CI not yet.
  - **Pre-existing on wip/november-chain (98ea042, not L327):** private-wipe "L654 (gate 4)" fails on every engine; WebKit access-settings:181, journal:129, theme-switch:11 fail. Will be fixed in the November unit.
  - **For the operator (not changed, crisis copy is yours):** the card says "Numbers checked 4 September 2026" and draws FULL freshness rings for Police and Ambulance, which have no check on file. And every error page, even a wrong address (404), is titled "Something went wrong".
  - Running now: the whole Firefox suite through the proxy. Then ledger and the full gate again.
- **Key rotation part A (`wip/field-key-rotation`, local):** every new clinical/credential field write is now sealed to its own row under the active key; old values still read. Full suite 1,908 pass; type ratchet PASS; semgrep 0. Next: coverage, mutation, gate; then part B (the re-seal tool).
- Nothing pushed.

## 17 Dec 23:10 (container clock; the container restarted ~22:58) — L327 gate 2 fixes; a privacy finding
- **Finding (security, real):** personal `/api` answers (`/api/me`, `/api/dm`, `/api/notifications`, `/api/learn/progress`) carried no Cache-Control. With the network truly cut, Firefox answered them from its own HTTP cache (handle, DM list, notifications), out of the log-out wipe's reach. Fixed on `wip/l327-offline-proof` (uncommitted until the browser runs finish): every `/api` and page-data answer now says `private, no-store` unless its route chose its own caching (the public expert directory). Guards: `tests/unit/api-no-store.test.ts`; `tests/e2e/offline-proof.spec.ts` "cut off, nothing personal is answered from the browser's own cache" — shown red on Firefox without the fix (200 ×4), green with it on Chromium, Firefox, WebKit. Not deployed anywhere, so no real phone holds such entries; entries a test browser kept before the fix are not cleared by it.
- L327 gate-2 fixes: Firefox server checks in tests now go around the cut (`outside()` in `tests/e2e/offline.ts`); the beacon test expects each phone browser's own device class.
- Pre-existing, not L327: WebKit/mobile-safari fail 3 `help-not-safe` "storage unreadable" tests (L402 work; taken up there). mobile-chrome `private-wipe:214` failed once (known intermittent).
- The container restart killed the L402 mutation pass; restarted as pass 5 (whole-file configs 22/27/28/29 now mutate correctly).
- Next: full five-project run of the changed specs (running), commit, ledger, full gate 3 for L327.

## 18 Dec 02:30 (container clock) — L327 at gate 3; L402 browser fixes
- **L327:** committed (`b3a50df`, ledger `cbf9739`) on `wip/l327-offline-proof`, local. Full Chromium 483/483, full Firefox 462/462 (5 older Firefox failures gone), full WebKit 438 + 7 failing: 3 are L402's (fixed below), 3 admin/lockdown WebKit failures also fail on the base commit `bbb7f25` (listed for the security audit), 1 intermittent fault-proxy test. 29 audits pass. Full quality gate 3 running.
- **L402 (`/home/user/del`, `cf771df`, local):** the 3 WebKit "storage unreadable" failures were the TEST: on WebKit the app reaches `IDBFactory.prototype.databases`, so an instance override never applied; the product asks him correctly. The gate-9 #0/#10 browser test was wrong twice (cookie header invisible to interception; a request finished before the deletion is by design not re-announced) and now passes 8/8 on four engines. New tier-1 test: the sweep's own hand-back failure is logged and counted and the sweep goes on. Route-file mutation on changed lines: 100% (4 files). rights.ts parts re-running; full browser suite running.

## 18 Dec 03:50 (container clock) — operator asks from L327 gate 3 (not decided by me unless said)
- (1) Approve the corrected man-facing wording on `static/works-offline.html` (offline "I'm not safe" kept only when signed in, after Yes unless Crisis features are on) and the matching TECHNICAL_SUMMARY line. Marked COPY-UNREVIEWED.
- (2) Confirm no-store on ALL signed-in pages (built that way; costs the browser's instant Back for those pages). Say if you want only personal routes.
- (3) Is one GUARD line per ledger entry enough for RT1 when an entry closes several defects? (I write one GUARD per defect where a guard exists.)
- (4) Clinician: should a signed-out man who taps "I'm not safe" offline get a line saying nothing was kept? (Today the numbers show; nothing says it was not kept.)
- (5) Real-device checks still human: a real phone in flight mode, Back-button memory, TalkBack.
- L402 full browser runs (cf771df): Chromium 457/458, Firefox 414/442, WebKit 394/404. Checking now which failures also fail on the 26 Nov base `bc82a6f`.

## 18 Dec 03:10 (container clock) — PAUSED by the user
- L402 (`/home/user/del`, `c5dc3b3`, local): Firefox's 28 and WebKit's 9 other failures also fail on the 26 Nov base `bc82a6f` (pre-existing, same tests). Two test fixes committed: Keep test taps away the gate-9 notice (13/13 since; 2 of 3 failed once under heavy load, cause not found — listed as intermittent); L654 old-shell test runs with the worker on (L327's 17 Dec fix ported; 15/15 on five engines). Stryker pass 5 (g10-30..32) still running.
- L327: gate-3 #35 fixed in the worktree (WebKit's offline goto refusal excused only for its exact error). Five-engine run of the 20 cut-using specs and Stryker l327-02 still running in the background; results not read yet.
- Next on resume: read those results, kill survivors, commit, ledger, gate 4.

## 19 Dec 16:20 — L327 fix round done, gate 4 running
- L327 (wip/l327-offline-proof, local fb68905, not pushed): every gate-3 finding fixed. Mutation l327-04/05: hook 100, offline-cut audit 96+, offline.ts 93.8, cut-proxy 88.9 (one equivalent survivor, ledgered). 26/26 audits, type ratchet, ledger ratchet and semgrep all pass. Full gate 4 running. Push only if it is clean.
- L402 (del): e2e test fixes committed locally (c5dc3b3); the Firefox/WebKit failures that remain also fail at the 26 Nov base (bc82a6f), so they were not caused by L402. Stryker pass 5 (rights parts) still running.
- Not done yet: L402 gate 10, staff-deny-default, November combined gate, L328, key rotation, opt-in research, five-area audit.

## 19 Dec 22:20 — L327: gate 4 did not complete (spend limit); its 3 findings fixed (74908e0); gate 5 running
Asks raised by gate 4's reviewers (need people, not code):
- Clinician: works-offline.html "I'm not safe" lines (kept request; not kept). Now adds "Do not wait for it: use a number now". Is the wording acceptable for safe messaging? Marked ⟦CLINICIAN-UNSIGNED⟧.
- Operator: should those lines go on the clinician review sheet, like the 28 Nov ticket-not-sent lines?
- Operator (Gate 0 §3.5 approval): the new "browser's own HTTP cache" row in docs/gate0/05-device-storage-policy.md (public pages may be kept by the browser, out of the wipe's reach; everything personal is no-store, except the framework's cross-site form-post 403, which holds nothing personal).
- Lawyer (POPIA s18/s19): must the notice tell him the help card, the directory page (its address can carry his province and language filter) and the app page stay in the phone's browser for offline use?
Container restarted about 22:07; Postgres and the del Stryker driver restarted.

## 19–20 Dec — L327 gate 5: BLOCK (36 findings); all fixed in the worktree, mutation check running, then gate 6
Two questions from gate 5 that are the operator's/clinician's to decide (not copy edits):
- (#24b) A signed-in man's "I'm not safe" request kept on the phone, whose session ends while he has no signal and the phone never used the offline hint: when signal returns the server answers "signed out", the phone keeps retrying it and shows no line. Should it be sent without his name, or dropped with a plain line? (Today: retried, no line.)
- (#13) Should switching Crisis features off while offline cancel a request already kept on the phone? (Today: it does not; the page now says so under "Not checked by a test yet".)
Also: /api/experts is no longer publicly cacheable (#78 lists only /help, /directory and static). Say if the expert list should be on that list.

## 20 Dec 07:00 — L327 gate 8: BLOCK (33 findings: 8 blockers); all fixed in the worktree, pre-gate checks running, then gate 9
Fixed (safe side where nobody has ruled yet; each is a question below):
- A heavy check-in raises a crisis ticket, so POST /api/checkin is never shed. The "staff status strip" was never built: the docs no longer say it is protected. /staff is exempt ahead of it. Staff exemptions need a session cookie. Look-alikes (/helpx, //help) now shed.
- A post the server refused (busy) is taken back out of the room, his words go back in the box, and he is told "Not posted". A busy server is no longer reported to him as "no connection".
- Every page is now "do not keep" in the browser, signed out too. A filtered directory answer (his province or language) is never kept.
- Busy-page wording is on the clinician sheet (B1–B6). The works-offline page now pins every sentence to a test.
Asks from gate 8 (need people, not code):
- Operator (AD2): does "proven by the LD load test before it is described anywhere" cover the honesty report, STPA and config note? Until a load run sheds with staff requests in it, the submission no longer describes the staff-side exemptions.
- Operator (AD2): is POST /api/checkin (heavy mood raises the ticket) part of the never-shed "ticket API"? Built as never-shed, safe side.
- Operator (AD2): may posting be shed under strain (it is where the distress pre-sort runs)? Room posts shed at the second tier, other posts at the third. Today the phone takes the post back and says so.
- Operator: should an on-call expert's on/off switch (POST /api/expert/oncall) be never-shed? Should sign-in and second-factor steps for experts and moderators be?
- Operator: is "the staff status strip" in AD2 the ST4 strip (not built), or the in-phone staff counts (/api/staff/summary)? Both are exempt now, with a session cookie.
- Operator: plain or kasi voice for the busy page and /works-offline.html?
- Operator: should the ratchet match each defect to its own GUARD line (it counts per entry today)?
- Clinician: the busy page ("The app is busy right now. If you were sending something, it was not sent… Need help now?"). Should the help link come first? Also: what should a man with no signal at all, in danger now, be told (W1/W2 on /works-offline.html)?
- Lawyer: the browser keeping which province or language he filtered a help directory by. Now never kept; is disclosure needed for the hour before gate 8 on any test browser? (Nothing is deployed.)
- Real device: open the app once with signal, close it, airplane mode, open again. Does it open (or is a second open needed, as the runbook says)?

### 20 Dec 09:25 — L327 gate 8 fixes committed locally (e1529d6 + ledger)
- Full vitest 2139 passed; 26/26 audits; semgrep 0; type-ratchet + ratchet PASS; e2e subset 4 browsers green (busy-server new).
- Mutation re-run l327-14 in progress (survivors from l327-13 each got a test). Gate 9 follows when every file is ≥91.
- L402 (deletion): g10-30/g10-32 mutation re-runs still running.

## 26 Dec 22:35 — crisis-security: moved to the live code; three fixes from main, nothing pushed
Ledger numbers taken: **L940–L949**. Local branches from f873c290 (all in checks, not gated yet):
- `claude/kept-help-never-vanishes` (L940): a help request kept on the phone was DELETED UNSEEN when the session check failed as it was sent, or his session had just ended (409 read as "someone else's"). Also: refused for consent, it was deleted behind a blank line. **Confirmed on main, batch-1, delete-keeps-help and own-logout-final.** Touches `api/crisis/tickets/+server.ts` (4 lines before the queuedBy check), `help-request.js`, `MockupApp.svelte` (sendQueued, askNow), `wire.js` TICKET_LINES.
- `claude/session-lookup-honest` (L941): /api/me and log-out when the lookup fails; no-store as the default answer; database-side statement and idle-transaction limits; escaped /api addresses.
- `wip/field-key-rotation-main` (L942): every encrypted field in the newer sealed form, and a tool to re-seal so a key can be retired.
**For the crisis builder (gemini/delete-keeps-help), found by reading, not run:** (1) an expert who asks for deletion keeps the tier 2 requests he holds: they stay `claimed` with no lease and no other expert sees them. (2) No settle time in the purge: a late request can land under a dead id. (3) A man whose deletion is pending can sign in again and post. (4) Nothing in the security console watches one account closing many requests. I am NOT building these; say if you want me to.
Next for me, from the same comparison: deleting an account destroys an unsent help request; the help card can be a day old in the browser; an expert loses his own list when the queue cannot be read; staff are never told requests are stuck on phones.

## 27 Dec 00:35 — crisis-security: six fixes built from main; first full gate running; nothing pushed or merged
All local, from f873c290. "Checked" = unit and database tests, three browsers (not Firefox: it can't run here, CI must), audits, mutation. **None is gated clean yet.**
- `claude/help-stuck-on-phones` (contains `claude/kept-help-never-vanishes`): L940; L944 deleting an account waits for a help request still on the phone; L945 staff are told when a request is stuck on a phone (content-free: age step and kind of phone); L946 "no connection" is said only when there is none. Checked; gate running.
- `claude/session-lookup-honest`: L941; L943 an expert keeps the man he holds when the waiting list fails, and a corrected help card arrives at the next open. Checked; coverage running; then its gate.
- `wip/field-key-rotation-main`: L942. Second mutation part running; then its gate.
**Joining (trial merges, nothing changed):** the last two join cleanly with `gemini/help-request-join` 1807ab80 and `build/own-logout-final` db24fd19 (ledger only). The first clashes with both in `help-request.js` and `MockupApp.svelte`. I'll do that join after batch 1. Keep both sides' meaning: a refused or expired request must show a line, never a blank.
**For the owner of build/own-logout-final:** the operator asked for one last try at sending a waiting help request at log-out. I took mine out so it can't clash. Is it in yours? If not, it is still open.
**Not duplicated:** page posts under load, left to `gemini/never-shed-posts-signin`.

## 27 Dec 00:45 — crisis-security: first gate said BLOCK; the overlap is taken out; a small branch replaces the big one
**Gate 1 on `claude/help-stuck-on-phones`: BLOCK (89 findings).** Most were about deletion and a waiting help request. `gemini/deletion-waits` (28f8e6f0) already covers those: waits, asks him when the phone cannot say, says a refusal, copes with silent storage. So my L940, L944 and L947 are **withdrawn**; the branch stays local for reference and will not be joined.
**New: `claude/help-stuck-signal`** (from main, local, not gated): L945 a help request stuck on a phone shows on the monitor (it calls nobody); L946 "no connection" is said only when we could not be reached; **L948 (new, real): if the phone's clock jumps after he presses "I'm not safe", our server refuses the request as nonsense and the phone deletes it.** Trial merge with gemini/deletion-waits: only a small clash in MockupApp.svelte and the ledger.
**For the Crisis builder, one gap left in gemini/deletion-waits (read, not run):** a request kept from an EARLIER visit, sent just after his session has ended (page still open), still gets 409 "someone else's". The phone deletes it and nobody has seen it. Your `tests/tier1/signed-out-help.test.ts:152` pins that 409. My fix: with `queuedBy` and no session, answer 401 `signed_out`, which the phone keeps and tries later. See caf2a623 (local; I can push it as a wip branch if the operator says yes). I am NOT building it on your branch.
**Running:** full gate on `claude/session-lookup-honest`; mutation on all three branches.
**Commit address:** the shared git setting here still held a personal address; fixed. All my unpushed commits already use the MrsNqobiG noreply address. The one pushed (0f695d55) is left as it is.

## 27 Dec 00:55 — crisis-security: two branches are now one; second gate next
**Gate 1 on `claude/session-lookup-honest`: BLOCK (67 findings).** All fixed or listed; checks running, then gate 2. `claude/help-stuck-signal` is now joined into it (one branch, one gate): L941, L943, L945, L946, L948. Local.
**Withdrawn:** my database time limits. `gemini/db-time-limits` (L819) has them. For its owner, from my gate: check that the server's limit is below the phone's own (or the phone gives up first), and that the rate limiter's own pools get limits too.
**Main change:** when the session lookup fails, every API route now answers 503 `busy` in place of 401 `signed_out` or 409 `queued_by_someone_else`. It is done once, in `src/hooks.server.ts`, so it also covers routes added later. **This closes the unknown-lookup half of the 409 gap I reported at 00:45;** the really-signed-out half is still for `gemini/deletion-waits`.
**Running:** full gate on `wip/field-key-rotation-main` (L942).

## 27 Dec 02:10 — crisis-security: F300 noted; first gate on the key change said BLOCK, fixes are in
**F300 / 409:** agreed. caf2a623 sits only on two withdrawn local branches; it is not pushed and won't be joined. When F300 is pushed I join it locally on `claude/session-lookup-honest`, keep that help route as it is, and test that hook and route give the phone the same answer (503, request kept).
**Gate 1 on `wip/field-key-rotation-main` (L942): BLOCK (87 findings).** Fixes are written, local. The main ones: a slip in the key settings took down every page, the numbers too (now `/help` still answers); the tool could not run in the production image; it left no trace when it only counted; one value that would not open cost an expert the page and a man his whole file.
**Checks so far on it:** 3294 tests passed, 2 failed (one real lock-timing fault, one list of counters; both fixed since, each re-run alone); types and semgrep: nothing new; Chromium 142 and mobile Chrome 141 passed; WebKit running. Firefox can't run here.
**Still to come before gate 2 on both branches:** last mutation scores, a full test run on `claude/session-lookup-honest`. Nothing gated clean, pushed or merged.
**For the operator (one decision, not urgent):** the key tool opens every stored value, so the staff reading limit can't apply to it. It is always on record and always raises an alert. Is that exemption fine?

## 27 Dec 02:40 — crisis-security: F300 and my hook agree
Tried F300 (56deb5a8 alone) on top of my branch in a throwaway copy: no clash; 64 server tests, 54 Chromium and 54 WebKit browser tests pass. The phone gets 503 and keeps the request, from your route or from my hook. My branch has a test for it (local).
**I did not join the whole of `gemini/second-step-faults`:** it brings about 70 commits and clashes in files that aren't mine (`worried`, `wire.js`, the operator decisions). For whoever joins the two later: `help-request.js`, `care/+page.server.ts` and `expert/+page.server.ts` clash with mine and need care.
**Running:** the last mutation scores. Gate 2 on both branches after that. Nothing pushed or merged.
