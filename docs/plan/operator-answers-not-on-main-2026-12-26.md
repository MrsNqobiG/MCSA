# Operator answers that main does not have (26 Dec 2026)

**Limits first.**
- Read by eye and by searching the code. Nothing was run, nothing was changed. "Not built" means I found no code for it on main or on the named branches.
- Compared with main `f873c290`. Every `operator/` file and `CLAUDE.md` on every branch was compared, and `status/operator-answers.md` on `kb/vault`. Answers that stand only in a ledger entry or a config note were not searched for.
- Most November and December answers were passed on by a supervisor session. The words in quotes are as recorded there, not seen in the operator's own message.
- Left out, because the Crisis builder has it: deletion while a help request is open (29 Nov, 30 Nov, 6 Dec, 8 Dec, 16 and 17 Dec answers on that subject only).
- "(Rec)" stands for "(Recommended)": the operator picked the offered option.

Sources: **A** = `operator/OPERATOR_ANSWERS_2026-11-08.md` on `wip/delete-keeps-ticket` (and, where named, the same file on another branch). **V** = `status/operator-answers.md` on `kb/vault`. **D** = `operator/OPERATOR_DECISIONS_2026-10-19.md` on a newer branch.

## 1. Where the live code does something else (check these first)

| Date | Asked | The operator's words | Main today | Status |
|---|---|---|---|---|
| 29 Nov (A) | A help request still sending when he logs out | "Let it complete" | `dropTicket()` and `wipeDevice()` in `src/lib/MockupApp.svelte` stop the retries and delete the kept copy. The log-out panel does warn him first. An attempt already on the wire may still arrive | **Not built.** The log-out fix (`gemini/log-out-help-kept`, `build/own-logout-only`) keeps a request made *during* a log-out, not one made before it |
| 30 Nov (A) | A new request while the log-out talks to the server | "Hold the log-out for it (Rec)" | The log-out stops only when the server did not answer | **Partly on main;** closed further on `gemini/log-out-help-kept` (F261) |
| 30 Nov (A) | "Log out anyway: my help request will not be sent" | "One more try first" | He is warned, no last try | **Not built.** Old code on `wip/delete-keeps-ticket` |
| 30 Nov (A) | Deleting while a request is unsent | "No, deletion waits" | Deletion goes ahead and stops the request | **Not built.** Same old branch |
| 30 Nov (A) | The phone can't read its own storage | "Ask him" ("Did you ask for help in the last few minutes?") | General warning about journal and goals; that question is not asked | **Not built.** Same old branch |
| 1 Dec (A) | An older kept request when a newer one arrived | "wait and date them" | Dated: each request carries the time he asked. Log-out does not wait for it | **Half built** |
| 30 Nov, 1 Dec (A) | "I'm not safe" when the sign-in lookup fails | "do both" (send at once without a name, and keep trying as his) | Answers "try again" (503); nothing goes until the lookup works | **Not built.** Old code on `wip/ticket-lookup-glitch` (L399). The 23 Dec section on main says a failed check is "still 'try again', never 'signed out'", but that is the record's wording around "Yes, send it", not an answer about this. **Ask which stands** |
| 28 and 29 Nov (A) | What deletion leaves on the phone | "sign out keeps crisis card"; "Yes, deletion keeps it" | Deletion clears every cache, the crisis card too, and removes the worker. The next page he opens with signal ("Go on" to /goodbye) should save the card again, because SvelteKit registers the worker on every page; not tested. If he closes the app first, there is no offline card | **Not built,** though main's own copy of A records it (line 198). `docs/gate0/05-device-storage-policy.md` still says the opposite. The 25 Dec entry "Deleting an account still clears the whole phone" is the builder's note about records, not a new answer on the card |
| 1 Dec, 8 Dec (A) | Goal sharing after he asks for deletion | "Stop sharing at once (Rec)"; "Refuse new shares", "Grootman deleting too", "Stay stopped on cancel" | `grootman.ts` never looks at the deletion date: his grootman keeps reading the goals for 30 days, and new shares are accepted | **Not built** on main, `build/pro-supervision`, `build/review-fixes` or `gemini/crisis-review-fixes`. V has 8 Dec "From now on (Rec)" and 17 Dec (default 4 accepted: shares stay hidden from a returning grootman until each man shares again) |
| 1 Dec (A) | The help page after a refused request | "option 1 + or try again" | The line is cleared; he is told nothing | **Not built** |
| 28 Nov (A, `wip/ff-sw-proxy` and 8 others) | A kept request refused because Crisis features is off | "Take him to help"; both "not sent" lines approved "as written" | A kept request refused for consent goes quietly; the page is not opened | **Not built.** Old code on `wip/ff-sw-proxy` (L324) |
| 30 Nov (A, `wip/ff-sw-proxy`) | A refused request the phone could not save | "Build + mark clinician-unsigned" | No such line | **Not built.** Old code there (L397) |
| 8 Dec (A) | The expert's urgent list under a flood | "Pages, never hidden (Rec)": newest first, 50 a page, the total, a link to older ones; 6 Dec "All urgent shown, newest first (Rec)" | 50 a page, the total and the next page are there. Order is Tier 1 first, then the **longest waiting**, not newest | **Half built.** The order differs; ask whether longest waiting is meant to stay |

**Against my two branches.** `gemini/taken-requests` (13b52ecb) fits "never hidden": a professional's own taken requests are no longer cut at 20. It has no pages, because it shows them all. `gemini/booking-lists` (dbc7118b) is about bookings, which the answer does not mention; it follows the same idea.

## 2. Staff areas and the refusal log

| Date | Asked | The operator's words | Status |
|---|---|---|---|
| 26 Nov (A) | One deny-by-default rule in front of /verify, /expert, /moderate, /review and /admin | "Yes, all staff areas" | **Not built** as one gate. On main each page calls `requireStaff`, and `scripts/audit/staff-authz.mjs` fails the build if one does not. Old code on `wip/staff-deny-default` |
| 26 Nov (A) | The page a refused person sees | "Website look, 5 languages" | **Not built** (its style file exists: `look-static.ts`) |
| 26, 29 Nov (A) | Log refused attempts | "Yes, audit event"; "log EVERY refused attempt" | **Not built:** a refusal is a 403 and nothing is logged |
| 30 Nov (A, `wip/staff-deny-default`) | A flood of refusals | "Cap per account (Rec)" (replaces "log EVERY" for volume); "Add a per-IP bound"; "Crisis only pages (Rec)"; "Count them together (Rec)"; "Don't know: make it safe (Rec)"; "find a clever way for us to have our cake and eat it" | **Not built.** Same old branch (L395, L398) |
| 30 Nov (A) | The security console watches members' refused staff-page attempts | "Yes, watch member attempts" | **Not built** (L401 on the old branch). Replaces part of the 10 Nov "never watched" line |

## 3. Account deletion, apart from an open help request

| Date | Asked | The operator's words | Status |
|---|---|---|---|
| 31 Oct, 16 Dec (V) | Confirm it is him before deletion | "Accept all ten", no. 1 | **Built on main** by passphrase (F45) |
| 8 Dec (A) | Cancel during the 30 days | "Build the cancel (Rec)" | **Built on main** (`/settings/keep-account`) |
| 8 Dec (A) | Sign-in once the purge has begun | "Refuse sign-in (Rec)"; a second Delete keeps the first date | The first date is kept on main. Refusing sign-in during the purge: **not built** (the purge holds the row's lock instead) |
| 8 Dec (A) | Keep his data for research if he says yes | "Anonymised, for research"; "Own unit, next (Rec)" | **Not built.** Its words come from the operator or a lawyer |
| 16 Dec (V) | No posts while a deletion is planned | "Accept all ten", no. 5 | **Not built** in `posts.ts` |
| 16 Dec (V) | A professional who asked for deletion is not on call | no. 4 | **Built on main** (`alert-outbox.ts`) |
| 16 Dec (V) | The professional is told when a deletion removes what he holds | no. 7 | **Not built** |
| 16 Dec (V) | A second phone clears his journal when it learns he is signed out | no. 8 | **Not checked in full**; belongs with the log-out fix |
| 16 Dec (V) | Longest log-out wait | "Keep 68 s", then 17 Dec default 2 (19 s and 62 s) | **Replaced:** main's log-out has no such waits |
| 17 Dec (V) | Database ends any statement at 8 s, an idle transaction at 15 s | "you recommend one" | **Not built, and the work is lost to us:** commit `aad9444` is on no branch on GitHub |

## 4. The help card, security and tools

| Date | Asked | The operator's words | Status |
|---|---|---|---|
| 29 Nov (A) | How long a browser may keep /help | "Keep 24h (what's built)" (replaces "shorten it") | **Built on main** |
| 30 Nov (A) | The 30-day fallback on /help | "Keep the 30-day fallback" | **Built on main** |
| 29 Nov (A) | Check an iPhone with the connection cut | "put it on my to-do list" | Human task, still open |
| 22 Nov (A) | A5 open items; the expert sees that a request came from the feeling pick on a post | "Fine do it"; "See" | Origin on the expert's page: **not found on main** |
| 20 Dec (V) | Overload: posts and sign-in are never turned away | "Never shed posts", "Exempt sign-in routes" | **Not built:** `NEVER_SHED` in `load-shed.js` has neither |
| 21 Dec (V) | Where moderators land under overload | "Send to review queue" | **Not found on main** |
| 7 Dec (V) | macOS WebKit, Semgrep, OSV-Scanner and an Android job in CI | "yes to them all" | **Not on main.** Semgrep and OSV-Scanner are on `build/evidence` only. Mine to pick up |
| 8 Dec (V) | `DATA_MODE=synthetic`; `render.yaml`; "Turn it on now" (signed provenance) | "Add it (Rec)"; "Prepare the setup first" | `DATA_MODE` and `render.yaml`: **not on main**; provenance not checked. Mine to pick up; nothing is created on Render without a yes |
| 6 Dec (A) | Dev tools `@vitest/coverage-v8` and `fake-indexeddb` | "Yes, on my branches too (Rec)"; "Yes, add fake-indexeddb (Rec)" | **Not on main** |
| 16 Dec (V) | Six free quality tools | "Yes, all six" | **Built on main** (Unlighthouse not checked) |
| 9 Nov (A, `backup/build-aws`) | Hosting on AWS | "let's do cloudflare and we'll park oracle cloud for later" | **Replaced** by Render, 6 Dec (on main) |
| 30 Nov (D, `build/evidence`) | SvelteKit 3; the oldest browser for the crisis card | "i approve the kit 3.1.1"; "ES2017: Chrome 55+ (Rec)" | Version **replaced** (main has 3.5.3). The browser floor is not written on main |

## 5. December decisions waiting on newer branches

Recorded with the work on the same branch unless it says otherwise, so they arrive when it merges.

| Date | Decision, the operator's words | Where |
|---|---|---|
| 24 Dec | A man messages his grootman: "Keep inbox rule" | `build/*` from F96 on |
| 24 Dec | Majita map: "i want it populated with individual mood dots"; "Only 10 or more"; "Province only" | Decision on `build/*`. **Not built** anywhere |
| 25 Dec | "Keep advice off" (How to talk to him) | `build/*` (F122) |
| 25 Dec | "Keep them encrypted" (unsent words and picks); "YEP" (safety plan on his phone) | `build/*` |
| 25 Dec | "Build it that way" (real name and area with one booked professional) | `build/*` (migration 0090) |
| 25 Dec | Bans: "yep", then "one admin must agree". Taking a role away: "One is enough" | `build/*` (0115, 0106) |
| 25 Dec | "Keep the mark up" (a report on a professional) | `build/*` |
| 26 Dec | Transparency report: "everybody" | `build/public-report`, `build/review-fixes`, `build/pro-supervision` |
| 26 Dec | "The clinical lead" supervises | `build/pro-supervision` |
| 25 Dec | "draft it and add clinician consult to the list" | `build/clinician-suicide-words` only |
| 25 Dec | Lockdown and worries; "The system logs all occurances"; "all the lines applicable"; "keep records"; Net limits "COOLIO"; "Yes, all five" | `gemini/crisis-review-fixes` |
| 25 Dec | "Yes, build it" (the fire look, the first page, the dark mode); "Yes, build both" (check-in, rally) | `design/fire-brief`, `gemini/fire-*`, `gemini/dark-mode-contrast` |
| 24 and 25 Dec | Avatar change: five yes votes in 7 days (24 Dec), then "3 in 7 days" (25 Dec) | **The later one wins.** `build/men-avatar-vote` builds three. `gemini/last-demos` and `gemini/screens-batch-4` still record five and must change |
| 24 and 25 Dec | Other demo-page answers; grootman applicants "Yes, both" | `gemini/last-demos`, `gemini/screens-batch-4` (words on pages only) |
| 25 Dec | Calls: "Host our own"; "Yes, relay first" | `design/fire-brief` only. **Not built,** and paying, libraries and the microphone each still need a yes |

## 6. What I suggest, for the supervisor and the operator to decide
1. Give section 1 to the sessions that own log-out, Crisis and grootman sharing. The first row and the goal-sharing row touch real men most.
2. Ask the operator two things only: whether "do both" still stands after 23 Dec, and whether the expert's list stays longest waiting first.
3. Copy the missing answers into the operator's file on main, dated and marked as relayed, so this cannot happen again.
