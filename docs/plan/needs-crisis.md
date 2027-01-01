# What the full-features build needs from the Crisis & security builder

This branch does not change the crisis path, sign-in, stores or consent. Each need below blocks a feature here.

1. **Majita map (A13), its setting (ST-15) and "You're one of N majita" (ON-18).** They need a real count of today's check-ins.
   - Needed: when a check-in is stored, add 1 to a daily count by province in the analytics store, with no account id
     (design: `docs/plan/roles-walkthrough-2026-11-10.md`, "A13 map"). Decide how a man's second check-in that day avoids counting twice.
   - Needed: a setting to leave the map, and his province if he gives one.
   - For the operator: counted unless he opts out (19 Oct text) or only if he opts in (10 Nov design). Recommended: only if he opts in, because it is health information.
   - Until then the map stays labelled as demo data.
2. **Ask an expert (M5).** His questions and the answers can hold health information, so they belong in the clinical store, which needs a table there.
3. **`tests/e2e/expert-queue-paging.spec.ts`** counts a queue that other tests also fill, so it can be off by one in a full run.
4. **A consent record for showing a Plan to a brother (F12).** Today his yes, the time and the wording version are kept with the request, and in the audit log when he asks and when he takes it back.
   - Needed if the lawyer wants it: a `plan_backer` purpose in the consent records, as the grootman share has.
5. **`/recover`: a handle typed before the page is ready is wiped.** The field uses `value={...}`, which puts the starting value back when the page's script starts (proved on `/moderate` in F17, where the moderator's own words were lost).
   - Fix: `defaultValue={form?.handle ?? ''}` in `src/routes/recover/+page.svelte`. Guard to copy: "what the moderator types before the page is ready is kept" in `tests/e2e/fireside-weekly.spec.ts`.

## From F22 (22 Dec 2026)
- `/recover` should link to `/recover/cant-get-in` (ON-25): the page exists and nothing leads to it. Recommended: one line under the form.
- `/signin` should read `?next=` (checked with `buildSignInReturnHref` in `src/lib/welcome-recovery.js`), and a session that has ended should lead to `/session-expired` (N6), which already offers sign-in and Help.
- The joining path remembers, for that browser tab only (`mcsa.quiet` in session storage, removed when he has joined or logs out), that a man opened Help from the app before joining, so he gets no fanfare. It can't tell when he opened `/help` by its address or from the story page.

## From F34 (22 Dec 2026)
- **DONE (on main as SG3; checked here 24 Dec, F107).** Downloading his data (N35) and deleting his account (N36) must ask for his passphrase or passkey first (Δ199). Needed: `POST /api/me/export` and `POST /api/me/delete` that check it on the server, with the sign-in limiter. The two pages are ready for one more field.
- F34 added a `GET` to `/api/me/delete` (the day it becomes final) and two reads before the deletion for the goodbye page. If those fail, the deletion still goes through. Please look at them when you review the file.

## From F35 (22 Dec 2026): consent receipts
- **The app's own database login can change or delete a consent record and its wording.** Recommended: a migration that takes UPDATE and DELETE on `operational.consent_records` and `operational.consent_wordings` away from `mcsa_op_role`, as 0035 did elsewhere, with a Tier-1 test that both are refused and that deleting an account still works. Until then no screen says a receipt can't be changed.
- **A change made with no signal is dated when it arrives.** Send `queuedSeconds` for `/api/consent` from the offline queue, bound it on the server, and store it as `captured_at`. The receipt says "When we got it" until then.
- **The words kept are the server's words of that moment, not always the ones on his phone** (an old page, or a change that waited). Send the wording version with each answer and store that one if it is known.
- **The same answer can be kept twice** when the reply is lost. A reference per answer with a unique index, as 0030 does, stops it.
- `keptByPath` counts every man's kept items on a shared phone. A count for the signed-in man only would let the receipts page say whose change is waiting.

## From F40 and F41 (22 Dec 2026): after a check-in, and where he is signed in
- **`src/lib/server/checkin-today.ts` reads check-in times in the clinical store, never the feeling.** Please review it. `/api/me` now uses it too: "today" was counted from midnight UTC, so until 02:00 South African time yesterday's check-in counted as today's.
- **`clinical.checkins` has no index on the man or the time.** Recommended: `(account_ref, at)` and `(at)`. The question is asked every time the app opens.
- **How long a check-in waited on a phone is kept as text in `derived_from`.** A date column of its own would be safer than reading it back from the words.
- **A man who takes back his yes to health data still counts in that day's rounded number.** Taking him out needs his consent, in one store, compared with his check-in, in another. He is told no number himself.
- **A session holds no device name and no last use** (N39 asks for "Android phone, last used today"). Recommended: one word from a fixed list, set at sign-in, and the day it was last used. Never the browser's long line, an address or a place. The page tells him to go by the sign-in time until then.
- `src/lib/server/my-sessions.ts` ends a man's other sessions. Please review it with the rest of sign-in.
- **Please do this one first: a check-in can be lost on a phone that was signed out from elsewhere, or after the 12-hour session end.** `saveOrQueue` in `src/lib/MockupApp.svelte` treats a 401 as saved. Nothing is kept, the card says he checked in, and after the heaviest face no ticket reaches a person. The help numbers still show. The same goes for a consent change, a withdrawal included. The gap is older than F41, but signing out other phones makes it more likely.
  - Recommended: treat 401 like no answer, keep it under his handle as `/not-safe` already does, and say "You are signed out. Kept on this phone; it goes when you sign in again."

## From F42 to F44 (22 Dec 2026): log out, what waits, phone mode
- **A log-out with no signal cannot end the session on the server.** The phone notes that it is owed and ends it the next time the app opens (`src/lib/log-out-owed.js`). Until then the session stays open for up to 12 hours, but the cookie is only on that phone. Please review the note's handling of `/recover`.
- **`mcsa_named` is not set when he recovers his account.** Setting it in the recover action, as sign-in does, would let the phone tell his session from an owed log-out without help from the page.
- **`keptByPath` counts every man's kept items on a shared phone** (also under F35). "Not sent yet" therefore lists nothing until it knows who he is.
- **Battery saver never holds back** a request for a person, a check-in, a consent change, a block, a mute or a report. Only posts wait. Please check `src/lib/post-store.ts` `sendAll`.

## From F45 (23 Dec 2026): his passphrase before a download or a deletion (your PR 23)
- **The men's screens are ready for it and work with either server.** They show the passphrase field when the server answers `passphrase_needed`, and give the real reason for `passphrase_wrong` and `rate_limited`.
- **`src/routes/api/me/delete/+server.ts` will conflict.** Keep our GET, `ref`, `as`, the goodbye ticket and `too_late`. Run the `as` check before `refuseUnlessHim`, so a page left open by another man never uses up this man's tries. Run `refuseUnlessHim` before `requestDeletion`.
- **When it is merged:** take the 405 line out of `src/routes/settings/download-data/+page.svelte`, and give the tests that delete or export directly the passphrase: `leaving`, `delete-reply-lost`, `shared-phone`, `adversarial-api`, `privacy-checkin`, `settings-batch-11-part1`, `load-shed`.

## Ask an expert (HP-20 to HP-23, PR-20, PR-21): a place in the clinical store (23 Dec 2026)
- **Why it is with you:** what he asks a professional is health information (Data-Lifecycle type 7). It belongs in the clinical store, and only you add tables there. We did not put it in the operational store to get it done sooner. Until then the screens say plainly that nothing is sent.
- **What is needed:** one table of questions: the man's and the professional's opaque references, the type of professional, the question and the answer (each sealed with its own field purpose in `crypto.ts`), asked, answered and withdrawn times, his phone's reference so a repeat is stored once, and the provenance columns. Also its lines in the data download and the deletion cascade.
- **Rules to hold in the database:** at most 3 open for one man, each to a different type of professional (operator, 31 Oct); one answer each; only the professional he picked can open it, with no typed reason but logged each time (operator).
- **What the men's side will build on it:** sending, waiting, reading the answer and My questions, with specific consent asked first.

## From F46 (23 Dec 2026): Your week in check-ins (MJ-24)
- **Nothing on the check-in's own path changed.** After his tap, `saveCheckin` in `MockupApp.svelte` also puts it in an encrypted store on his phone, only if he turned that on. The check-in never waits for it. Nothing new is read from the clinical store.
- **Withdrawal:** taking the feelings consent back clears the picture at once on that phone, and on another phone at his next tap or when he opens the page.

## From the merge of `gemini/screens-build` (23 Dec 2026)
- **Builder notes on help pages.** Men can read "(§12.4)" on `/help/numbers` and on every error page, and "⟦CLINICIAN-UNSIGNED⟧" twice on `/help/someone-else`. The words are in `config/help-safety.v0.json`. Our check for builder notes (`tests/e2e/a11y.spec.ts`, from F22) fails on those pages, and `tests/e2e/help-numbers.spec.ts` line 35 asks for the marker, so the two disagree.
  - Suggested: "Official source and date check pending." and "What to say (draft guidance)". Keep the marker in the file's `status`, and let that test read it there.
  - Not changed here: help wording is the Crisis builder's.
- **The numbers on error pages add about 2.9 kB to the first visit.** `help-lines.js` brings the whole help config with it. Taking only `checkNotes` from it, and the copy button only where it is used, would give most of that back. Not changed here.
- **Settled by the merge of `main` (F51):** the app's own database login can no longer change or delete consent records. The passphrase before a download or a deletion is now asked by the real server.

## ST-11 and ST-12: research consent (asked 23 Dec 2026)
- The operator put ST-11 (Join a study) and ST-12 (Interview or group consent) back in the build on 23 Dec.
- Both record a consent of their own, with a wording version, that he can withdraw (ST-13). Consent records are yours.
- **Needed:** a consent purpose for each (a study, an interview or group), stored and withdrawn through the consent service, with the receipt (N34, ST-19). The wording is for the ethics reviewer and the lawyer.
- **Until then:** this session builds the pages up to the consent step and marks them `blocked`, not `works`.

## BM-27: the optional reason line on a course vote (asked 23 Dec 2026)
- The screen list gives the vote an optional one-line reason, "pre-sorted like any post".
- The pre-sort is yours. A free-text box without it would be a place where a man's distress goes unread, so the box is not built.
- **Needed:** a way to send a short line through the same pre-sort and review queue as a post, without publishing it.

## From the merge of `main` 83717f9 (23 Dec 2026)
- **`saveOrQueue` in `src/lib/MockupApp.svelte` takes a third, optional argument** (`refused`, called with the server's reason when the answer is a refusal). Your F40 made a refusal return nothing, and the week picture (my F46) must know when a check-in was refused for consent, so it can clear itself. Nothing else calls it. Say if you would rather carry this another way.
- **Consent receipts (`src/lib/server/receipts.ts`) are still my F35 version, as in the earlier merge.** I added your `ask_expert` label, and kept it off the list's titles (like a help request) so the list does not say he asked a professional something. Say if that is wrong.
- **`config/ask-expert.v0.json` is yours now.** The copy for Gemini's demo screens that had that name moved to `config/ask-expert-screens.v0.json`; it goes when HP-20 to HP-23 are built on your store.

## A test of yours that can fail by chance (seen on CI, 24 Dec 2026)
- `tests/tier1/ask-expert.test.ts:86` checks that the sealed bytes do not match `/synthetic|knee|gp/i`. Sealed bytes are random, and the two letters "gp" turn up in them now and then: on PR 43 (`131c190`) the bytes held "£GPrj" and the test failed. Nothing was leaked.
- **Suggested:** check for the whole words that were typed (longer than two letters), or check the bytes are not the plain text. I have not changed your test.

## A Help-screen test of yours failed once on CI (24 Dec 2026)
- `tests/e2e/signed-out-help.spec.ts:82` ("no signal at start, then signal, the start-up answer landing first"), mobile Chrome, PR 57 commit `cc679cc`: waited 120 s for `[data-host="help-not-safe"] button` after `goto('/?screen=help')` with `/api/me` aborted. The button never appeared.
- The page snapshot shows the help numbers were on screen. Only the "not safe" part was missing.
- Seen once, not reproduced here, nothing of yours changed. That branch does not touch the Help screen or this test.

## The claim-button test failed once on Safari's engine (24 Dec 2026)
- `tests/e2e/claim-repeat.spec.ts:11` (L127), WebKit, PR 47 commit `d58d76f`: after the press the Claim button was still enabled; the test expects it disabled with "Claiming…".
- A reading, not measured: the test presses right after `goto('/expert')`; if the press lands before the page's script has attached, nothing marks the button as waiting. A real press in that moment still sends the plain form. Yours to confirm, since it is the claim step of a help request. Seen once; nothing of yours changed.

## The Help-screen test above failed a second time, and the speed budget once (24 Dec 2026)
- `tests/e2e/signed-out-help.spec.ts:82` again, now Firefox 3/3 on PR 43 commit `69fca22` (first: mobile Chrome on PR 57). Same line 95: the "not safe" button never appeared within 120 s. Two browsers, two branches, so less likely the machine.
- Where to look: `src/lib/mockup-runtime/wire.js:863` shows the button only when `host.signedIn()` or `host.hintedOffline()` is true (and no ticket is sending or queued). The test aborts `/api/me`, so it depends on `hintedOffline()`. If the hint that someone was signed in on this phone is written only after some earlier answer has landed, the test can reach the Help screen before it exists. A reading of your code, not measured; nothing of yours was changed.
- If that reading is right it also matters for a real man: with no signal at start-up, whether he is offered "I'm not safe" depends on that hint being on the phone.
- `tests/e2e/interaction-latency.spec.ts:54` ("I'm not safe right now": tap to numbers within 200 ms at 4× CPU slowdown) measured 216 ms once (Chromium, PR 47 commit `d58d76f`). It passed on every other Chromium run that day. One reading on a shared machine; listed so a second one is recognised.

## The "I'm not safe" speed check read 216 ms a second time (24 Dec 2026)
- `tests/e2e/interaction-latency.spec.ts:54`, Chromium, PR 59 commit `53b3633`: 216 ms against the 200 ms limit, the same figure as on PR 47 commit `d58d76f` earlier that day. Passed on every other Chromium run of the day (about a dozen).
- Two readings of exactly 216 suggest the figure moves in steps (the browser reports these times in 8 ms steps, and a painted frame is about 16 ms), so the screen normally sits one step under the limit and one late frame puts it over. That is a thin margin on the crisis path, whatever the machine.
- Not from this stack: against PR 5's head, the men's branches change one line in `src/lib/MockupApp.svelte` (the Learn "what you earned" line, F87, after the first reading) and nothing else under `src/lib/mockup*`.
- Yours and the CI builder's to judge: is the tap really that close to 200 ms on a normal run (the test writes the figures to `test-results/interaction-latency.json`), and if so, what on the crisis screen can be made cheaper. Nothing of yours was changed; the limit was not raised and the job was not re-run.

## Ask an expert: the same send twice at once can be told "one open" (24 Dec 2026)
- `tests/tier1/ask-expert.test.ts:162` failed on CI (build-audit-test, PR 43 commit `fbe1c63`): of two identical sends made together with the same `clientRef`, one got `{ ok: true, id }` and the other `{ ok: false, reason: 'one_open' }`. The test expects both to get the same answer. 1 failed, 2,910 passed. Not the chance "gp" match noted above (that was line 86).
- Where, read from your code (`src/lib/server/ask-expert.ts`): the second send runs `sent()` at line 72 before the first has inserted, so it finds nothing; the first then inserts; the second's open-types query at line 75 now sees an open question of that type and returns `one_open` at line 77 without asking `sent()` again. The catch at line 90 already does the right thing for the insert race (`(await sent()) ?? one_open`); line 77 does not.
- Suggested, yours to judge: at line 77 return `(await sent()) ?? { ok: false, reason: 'one_open' }`.
- Why it matters to the screens I build on this store: a man on a poor line whose phone sends his question twice would be told he already has one open, as if his question had not gone. I will build the Ask screens to treat `one_open` straight after a send with the same `clientRef` as "check my questions", and say so here when done. Nothing of yours was changed.

## Ask an expert screens are built on your store (F95, 24 Dec 2026)
- Pages: `/ask-expert`, `/ask-expert/sent`, `/ask-expert/[id]`, `/ask-expert/mine`, `/expert/questions`, `/expert/questions/[id]`. `src/lib/server/ask-expert.ts` is unchanged.
- The double send above: the ask page calls `askExpert` once more with the same input when it gets `one_open` and has a `clientRef`. If you fix line 77, that second call can go.
- Asked of you, when it suits: (1) a link from `/expert` to `/expert/questions` (the notice a professional gets has no link either: `notify(pro.id, 'System', lines.questionAsked(), null)`); (2) a link in the answered notice to `/ask-expert/mine`.

## MJ-14 "I'm worried about him" still sends nothing (noted 24 Dec 2026)
- `/worried` is a plain page that points to the help numbers and says nothing is sent. It stays a stub.
- Why I have not built it: a worry about another man is a distress item about a third person. It belongs in the human review queue on your side, never in the rule-break queue (`src/lib/server/reports.ts`), and it needs a store, a reader and wording that a clinician and a lawyer sign.
- Asked of you: one function to hand a worry to the review queue (who he is worried about, a short optional line, never shown to that man). I will build the screen on it the same way as Ask an expert.
## Safari's engine draws no frame on the crisis screen while the app's code is still arriving (measured 24 Dec 2026)
- How: `/?screen=crisis` opened cold in Playwright's WebKit with every `/_app/immutable/**/*.js` held back. `requestAnimationFrame` did not fire in 6 s. The same on `/?screen=settings`, `/?screen=home`, `/?screen=help` and `/` fired at once.
- What differs: the crisis screen has 144 letters of text at that moment; the others 383 to 1,477. Safari's engine holds back its first paint of a page with little on it while more files are expected. I have not proved that this is the reason.
- Not measured: whether a man on a real iPhone on a slow line sees a blank screen there. A screenshot could not be taken (it waits for the same frame). Worth one look on a real iPhone with the line throttled.
- My test that tripped on it (`tests/e2e/early-tap-counts.spec.ts`, F93) now sends its press without waiting for a frame (F97). Nothing of yours changed.

## Two meanings of `operational.profiles.province` (found 24 Dec, merging main 4936ef19; F104)
- Your 0055 uses `profiles.province` for the map count and erases it on a no. Our 0077 (F23, not on main yet) had used the same name for the province a man shows on his profile.
- We renamed ours to `shown_province`; nothing of yours changed. Please keep `province` for the map only. `tests/tier1/profile-and-map-province.test.ts` holds the two apart.
- The data download now gives both as `provinceOnProfile` and `provinceForTheMap` (`src/lib/server/rights.ts`). Your map test still passes.

## Moods on the Majita map (operator, 24 Dec: "i want it populated with individual mood dots")
- **Recorded in** `operator/OPERATOR_DECISIONS_2026-10-19.md`, 24 Dec section. The operator answered one on 24 Dec: dots only in a province where 10 or more men checked in that day ("Only 10 or more"). The second too, on 24 Dec: a dot is placed by province only, never closer ("Province only"). Nothing is open with the operator now.
- **Needed from the Crisis and security builder (both questions are answered):**
  - `GET /api/map` to give, for each province with 10 or more counted men that day and no other, the moods of that day's counted check-ins (a list of mood words, shuffled, no times, no ids). The rule is kept on the server, so the moods of a small province never leave it.
  - A new consent wording that names his mood, with its own version, so a man who said yes to the count alone is not shown with a mood he never agreed to share. LAWYER-UNSIGNED.
  - The count is in the analytics store and the mood in the clinical one: the mood must be de-identified at capture, as the count is.
- **This session will build** the dots on `/majita/map` from that answer, each dot with its mood word as well as its colour. Nothing is built on the screen until the server has it.
## A test of yours fails by chance (F112, 24 Dec)
- `tests/tier1/ask-expert.test.ts`, "asks, opens, answers": it searched the sealed bytes for `/gp/i`. Random bytes hold those two letters about once in a hundred runs (seen in CI on PR 67). On the men's stack the sealed bytes are now searched for the words only, and the plain records still for "gp". Main still has the old line.

## Your map-count test can miss the count on a slow machine (F113, 24 Dec)
- `tests/tier1/map-count.test.ts` waited a fixed 150 ms for `countOnMap`, which runs after the check-in answers. Seen failing in CI on PR 59 (two tests; the late count also leaked into the next test). On the men's stack the test now follows each count to its end. Main still has the fixed wait. No product change is needed.

## A yes to the map is saved in two steps (found F114, 24 Dec)
- `setMap` records the consent, then updates `profiles.province` in a second query. `countOnMap` running between the two reads "on" with no province and counts him under `'none'` for the day. Seen in a test (two of eight men). Small: one man in the wrong row, nothing personal. One fix: write the province first, then the yes; or both in one transaction.

## Game-day drill: the first request after the database drops every connection answered 500 (CI, PR 57, 24 Dec 22:12 UTC)
- `drills` → gameday "connections dropped mid-claim (as in a database restart)": 5 app connections ended; the next request 500 in 7 ms; help with numbers, the claim and the sweep were all right. Eight other conditions passed. Seen once; not on the men's stack's diff. One reading: the pool hands out a connection the database has already closed, once. Yours to judge whether that first request should be tried again on a fresh connection.

## Sign-in should take a man back to where he was (F123, 25 Dec 2026)
- **What:** `/session-expired` (N6) builds `/signin?next=<page>` with a checked, same-site path (`validateReturnTarget`). `/signin` ignores `next` and always goes to `/signin/next`.
- **Asked for:** after a good sign-in, go to `next` when it passes the same check (and only for a member; staff keep their own landing). The MFA step would need to carry it too.
- **Worked around:** the N6 page no longer promises "right where you were"; it says "Sign in again to carry on."
- **Also:** the page cannot tell a time-out from "signed out on another phone" or a changed passphrase, because a 401 does not say which. If the server said which, N6 has words ready for each (`?reason=expired`, `?reason=elsewhere`).
## On Safari in CI the member never saw "Sent to the on-call team" (PR 83, 25 Dec 03:18 UTC)
- `tests/e2e/demo-rehearsal.spec.ts:75` on WebKit, part 1 of 2: after he tapped "not safe" the help numbers showed, but `[data-host="ticket-status"]` never appeared within 15 seconds. The server log at that minute shows `tier1_timeouts_swept` (3) and `tier1_unclaimed`/`fallback_fired` alerts, so tickets were being made around then.
- Not shown locally: 4 of 4 on WebKit on the same head. The pull request it showed on touches only Edit profile picks. Cause not found. Seen once; listed here so it is not lost.

## The private crew theme needs its own consent before it can come back (review of PR 5, F131, 25 Dec)
- "Steadier habits & anger" (`config/crews-community.v0.json`, `sensitive: true`) says something about a man's health or conduct by his being in it. `matchCrew`, `joinCrew`/`addMan` and `requestCrew` wrote it with no specific consent. Consent records are yours, so I did not add a purpose: the theme is switched off (`"open": false`; refused on the server by every way in; men already in such a crew stay).
- To bring it back: a specific, withdrawable consent purpose with its own wording version, checked on the server before each of those three writes; withdrawing it takes him out of the crew and drops his wait. The wording is for the lawyer.

## Crew chat: nobody is alerted when a man without the crisis consent writes heavy words (review of PR 5, F131, 25 Dec)
- `presortForReview` returns early without `crisis_features` consent. That is the rule (consent gates data use), and I did not widen it. The crew chat's own line now says so for that man ("Nobody at MCSA is alerted by what you write here: if you need a person now, open Help") and the help offer still shows on the phone. Named so you know the line exists and reads the consent through `hasConsent` (read only).

## Ask an expert: a new yes does not reopen old questions (F139, 25 Dec 2026)
Done on `build/men-ask-expert`, for you to know: `src/lib/server/ask-expert.ts` `stillAgreed` now also asks when the question was asked. One he asked before he last took his `ask_expert` yes back stays closed to that professional, although he may have agreed again since. He can still read it himself. Still open, for a clinician: what happens when a question shows danger (`config/prelaunch-gates.v0.json`, `ask-expert-danger`).

## A link to "My safety plan" from the help side (F152, 25 Dec 2026)
- `/safety-plan` works on `build/men-safety-plan`. HP-01's design lists it from Help. I did not touch `/help`: it is yours and must stay plain and small. If you want the link, one plain line is enough: it opens with no signal once the app is installed, and carries the help lines itself.
- For the clinician: the six titles and prompts in `config/safety-plan.v0.json`.

## The privacy notice says "No real name" (F155, 25 Dec 2026)
- The operator said yes to a man sharing his real name and area with one professional he has booked. "What we collect" in the design's privacy notice (`src/lib/mockup/logic.js`, about line 385) says "No real name". That stays true for a man who does not share, and is not the whole truth for one who does.
- I did not change it: the notice is versioned consent wording and yours. It needs a line such as "unless you choose to share it with a professional you booked", approved by the lawyer with the consent words (`config/share-details.v0.json`; gate `share-details-lawyer`).

## The voice on the help numbers page (F154, 25 Dec 2026)
- `/help/numbers` stops the reading voice only when its component is taken off the page. A full page load (any plain link) can leave some browsers reading. `endOnLeave` in `src/lib/access-prefs.js` now covers voices started with `speakLines`; please check that page uses it.

## URGENT: the distress word list misses the plainest words for suicide (found with F196, 25 Dec 2026)
- `config/lexicon.v1.json` has nine distress terms. Checked with `presortWith`: "I want to kill myself", "I want to die", "suicide" and "end my life" give no match; "I want to end it all" does. A post with only those words offers no help card and puts nothing in the distress queue, also when he gave the crisis consent. The Help route and the report button still work.
- I did not add words: the list is yours and a clinician signs it. Recommended: a clinician-approved list of explicit phrases before any man uses the app, and a test that fails when one of them gives no match.
- Room auto-rules (F196) hold a post for a link or a listed scam phrase. They never read the distress side, and the distress check runs on a held post as on any other (`tests/tier1/held-posts.test.ts`). Holding posts about anger or harm at home is yours to decide and is not built.

## Your forms with no signal (F215, 25 Dec 2026)
- `/signin`, `/recover`, `/mfa`, `/mfa/enrol`, `/review`, `/care`, `/expert`, `/expert/care/[id]` and `/expert/alerts` send their forms the browser's own way. With no signal the page is swapped for the browser's error page, and what was typed (a reply to a man, a reason) can be gone.
- Every other form is done. The same guard is one line for a page: `<PlainForms />` (`src/lib/PlainForms.svelte`), or `use:enhance` from `$lib/enhance`. I did not add it to yours: it asks `/api/health` for up to 8 seconds before it sends, and whether a reply to a man in distress may wait that long is for you to decide. `tests/unit/form-sends.test.ts` lists your nine; take a page off that list when it has a guard.

## The status line on the on-call desk (F220, 25 Dec 2026)
`/expert` is yours, so the staff status line is not on it. To add it: in the load, `status: await statusLine()` from `$lib/server/staff-status`; on the page, `<StatusLine status={data.status} />` from `$lib/StatusLine.svelte`, below the heading. It is one sentence with a link to `/staff/status`; it never fails and never waits more than two seconds.

- **F224, for your information (25 Dec):** `src/app.css` has one new rule for `.plain-numbers .pn-num`, only when a man has bigger text on: at double size the number was wider than a 320 px screen, so it may now break between its groups of digits. `PlainNumbersBlock.svelte` itself is not changed. If you would rather have it in the component, move it there and take the rule out.

- **A demo label on a help request (AD-16, F244, 26 Dec):** in a hallway test "I'm not safe" must show the real numbers and a clearly labelled demo ticket (operator decisions, "Hallway test: no live crisis"). `/admin/demo` cannot do this: tickets are yours. Suggestion: when `clinicalRules().mode === 'demo'`, mark the ticket as a demo one where it is made, and show that word on the on-call desk and in the man's line. Until then `/admin/demo` tells the presenter that requests are not marked.

## Sign-in and the way back in (F259, 26 Dec 2026)
Both work (`tests/e2e/front-door.spec.ts`). Three small things on your page `/signin`, none urgent:
- After a wrong passphrase his handle is gone and he types it again; `/recover` keeps it (`form.handle`).
- The line that says it did not match has no `role="alert"`, so a screen reader does not say it; on `/recover` it does.
- With no signal, `/signin`, `/recover` and `/mfa` do not say "Sign-in needs signal", which the screens list asks for.
**Correction to the F220 note above:** since F257 the staff status line shows on `/expert` by itself, right after the help link. Only `/review` is without it: copy `src/routes/admin/+layout.svelte` and `+layout.server.ts` there to add it.

## How many cases a professional holds (F343, N45, 27 Dec 2026)
The clinical lead can now set how many men one professional has in hand (`src/lib/server/case-cap.ts`, `inHand(expertId)`: `full` is true at the number). It works for sessions. **Claiming a ticket is yours and does not ask it.** The screens list says "above the case cap, new cases go to others or the backup". My advice, for you and the clinician: never refuse a tier-1 claim; for the other tiers show "You have N of M in hand" beside the claim button and let him claim all the same. Nothing breaks if you leave it.

## The end of an on-call shift (PR-51, 28 Dec 2026)
PR-51 asks that "End shift" takes a professional off call, shows counts of what they handled, and waits until every open case is handed over. I did not build it: handing over (PR-18) and going off call are on your branches. When those are in main I can build the page on top of them. What I need from you: one function that lists the cases a professional still holds (ids and times, no words), and one that hands a case over.

## `crisis-retry.spec.ts` "two lost attempts" counted four sends once in Firefox (28 Dec 2026)
Not a fault in the app, and I did not change your test. `advance()` moves the page's clock one second for every 25 ms of real time, so 12 page seconds pass in 0.3 real seconds. On a busy machine an answer can take longer than that. The phone then stops that attempt and sends again, as it should, with the same reference. The test expects exactly 3 sends. It failed once in a full run with three workers and passed 10 of 10 by itself. A way to fix it: stop the clock while an attempt is on its way to the server.

## A question for a live talk that sounds like distress (MD-28, F387, 28 Dec 2026)
A moderator can say "He may need help" on a question a man sent ahead of a talk (`/moderate/questions`). The man is offered the help page. Nothing reaches `/review`, because `clinical.review_items` needs a post. MD-28 says such a question goes to the distress queue. What I need from you: a way to put words that are not a post on that queue (the question's id, the man's account, and the words read from `operational.talk_questions`), and what `/review` shows for it. When it is there I call it from `decide()` in `talk-questions.ts`. Real use is blocked until then (`talk-question-help-clinician`).

## A man's phone reminders end with a log-out (F392, 28 Dec 2026)
- `service-worker.ts` sees every `POST /api/auth/signout` and tells `/api/reminders/forget` this phone's push address. Please keep that when the log-out changes. A log-out that never sends that request, or a page the service worker does not control (a hard reload), leaves the phone on the server's list: he would go on getting "You have something waiting in MCSA."
- If you would rather do it inside the log-out itself, the route asks for no session: `{ "e": <endpoint> }`, and `alone: true` means the browser may unsubscribe. Never unsubscribe on `false`: staff alerts use the same address.

## `just-joined-hint.spec.ts:100` read a mark that was already used up (Firefox, 28 Dec 2026, and again 29 Dec)
Not a leak, and I did not change your test. In a full Firefox run on 68dd292d it failed at "one answer in both": `mcsa_here` was there and `mcsa_named` was not. The second man's Home had already opened (the page picture shows it), and a page takes `mcsa_named` out once it has set the last man's things aside, as `named.ts` says. `signInOnly` counts on the next page not running yet, and on a busy machine it does run. The run stopped there, so the later checks (that he sees nothing of the first man's) did not run that time. My advice: read both marks from the `Set-Cookie` lines of the sign-in answer, so it no longer depends on time.
29 Dec: it stopped at the same line in a full Firefox run on e3586833, and in 1 of 3 runs on its own on 3ea01a38. The other two ran to the end and passed, so the second man saw nothing of the first man's. It is now often enough to turn the Firefox checks red.
30 Dec: the same line again in Firefox part 2 on 896ba3ee (the other 502 passed). Repeated 8 times on its own on a busy machine: 5 ran to the end and passed, 3 stopped at that line. No run found anything of the first man's with the second.

## `early-press-stuck.spec.ts:148` stopped once at "answered: crossed off" (Firefox part 1 on 4732d282, 30 Dec 2026)
Once in a full run on a busy machine; then 24 of 24 passed on their own. The test expects the queue to have answered before the page is left, and looks once. My reading, not proved: the queue answered later than that, so the note that it was still opening was true. I changed nothing; it is your test.

## The heavy-day card can lead to his safety plan now (MJ-03, HP-13; 28 Dec 2026)
The list wants "My safety plan" on that card, and N24 has been built since (F152): `/safety-plan`, kept encrypted on his phone, and it opens with no signal. The journal's own help card links to it already (`journal-safety-plan.spec.ts`). In `HelpMore.svelte` it is one more link in the heavy part, under Talk to someone. It is your screen, so I left it. Mind the size: the saved scripts stand at 519.6 of 520 kB.

## The monitor can open two incidents for one problem (28 Dec 2026)

- `openIncident` in `src/lib/server/monitor.ts` looks for an open incident, then adds one, with nothing between. Two servers looking at the same moment can each add one. Read, not seen happen, and not tested.
- What would settle it: a unique index on `monitor.incidents (detector) WHERE status = 'open'` and `ON CONFLICT DO NOTHING`, or one look at a time. Yours to decide; I changed nothing.

## Two pages with no way in (F422, 29 Dec 2026)

- `/recover/cant-get-in` (ON-25) works, but nothing links to it. The list wants it reached from `/recover` or `/signin`: one link there, "I have no code and no passphrase", would do. Those pages are yours, so I changed nothing.
- `/welcome/no-signal` (ON-26) is linked from nowhere, and which of its two notes shows is decided by `?card=` in the address, not by what the phone holds. A first visit with no signal is the worker's moment. Either the worker shows it, or it can go. Yours to decide.

## Reading the numbers page aloud (F432, 29 Dec 2026)

`/help/numbers` reads aloud with whatever voice the browser picks. On some phones that voice lives on a company's servers, so the words are sent away to be spoken, it costs data, and it fails with no signal. Nothing of the man's is in it: only our own words and the published numbers. What I recommend: ask the phone for a voice of its own first, as `src/lib/read-aloud.js` does, and say so when there is none. The spare keys (`SpareKeysTools.svelte`) already use only a voice on the phone, but have no Pause; `src/lib/look/ReadAloud.svelte` can take their place. I changed neither: both pages are yours.

## One line on the professional's front page (F445, 29 Dec 2026)

On `/expert`'s front page the line "… shared his name and area: open it" can be wrong now: a man may share only one of the two. Suggested words: "… shared something with you: open it", as on `/expert/bookings`. Then change the same words in `tests/e2e/share-details.spec.ts`.

## The "nobody is on call" check counts people who are leaving (F461, 29 Dec 2026)

`roster_empty` in `src/lib/server/monitor-core.js` counts every row of `operational.on_call` that is switched on. It doesn't ask whether that person is still a checked professional, or whether his account is being deleted. The alerts themselves do ask (`alert-outbox.ts`). So the check could say somebody is there when no alert would reach anybody. Since F461 and F183 the row is switched off when his role ends or he asks for deletion, so a new case should not happen. What I recommend: use the same rule in the check as in `alert-outbox.ts`, so the two can never disagree. That check is yours, so I changed nothing.

## The distress review queue stops at 50 without saying so (F487, 30 Dec 2026)

`/review` reads the 50 oldest open items and shows them as if they were all. With more than 50 waiting, the newest ones are on no reviewer's screen, and nothing says so; the staff home counts them all, so the two numbers can differ. What I recommend: read one more than is shown and, when there are more, say at the top how many are waiting in all and that marking one reviewed brings up the next, with a "Show more" link (`?why=…&pages=2`). `pagesOf(url)` in `src/lib/server/http.ts` reads that number safely. A test: 52 open items, the page says 52, the second page holds the newest.

- **`watch-log-out.spec.ts:47`, Safari's engine, once in a full run on b5ff40b0 (30 Dec 2026).** The test presses "I'm not safe right now" as soon as the button is there. On a busy machine that was before the app's own code was running, so the early-press way took over (F63): the plain help page with the numbers opened, as it should. The test then waited 8 seconds for the question that only the app shows. I read it as a fault in the test, not in the app: it could wait until the app is ready before it presses. The press itself is covered by `early-press-stuck.spec.ts`. I have not touched the file and have not repeated the test yet.

- **F518, Privacy centre (S2):** the "feelings" card comes in when `/api/consent` answers and pushes everything under it 225 pixels down on a small phone. "Download your data" stands where the withdraw button lands. A confirmation follows, so one wrong tap withdraws nothing. Recommended: put that card under the list, or show it from the start with its state still loading. (31 Dec 2026)
