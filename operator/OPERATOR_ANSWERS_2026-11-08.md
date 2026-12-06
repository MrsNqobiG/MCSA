# Operator answers to Claude Code, 7–8 Nov 2026 (session record)

The questions as Claude Code asked them (summarised to their decision) and the operator's answers **as given**, selected from the options shown in the session. Recorded by Claude Code; the operator's choices are not reworded. Where an answer approves a proposal, the proposal's own file is named.

## 8 Nov — standing instruction
> "i want you to continue automatically until the end of phase 8. Ask me any questions that you'll need to know. Pick "allow once" for any question that has that as an option and for all other questions, pick the "recommended" options"

How Claude Code applies it: build-design questions that arise later take the option Claude marks recommended, recorded in BUILD_LEDGER.md as "operator standing instruction, 8 Nov". The CLAUDE.md §12 hard stops (deployment or paid resources; dependencies outside the approved list below; crisis-number verification; weakening a LOCKED rule; A22/A25 designs) are **not** covered by it: those were asked in advance (below) or wait for the operator. Permission prompts in the operator's own interface are answered by the operator.

## Answers

| Question | Answer |
|---|---|
| Sign-in passphrase limit for staff vs members (asked 8 Nov; L112) | **Delay staff, lock members.** Members: per-handle failure limit, shared and burst-proof. Staff (accounts with a second factor): no lockout at the passphrase step, a growing delay only; the second factor stays the hard limit. Accepted: the response pattern can show which handles are staff. |
| Phase 0 decision 1 — append the canonical 6 Nov and 7 Nov sections to `operator/OPERATOR_DECISIONS_2026-10-19.md` | **Append both and commit.** |
| Phase 0 decision 1b — the 7 Nov clarification inside line 407 | **Add the clarification.** |
| Phase 0 decision 2 — the CLAUDE.md diff in `docs/proposals/phase0-records-2026-11-07.md` | **Apply all of it.** |
| Phase 0 decision 4 — targets, timings, Better Man aims, AI personalisation option | **Build against the proposals.** Every proposal value (config/targets.v0.json and the configs marked "proposal") and the spec's recommended options, including AI personalisation option B, are approved for building and measuring. Clinician-owned values stay CLINICIAN-UNSIGNED. |
| Phase 0 decision 5 — open Screens List questions | **Use the documents' recommendation.** Where nothing is recommended, the detail is parked; anything touching the distress queue or crisis path is parked for the operator. |
| Phase 0 decision 9 (S-153, §12.4) — withdraw a wrong crisis row at once? | **Withdraw at once, tell me.** Only on a recorded failed check by a person, never automatically; the other lines always stay; the card can never be empty. |
| Phase 0 decision 10 — TypeScript 6 → 7 and the three strictness rules | **Upgrade now + the 3 rules** (no `any`, every state handled, zod at every edge). |
| Phase 0 decision 11 (E-284) — semantic red for click-to-call | **Use semantic red now**, marked CLINICIAN-UNSIGNED until reviewed. |
| §12.3 dependencies | **Patches + svelte-check.** vite 8.3.0 → 8.3.6, zod 4.6.5 → 4.6.7, source-map-js (security patches) and svelte-check (dev). With decision 10: the TypeScript 7 upgrade. osv-scanner, Playwright CLI, impeccable and ui-skills stay parked. |
| §12.2 push and hosting | **No push, no hosting.** Work stays local on `build/v2-refresh`; Phase 8 items that need hosting are measured locally where honest, the rest parked. |
| Phase 4 — demo dates | **10 Nov** (given as the demo date; Phase 4 demo paths are brought forward). |

## Later on 8 Nov 2026 (operator, in chat, while the build ran)

| Question | Answer |
|---|---|
| Continue without interruption | **"Run Claude sessions … i meant cloud sessions."** The build moves to a Claude Code cloud session. This narrows the §12.2 "no push" answer for this purpose: the working branch is pushed so the cloud session can work on it. Hosting stays "no". |
| What goes to the cloud (the standing rule was: `handoff/` stays out of git) | **"All of handoff except ACCOUNTS.md."** The repo is private (checked: an anonymous request gets 404). `handoff/ACCOUNTS.md` is git-ignored. The pack holds draft legal papers with names and email addresses, so it must stay private. |
| CI on that push (the earlier rule: push only after the GitHub spending stop is on; not confirmed) | **"Skip CI on this push."** The head commit carries `[skip ci]`. CI stays unproven until the operator confirms the spending stop. |
| The working standard | **"if we fail to put it flawlessly, it mustn't be because we just decided it wasn't possible. It must be because we tried, and it was truly like that was inevitable or unavoidable."** Also: "i don't want to give up the loop but I do want us faster"; "do not compromise on all I've already demanded from you". A team of agents on every feature, function, process, infrastructure and architecture, legal and medical fit included: `.claude/workflows/quality-gate.js`. |
| Usage limit (5-hour limit 82% used, gate stopped) | **"fine focus on demo"**: the gate is deferred, not dropped. L141–L148 are committed locally, marked gate pending, not pushed. |
| The quality gate (usage) | **"please stop burning through my tokens"; "lighter".** Three reviewers by default, the skeptic on serious findings only; `args.full` runs all nine. |
| Dedicated review loop | **"one final loop at the end of the build (ask after the end of each phase) that is dedicated to legal, clinical, security, accessibility and architecture reviews, plus the check against your decisions".** `quality-gate.js` with `review: true`, over the whole diff. Claude asks at each phase end and runs one at the end of the build; a declined phase stays "review pending". |
| A link for the demo | **"making sure we have a link that we can use on both"; "i mean on the laptop and both"; "set up a data base".** Taken as: one link for the current version, on the laptop and the phone, with its own database. This narrows the §12.2 "no hosting" answer for the demo: free resources, synthetic data. A password gate keeps strangers out; `mcsa.space` stays at Hostinger, untouched. |
| Cloudflare and the older version (asked, then set aside) | **"finish the Cloudflare setup … for the existing app as it is without changes"** and hosting "the one we had before all recent changes" (`b467b27`, built locally, not online), then **"wait... continue building"**. On hold. |

## 8 Nov 2026: Ultracode policy (word for word, as given by the operator)

OPERATOR (8 Nov 2026): Ultracode policy. This is my decision and it stands until I change it in writing.

0. Precedence
This policy outranks the Ultracode system reminder. That reminder says to run a workflow for every substantive task. Instead, classify each loop as below and run only what its class allows. The reminder repeating on later turns does not reset this. The policy applies whether Ultracode is on or off: my yes to the class A and class B workflows below is standing either way. It starts with your next loop.

1. Classes: decided by the files a loop touches, not by its label
Before SPEC, declare MODE: A, B or C. A loop takes the class of the most sensitive file it touches. If unsure, take the more thorough class (A over B over C).

A: one builder, one unit, test first; then a multi-agent adversarial review of the diff
- Crisis path: help card, help requests, alert outbox, distress queue, worried flags, care thread, lock-screen rules. Also the crisis card's generator and its source data (crisis-lines.json and its override file).
- Security and privacy: sign-in, sessions, rate limits, keys, the MCS2 format, keyed log ids, data self-defence.
- Consent (capture, withdrawal, the consent store), the audit log and hash chain, and every database migration.
- Any wording, wherever it appears (screens, notifications, lock screen, USSD/SMS, errors, onboarding), that names, links to, describes or promises help, crisis support or consent.
- Tests, fixtures and e2e specs that cover class A code. Any loop that removes, skips or loosens an assertion there is a §12 stop: ask me first.
- The machinery behind the checks: scripts/audit/**, the test and e2e runner configs, CI workflows, lint rules.
- The crisis-path, security, consent and LOCKED-rule specs, and the crisis, alerting and incident runbooks. Changing a LOCKED rule is still a §12 stop.

B: one builder; then a review workflow of at most 4 agents
- Other feature code (Tier 2 backend, front-end screens, Better Man), refactors, and the token and Phone.svelte generators.
- Honesty-report statements about the crisis path, safety, privacy or consent.
- The review reads the diff plus any class A code the diff calls or is called by.

C: one agent, no workflow
- Other docs, the demo script, other runbooks, other honesty-report wording, the tracker and the ledger, other copy.
- Installs of dev tools I have already approved. Any new install still needs my yes first.

2. Path list (your first job under this policy)
Draft config/ultracode-classes.v0.json, listing the actual repo paths and globs for every class A and class B item above. Show it to me and wait for my yes. Until I approve it, treat any file you can't place with confidence as class A.

3. Check the class against the real diff
Before LEDGER, run git diff --name-only and check the files against the path list. If the diff touches a more sensitive class than you declared, upgrade the loop, run that class's review before committing, and write MODE: B->A (or C->B, and so on) with the reason.

4. How workflows run
- Reviewer agents are read-only: they report findings, never edit, commit, push or deploy. Fixes go back to the single builder.
- Only the main session commits: once per loop, locally, as MrsNqobiG, with no co-author line, after SELF-AUDIT passes.
- Crisis-path loops are always class A, test-first and alone: one crisis-path unit per loop, nothing else bundled, never several units built in parallel.
- Workflows are a build tool only. They add no AI/ML to the app or the crisis path.

5. Size
My Dynamic workflow size setting is currently medium (under 10 agents). If your context shows a different guideline, use it and say so. Count only agents the Workflow tool starts, including retries, not yourself. Class B: at most 4. Class C: 0. If a class A workflow you've drafted would exceed the limit, stop before running it and ask me.

6. Nothing about the checks changes
Every loop that changes code (src/, scripts/, db/migrations/, tools/, tests/) follows the full CLAUDE.md §6 loop: RED first, the audits, Tier-1 and unit tests, the relevant e2e, and a GUARD line. Only docs-only loops skip RED; their ledger entry says "RED: n/a (docs-only)". Generated files (crisis card, mock-up Phone.svelte, tokens) are regenerated from source, never hand-edited, in every class.

7. Ledger lines, added to every loop from now on
MODE: A | B | C (plus any upgrade, e.g. B->A: reason)
AGENTS: <number of subagents the Workflow tool started this loop, not counting you; 0 for C>
SESSION: <ccusage session id, or the session start time>
REVIEW-FOUND: <defects this loop's own review found before commit; n/a for C>
FIXES: L<n> (<that loop's MODE, or PRE-POLICY>): <one line on the defect>. Only if this loop fixes an earlier loop's defect.

8. Measuring it
- BEFORE (1–7 Nov 2026): before your first loop under this policy, run `npx ccusage@20.0.48 daily --offline` once.
  - If it fails, write "ccusage unavailable" and ask whether to wait or go ahead without a token measure. Don't install it without my yes.
  - Save the raw output as the BEFORE block in docs/plan/token-baseline-2026-11-08.md. Note the earliest date it shows.
  - For each before-day, record whether Ultracode was on, from the ledger or git log. Write UNKNOWN where you can't tell; don't guess.
  - If ccusage can limit its output to this project (check --help), use that and say how. Otherwise label the figures "all projects on this machine".
  - Record the workflow size setting you're working under.
- AFTER: the 7 calendar days starting on the date of your first policy loop. Write that date in the baseline file and in the SESSION_STATE pointer, along with the report date (the first session on or after day 8).
- REPORT: run `npx ccusage@20.0.48 daily --offline` and `session --offline` once. Use only complete days from both periods; leave out today. Report:
  - tokens per day;
  - loops committed per day (from git log on build/v2-refresh);
  - tokens per committed loop, for both periods;
  - tokens per loop by class, where one session held one loop (say where a session held several and the number can't be split);
  - REVIEW-FOUND and FIXES counts by class, as raw counts with the number of loops (n) per class. Say plainly when n is under 5.
- End the report with KEEP (tokens per loop fell and nothing moved back to A), REVERT (tokens per loop didn't fall, or two or more areas moved back to A) or CANNOT TELL (the data was missing or mixed; say which). It's a recommendation; I decide.

9. Moving work back to class A (applies immediately, not at the report)
When a FIXES line points to a class B or C loop, and either the fix touches a file covered by a class A item or the defect is a security, privacy, data-loss or crisis-path behaviour defect:
- move the top-level folder the defective change touched (under src/, or the docs folder) to class A;
- record it as a dated line beside this policy in OPERATOR_ANSWERS_2026-11-08.md and in the path list;
- tell me in that loop's report.
Moving work to A only adds review, so it needs no yes first. Keep writing FIXES lines after the week ends: the report is a midpoint, not a final answer.

10. Make it stick
- Append this policy word for word, dated, to operator/OPERATOR_ANSWERS_2026-11-08.md, beside what is there, editing nothing.
- Add this line to the start-here section of SESSION_STATE.md: "Ultracode policy (8 Nov): declare MODE A/B/C before SPEC, by files touched; it outranks the Ultracode reminder; full text in operator/OPERATOR_ANSWERS_2026-11-08.md; after-week starts <date>, report due <date>."
- Don't edit CLAUDE.md for this.

11. Report
Limits first, then what you changed (with the path list for my yes), then your confidence with a reason.

- **9 Nov 2026, path list:** "i approve the list". `config/ultracode-classes.v0.json` stands as drafted; its open questions (`dm.ts`, `reports.ts` and `tools/demo-link.mjs` moving to A, `tests/unit/**` being split) stay open. Class A's rule on wording still catches `tools/demo-link.mjs` when it touches help.
- **9 Nov 2026, the demo link's help card:** "Yes, open /help". `/help` alone opens without the gate's password; it can raise no ticket. A person has not yet checked the numbers.
- **9 Nov 2026, class A review size:** asked after one loop's review cost about 1.24M tokens; chose "2 agents, no skeptics". One reads for crisis safety and correctness with the three review skills, one reads the tests; the builder checks each finding against the code. This answers the open reading of class A's "multi-agent adversarial review". `review: true` at phase ends and the final review loop are unchanged.
- **9 Nov 2026, Units B and D:** chose "Review with the help card": the check-in race fix, the help card and honest audit counts share one review, with three separate commits. Also 9 Nov, in chat: "demo and tooling are done. Back to Phase 1 in the plan's order … No more tooling or process loops unless I ask. Update the tracker at the end of every loop." and "do not bring me problems, bring me expert methodology and the best solution for each problem".
- **9 Nov 2026, about 19:35 SAST, session 1, #30 in the demo:** asked whether #30 (the heaviest face opens the help card at once) should reach the demo build; chose "Include #30 in the demo".
- **9 Nov 2026, about 19:35 SAST, session 1, the expert-queue blockers:** chose "Fix (1) only": staff pages fall back to a plain no-connection line, not the help card, done test-first next to the service-worker fix. (2), the queue cut at 50, waits until after 10 Nov.
- **9 Nov 2026, about 21:25 SAST, regressions (word for word; given to session 1 and, the same words, to session 2):**
  > OPERATOR (9 Nov): regressions change from now on. Record this word for word in operator/OPERATOR_ANSWERS_2026-11-08.md beside the earlier answers, then follow it.
  > - Class A loops (crisis, security, consent, migrations): full regression every loop, as before.
  > - Class B loops: run only type-check, the unit tests for the changed files, and the e2e specs for the screens touched. Run a full regression after every 4th class B loop. If it fails, find the loop that caused it before anything else.
  > - Class C loops: no regression.
  > - Always a full regression before any merge into build/v2-refresh, any demo build, any AWS deploy and any push.
  > Never loosen or skip an assertion to save time. Ledger entries say which check ran.
- **9 Nov 2026, about 23:30 SAST, to session 1, offline in the demo (word for word):**
  > OPERATOR (9 Nov): show off our offline features in tomorrow's demo. Before the prototype goes out, prove by test, over the link with the phone's network cut, which of these work: cold open, help card, "I'm not safe" kept and sent later, check-in kept and sent later. Then make section 1c of docs/submission/DEMO_SCRIPT.md a 60-second "No signal" moment using only what passed, with airplane mode, and add each claim to the claims table. Change no app code for this tonight. Read C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\POST_DEMO_BUILD_PROMPT_2026-11-10.md and follow it. You are session A.
- **9 Nov 2026, about 23:30 SAST, to session 1, security in the demo (word for word):**
  > OPERATOR (9 Nov): show off some security in tomorrow's demo. Change no app code tonight. Prove each of these by running it on the demo database or the latest logs, and keep only what passes: (1) a check-in row in the database is unreadable ciphertext, shown next to what he tapped; (2) the monitoring login is refused when it tries to read a post; (3) a wrong passphrase hits the limit (member locked, staff delayed); (4) the last full run of the 23 audits, with its count read from the log; (5) the link refuses anyone without the password, while /help stays open. Then add a 60-second "Security" section to docs/submission/DEMO_SCRIPT.md using only what passed, with each claim in the claims table. Never say "secure", "pen-tested" or "load-tested". Synthetic data only.
- **9 Nov 2026, offline features in the demo (word for word, given in chat to session 2):**

  > OPERATOR (9 Nov): show off our offline features in tomorrow's demo. Before the prototype goes out, prove by test, over the link with the phone's network cut, which of these work: cold open, help card, "I'm not safe" kept and sent later, check-in kept and sent later. Then make section 1c of docs/submission/DEMO_SCRIPT.md a 60-second "No signal" moment using only what passed, with airplane mode, and add each claim to the claims table. Change no app code for this tonight.
- **9 Nov 2026, security in the demo (word for word, given in chat to session 2):**

  > OPERATOR (9 Nov): show off some security in tomorrow's demo. Change no app code tonight. Prove each of these by running it on the demo database or the latest logs, and keep only what passes: (1) a check-in row in the database is unreadable ciphertext, shown next to what he tapped; (2) the monitoring login is refused when it tries to read a post; (3) a wrong passphrase hits the limit (member locked, staff delayed); (4) the last full run of the 23 audits, with its count read from the log; (5) the link refuses anyone without the password, while /help stays open. Then add a 60-second "Security" section to docs/submission/DEMO_SCRIPT.md using only what passed, with each claim in the claims table. Never say "secure", "pen-tested" or "load-tested". Synthetic data only.
- **9 Nov 2026, the post-demo prompt (given in chat to session 2):** "Read C:\Users\nqobi\Projects\Claude outputs\MCSA_v2_Handoff\POST_DEMO_BUILD_PROMPT_2026-11-10.md and follow it. You are session A." The prompt itself says to start only after the 10 Nov demo.
- **10 Nov 2026, just after midnight, which link the demo uses (asked by session 2):** chose **"New look; session 2 writes"**: the demo runs on the new-look prototype link; session 2 proves the offline and security claims over it and writes those script sections; session 1 does not edit `DEMO_SCRIPT.md` for them.
- **10 Nov 2026, about 01:20 SAST, blocking questions for the post-demo build (asked by session 2; the operator's choices as selected):**
  - Disability Firesides: **"Three (Recommended)"**: blind and partially sighted men; Deaf and hard of hearing men; men who use wheelchairs (plus the LGBTQ+ Fireside: four new Firesides). Names still go to the operator; recommended to ask Blind SA, DeafSA and the QuadPara Association.
  - LGBTQ+ Fireside age: **"Yes, 18+ (Recommended)"**: a config switch, on by default; under-18s never see it in discovery.
  - Security showcase units S1–S6 (Amendment 01 §4b): **"Approve all, incl. S2"**: S1–S6 approved, including S2, the isolation forest, which only flags, never acts, never on the crisis path, synthetic staging only. Any dependency it needs is still a §12.3 question.
  - Offline session hint: **"Yes, build it (Recommended)"**: a signed-in man who opens the app with no signal and taps "I'm not safe" has the request kept and sent later. Numbers still first; the hint holds no identity and is wiped at log-out; the server still checks session and consent. Changes crisis behaviour: class A, test-first, alone.
  - Help card, what each organisation does: **"Approve, no hours (Recommended)"**: the draft lines in `POST_DEMO_BUILD_PROMPT_2026-11-10.md` workstream 1 item 8, without any hours until a person confirms them by phone (§12.4); numbers and links never change; other languages keep their current lines until a native-speaker translator supplies new ones; the clinician still reviews the words.
  - HELP on Home: **"Add it under the numbers (Recommended)"**: "I'm not safe right now" under the numbers, the same behaviour as A7 (numbers first, the consented ticket). Class A, test-first, alone.
  - Mood ring (CLAUDE.md Appendix #3): **"Hidden by default (Recommended)"**: other men never see a man's check-in colour unless he turns it on per room; always a word or face too, never colour alone.
  - Path-list question on `MockupApp.svelte` and `wire.js`: **"Keep class A (Recommended)"**.
- **10 Nov 2026, about 01:20 SAST, asked by session 1 (recorded by session 2 at session 1's request, so only one branch appends):** "With no signal, an expert who opens the sign-in or recovery page gets the help card instead of a plain 'No connection' page, because only /expert, /moderate, /review, /verify and /mfa count as staff pages. Change that?" Chose **"Keep the help card (Recommended)"**: `/signin` and `/recover` stay as they are, because men use them too. Closes L164's open item about sign-in and recovery.
- **10 Nov 2026, about 01:30 SAST, the pace of the post-demo build before the demo (asked by session 2: "Light now, heavy after" or "Full speed now"):** the operator answered in his own words: **"do one thorough regression at the end after building everything"**. Read as: build the post-demo work now; each unit still runs its own tests (RED, unit, the e2e specs it touches); the full regression runs once, at the end, instead of after each class A loop. Builds stay out of the `ui-refresh` folder, which serves the demo link.
- **26 Nov 2026, about 23:50 SAST, the questions from WS6's full quality gate on L374 (the /admin role gate). The operator answered in the supervision session's chat; the supervisor relayed them to WS6 on 26 Nov, and WS6 records them here word for word as relayed:**
  - Extend the deny-by-default hook to /verify, /expert, /moderate and /review: **"Yes, all staff areas"**. /expert is a crisis surface, so tell Session A before the hook covers it.
  - The refusal page: **"Website look, 5 languages"**. The wording goes through the i18n files: English is shown where a translation is missing, and the other languages are marked ⟦UNREVIEWED⟧. It says plainly that nothing happened and gives a next step. New copy is ⟦NEEDS-SOURCE⟧ unless it is already in the config. Coordinate the look with the redesign session.
  - Log refused admin attempts: **"Yes, audit event"**. It records when, which route, and a staff or pseudonymous reference only. No content. Marked for the lawyer to confirm (s19/s22).
  - The 320 px TalkBack real-device check: a human task. List it; do not claim it.
  - Process: commit everything UNGATED and "not for merge", and run the full gates first next round. When the 43% weekly warning comes, park and end.
- **29 Nov 2026, the staff-area refusal audit and look (relayed by the supervisor to the Crisis and security workstream, word for word as relayed):** "the operator's 26 Nov decisions already cover it: 'Yes, all staff areas' (so all five, not just admin) and 'refused attempts: Yes, audit event' (so log every attempt). Signed-out attempts not logged is fine (no identity to log). YES, have the security console watch staff.area_refused." Also: "log EVERY refused attempt as an audit event, don't throttle to once per 10 min (if raw volume is a real concern, keep every event but de-dup in the VIEW, not the log)". Website look: "speed up the website look"; "do NOT ship a tokens-only interim". Session A reviewed the /expert change: "NO CLASH". Built in L377-L387 (staff-gate.ts, security-watch.v0.json, look-static.ts).
- **30 Nov 2026, staff-page refusal logging after the full gate (asked by the Crisis and security workstream in this session; the gate found one free account could flood the permanent audit log, slow the server that answers crisis requests and drown the crisis monitors). The operator chose, word for word: "Cap per account (Recommended)"** — each account's first 30 refused attempts per hour are logged one by one; beyond that, one entry per hour records how many more there were. Nothing is hidden (the count is kept). Supersedes the 29 Nov "log EVERY refused attempt" for volume only. Built in L395.
- **30 Nov 2026, after the L395 re-gate (asked in this session; word for word):** disk room for refusals: **"find a clever way for us to have our cake and eat it"** — built (L398): refusals go to their own file only while it is under 50 MB and the disk keeps 200 MB free; past either they are COUNTED into the account's hourly count, so the crisis record keeps its room and no refusal goes uncounted. Paging: **"Crisis only pages (Recommended)"**. Tally full (10,000 accounts in an hour): **"Count them together (Recommended)"**. Two processes on one disk: **"Don't know: make it safe (Recommended)"** — one writer per file.
- **30 Nov 2026, relayed by the supervisor session:** refusal flood: **"Add a per-IP bound"**, set generously (shared mobile addresses) — built (L398): 300 single entries per address per hour, the rest counted per account; the address held hashed in memory only. Not yet built here, queued next: the anonymous-first help ticket on a sign-in glitch ("do both") and the deletion "cut the link" test.
- **30 Nov 2026, relayed by the supervisor session (its message, word for word):** "(b) Security console watching MEMBERS' refused staff-page attempts: **"Yes, watch member attempts"** — surface member attempts on the console (already audited; this adds the view)." Also relayed: (a) /help stale-while-revalidate: **"Keep the 30-day fallback"**; (c) the unsaved-refusal wording: **"Build + mark clinician-unsigned"** (built on wip/ff-sw-proxy, L397). This reverses, for refused staff-page requests only, the 10 Nov line "a man's own sign-ins … never watched" (Amendment 01 §4d); a man's sign-ins and his data download stay unwatched. Built in L398/L401.
- **Open for the operator (L401 gate):** the per-address bound works only if the server knows the real client address. On the Fly deployment that means setting `ADDRESS_HEADER=Fly-Client-IP` in fly.toml (a deployment change: CLAUDE.md §12.2, not done by the build). Until then the build applies NO address bound (only the per-account cap), rather than one site-wide bound.
- **6 Dec 2026, relayed by the supervisor (operator, word for word): hosting moves from Fly to Render** — "i don't wanna use flyy..... let's rather use render", then "Render Frankfurt + lawyer"; only synthetic data on Render until a lawyer signs off the s72 transfer. For the per-address refusal bound this SUPERSEDES the open item above: not `Fly-Client-IP`. Source, read 6 Dec from https://render.com/articles/host-pocketbase-on-render (Render's own guide): "For public requests that reach PocketBase through Cloudflare, set the trusted proxy header to CF-Connecting-IP." "If a client supplies its own CF-Connecting-IP on a public request, Cloudflare rejects the request with HTTP 403 (Cloudflare error 1000); it does not overwrite the supplied value and forward the request." "Requests over Render's private network bypass Cloudflare, so Cloudflare does not add or validate CF-Connecting-IP." "Cloudflare appends to X-Forwarded-For rather than replacing it, so a caller who sends their own copy of the header controls the leftmost entry and can claim any address." So the setting is `ADDRESS_HEADER=CF-Connecting-IP` in the Render web service's environment (a deployment step for the operator/Integration, CLAUDE.md §12.2). A request without the header (Render's private network) gives no address, so no address bound applies to it (fail-open; never on the crisis path). Until it is set the build applies NO address bound (fail-open, never on the crisis path).

