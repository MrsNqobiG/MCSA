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
- **10 Nov 2026, about 01:45 SAST, to session A (workstream 1), regressions for the post-demo build (word for word):**
  > only do one thorough regression at the after building everything
  Read as: each loop still gets its failing test first, its targeted tests and its 2-agent review; the full regression runs once, after the post-demo building is done, and before any merge into `build/v2-refresh`.
- **10 Nov 2026, the website look (word for word, given to Cowork; recorded by session B with `WEBSITE_LOOK_PROMPT_2026-11-10.md`):**
  > "i told you to use the manus ui and make it look like the website"

  > "why does it look like this and not have all the changes I asked for (both functionally and asthetically) only some and how to we get a light mode"
- **10 Nov 2026, the showcase (word for word, given to Cowork; recorded by session B with `SHOWCASE_PROMPT_2026-11-10.md`):**
  > "all the stuff you said would be there isnt?"

  > "i want to showcase everything we've built bro"

- **10 Nov 2026, session C's screens work (word for word, given to Cowork):**
  > "what about all the firesides and the different screens and accounts and all their functionalities"

  Earlier he asked for "full screens, full operation". Session C (`build/screens`, ledger L600 onwards) builds it per `SESSION_C_SCREENS_PROMPT_2026-11-10.md`.
- **10 Nov 2026, about 12:30 SAST, to session C, the pace (word for word):**
  > build first and build only, do a thorough regression pass at the end

  Read as: session C builds every unit (each unit's failing test written first, unit tests run as it goes); browser specs, the 2-agent reviews and the full regression run once, at the end, before anything is merged.
- **20 Nov 2026, ~21:58 SAST, the expert new-request banner's update mechanism (asked by session A via the supervisor; operator's word for word):** **"live push"** — server-sent events, not refresh-on-focus. Built after #44 loop 1. Rules unchanged: on-screen only, no paid push (the outbox stays pending until a §12.3 provider is approved), no polling loop. The SSE path stays clear of the crisis path; if the stream fails or times out the page keeps working (fail-open); each connection makes a server-side auth check; staff must stay signed in to receive it.
  - **Clarified same evening (session 1's relay, operator's choice "Both"):** SSE while the page is open, PLUS a one-shot re-check on return (tab focus, visibility, online) in case the stream dropped while he was away. This is not a polling loop (§9): a single re-check on an event, as L309 uses `online`. The page falls back to the "Check for new tickets" button if the stream drops. This supersedes the "live push"-only wording above by adding the re-check; the SSE half, the auth, the no-paid-push and the fail-open rules are the same.
- **20 Nov 2026, ~22:05 SAST, four screen decisions (RELAYED, not heard directly: given in the operator's chat with the "Session supervision and quality management" session, which relayed them word for word to session C; recorded by session C):**
  - Grootman "Bring in the on-call team": **"Open /help for now"**.
  - A17 Saved: **"Yes, private to him"** (a save control on posts and a Saved list only he sees).
  - A5 feeling pick: **"Yes, pending clinician"**: it saves as a check-in; "Struggling" follows the heavy-face rule; the routing is marked CLINICIAN-UNSIGNED. Tier-1, test first.
  - Mood colour shown to others: **"Yes, opt-in"**: he chooses to show it; always with a word or face, never colour alone.
  - A13 map: not asked; deferred past the demo by default.
  - **Provenance note (session C):** A5 changes crisis behaviour ("Struggling" → the heavy-face rule) and mood colour reads the clinical store. Both are relayed through a peer session, not confirmed in the building session's own chat. Per CLAUDE.md §2 and the post-demo rule "ask the operator before any change to crisis behaviour", the session that builds A5 and mood colour confirms these two with the operator directly before building. A17 and the grootman /help routing change no crisis behaviour.
- **20 Nov 2026, ~22:25 SAST, asked directly by session C in its own chat:** "Should A5 ("Struggling" follows the heavy-face rule) and opt-in mood colour be built as relayed?" Answer, word for word: **"Yes, build them"**. This confirms the two relayed decisions above that change crisis behaviour (A5) and show other men something from the clinical store (mood colour). Session C's reading: A5 is built test-first as its own class A loop. Mood colour's *architecture* still needs a written proposal: every obvious design bends a LOCKED rule (the gated, logged decryption of check-ins, or the four-store separation), so the design goes to the operator and WS6 before any code (§12.5).

## 20 Nov 2026, ~22:56: mood colour shown to others, HOW (operator, asked directly in session C)
- **Approved: option C** of `docs/plan/MOOD_COLOUR_PROPOSAL_2026-11-20.md`, with the WS6 review folded in: a consented band he publishes, sealed under its own field purpose in the clinical store, today only, Heavy hidden by default and indistinguishable from switch-off and no check-in. Operator words: "Approve option C".
- Still open: the clinician signs off the band labels and which bands stay hidden (⟦CLINICIAN-UNSIGNED⟧). Build starts after the usage window resets (operator, 22:50, relayed by the supervisor).

## 28 Nov 2026: three decisions (RELAYED by the "Session supervision and quality management" session, word for word; recorded by the Screens and look workstream)
- **Feelings consent re-grant (L709): "Privacy centre".** The give-again stays in S2 as built: a deliberate act, the purposes shown, a tick, then the button. Closes the L709 question "S2 vs A2-only".
- **Sign-out and account deletion:** both wipe everything user-linked on the phone EXCEPT the offline crisis card and the app shell ("sign out keeps crisis card"). This supersedes docs/gate0/05's "deletion clears all caches, crisis card included", which is being corrected.
- **Full quality gate on every unit; a BLOCK is never recorded as clean** (restated by the fresh supervisor, 28 Nov).
- **23 Nov 2026, ~23:30 SAST, where the live banner's "Reload the list" takes the expert when the queue runs past one page (asked by session A via the supervisor; the operator's answer as relayed):** **"Top of queue"**: Reload goes to page 1, to the request to claim next (Tier 1 first, then the longest waiting); the count line says how many are waiting, and the banner says a new one arrived. No jump to the newest: the fair order stands. This matches what was built (L313's link is `/expert`; L301's status line counts the whole queue), so no app change; recorded in L320.

# Answers copied from other branches on 26 Dec 2026
*They were recorded on branches that never reached main. Each was passed on by a supervisor session or written down by the session that asked; the session copying them did not see the operator type them. Copied word for word, notes included. **Copying an answer does not mean it is built:** where each one stands is in `docs/plan/operator-answers-not-on-main-2026-12-26.md` (on `gemini/mutation-clean-db` until that branch merges). "Built in L..." inside an entry means the branch it came from, not main.*
*Left out because a later answer replaced them: "shorten it" for /help (29 Nov); the Fly client-address item (hosting is Render); the log-out waits of 19, 62 and 68 seconds (main's log-out has no such waits); AWS hosting (9 Nov). Also left out: who works on what, pauses and restarts, and who signs commits.*

## From `wip/delete-keeps-ticket` (22 Nov to 8 Dec 2026)
- **26 Nov 2026, about 23:50 SAST, the questions from WS6's full quality gate on L374 (the /admin role gate). The operator answered in the supervision session's chat; the supervisor relayed them to WS6 on 26 Nov, and WS6 records them here word for word as relayed:**
  - Extend the deny-by-default hook to /verify, /expert, /moderate and /review: **"Yes, all staff areas"**. /expert is a crisis surface, so tell Session A before the hook covers it.
  - The refusal page: **"Website look, 5 languages"**. The wording goes through the i18n files: English is shown where a translation is missing, and the other languages are marked ⟦UNREVIEWED⟧. It says plainly that nothing happened and gives a next step. New copy is ⟦NEEDS-SOURCE⟧ unless it is already in the config. Coordinate the look with the redesign session.
  - Log refused admin attempts: **"Yes, audit event"**. It records when, which route, and a staff or pseudonymous reference only. No content. Marked for the lawyer to confirm (s19/s22).
  - The 320 px TalkBack real-device check: a human task. List it; do not claim it.
  - Process: commit everything UNGATED and "not for merge", and run the full gates first next round. When the 43% weekly warning comes, park and end.
- **29 Nov 2026, the staff-area refusal audit and look (relayed by the supervisor to the Crisis and security workstream, word for word as relayed):** "the operator's 26 Nov decisions already cover it: 'Yes, all staff areas' (so all five, not just admin) and 'refused attempts: Yes, audit event' (so log every attempt). Signed-out attempts not logged is fine (no identity to log). YES, have the security console watch staff.area_refused." Also: "log EVERY refused attempt as an audit event, don't throttle to once per 10 min (if raw volume is a real concern, keep every event but de-dup in the VIEW, not the log)". Website look: "speed up the website look"; "do NOT ship a tokens-only interim". Session A reviewed the /expert change: "NO CLASH". Built in L377-L387 (staff-gate.ts, security-watch.v0.json, look-static.ts).
  - *Note, 26 Dec: "log EVERY refused attempt" was replaced for volume only by "Cap per account", 30 Nov, below.*
- **29 Nov 2026, account deletion with a help request in flight (relayed by the supervisor to the Crisis and security workstream, word for word as relayed):** "account DELETION with a help request in flight must now ALSO let it complete (not cancel) — match logout; identity link still erased, only the already-raised ticket lives on. Make sure a ticket already raised survives his account deletion on your side." Also 30 Nov: "fix the ticket lifecycle so a ticket can reach 'closed' (by the expert/ops flow, not the man) and the s24 purge can then proceed". Built in L381 (rights.ts), L391/L394 (closeTicket).
- **6 Dec 2026 (asked in the Crisis and security session after the deletion/close gate; word for word):**
  1. Which open tickets survive an account deletion: **"Only his own help requests (Recommended)"** — tickets he raised himself as a help request (source `help`, the "I'm not safe" path, or `manual`); check-in items and other automatic tickets are deleted with him.
  2. Who may close a ticket nobody can reach (anonymous, or account deleted): **"Admin, with a typed reason (Recommended)"** — an admin closes it as `not_reachable` with a typed reason, logged; the outcome word is ⟦CLINICIAN-UNSIGNED⟧.
  3. The expert's waiting list: **"All urgent shown, newest first (Recommended)"** — every Tier-1 ticket shown, no cap, newest waiting first; the 50 cap only below Tier 1.
     *Note, 26 Dec: "newest first" was replaced by "Longest waiting first" (26 Dec, at the end of this file). The rest stands.*
  4. The delete screen: **"Build + mark for review (Recommended)"** — the build writes one plain line saying an open help request stays with the on-call team without his name, marked COPY-UNREVIEWED, ⟦LAWYER⟧ and ⟦CLINICIAN⟧.
- **8 Dec 2026 (asked in the Crisis and security session after deletion/close gate 7; word for word):**
  1. When an admin may close a request nobody can reach: **"Only after the alerts ran out (Recommended)"** — never while any expert holds it or has recorded contact; an urgent one only after its alert round AND the backup round passed with no claim; plus a minimum wait in config, ⟦CLINICIAN-UNSIGNED⟧.
  2. The delete screen: **"Honest lines, marked for review (Recommended)"** — no "everything", no "reaches someone"; his open request stays with the team without his name, nobody can reply in the app, the numbers work now; COPY-UNREVIEWED, ⟦LAWYER⟧, ⟦CLINICIAN⟧; Screens told.
  3. The expert's urgent list under a flood: **"Pages, never hidden (Recommended)"** — newest first, 50 a page, the total count and a link to older ones.
     *Note, 26 Dec: "newest first" was replaced by "Longest waiting first" (26 Dec, at the end of this file). The rest stands.*
  4. The deletion and privacy branches: **"Combine them, one gate (Recommended)"**.
- **6 Dec 2026 (in this session; recorded 8 Dec):** the dev dependencies @vitest/coverage-v8 5.0.1 (**"Yes, on my branches too (Recommended)"**) and fake-indexeddb 6.2.8 (**"Yes, add fake-indexeddb (Recommended)"**).

### 22 Nov 2026, ~01:20 and ~01:30 SAST: A5 open items, origin, L630 (relayed word for word by the supervisor session)
- **A5 open items:** "Fine do it". Show the Tier-1 RED on pre-L632 code; an honest "not saved" state when the feelings consent is off (help still always shows); the STPA row for the composer trigger; the tests for the savePost args and the offline-queued origin.
- **Should the on-call expert see that a help request came from the feeling pick on a post?** "See". Origin is carried end to end and shown on the expert's ticket view in plain words; ticket metadata in the clinical store, never in analytics or logs. /expert is session A's surface: session C builds the server and data part, session A reviews or owns the display line.
- **L630 (the log-out wipe):** the supervisor's recommendation approved ("cool"): a behavioural Playwright test (no new dependency) that both private IndexedDB stores are empty after sign-out and after account deletion; wipeDb closes open connections first, with a ~5 s timeout that reports failure and never hangs; honest failure (deletion always completes on the server, s24; if the phone wipe fails he is told plainly his private journal is still on this phone, with a tap to clear it and a retry on next open; never "wiped" falsely; sign-out the same).
- Both: quality-gate, merge into build/screens only when clean.

### 28 Nov 2026: the device wipe, L436 scope, the gate until 1 Dec (relayed by the supervisor session in `handoffs/screens-look.md` on branch `kb/vault`; recorded here 29 Nov by the Screens and look cloud session, which did not hear them directly)
- **What sign-out and account deletion leave on the phone:** operator, word for word: **"sign out keeps crisis card"**. As relayed by the supervisor: sign-out AND account deletion wipe everything user-linked EXCEPT the offline crisis card and the app shell. This supersedes Gate 0.5's "account deletion clears all Cache Storage, the crisis card included" (`docs/gate0/05-device-storage-policy.md`, amended the same day, L651). **Confirmed 29 Nov** (below).
- **L436 scope:** operator, word for word: **"Leak fix only (Recommended)"**. L436 fixes its own blockers and passes a re-gate on its own change; findings already present at `d6dd66f` move to the L433 re-gate, which stays BLOCKED.
- **Blocker 5 (`hooks.server.ts`):** the supervisor's answer: go ahead, test-first, full gate, Crisis and security to review (built as L649, widened by gate 3 as L651).
- **Until 1 Dec:** the full quality gate runs on "Crisis/consent/security only"; the Dec 1 goal is "a fully working app".

### 29 Nov 2026, about 16:50 UTC (received by this session; the time the operator answered is not known to it): deletion and the crisis card; a help request in flight at log-out (the operator's choices, relayed word for word by the supervisor session to the Screens and look cloud session, which did not hear them directly)
- **Does "sign out keeps crisis card" also cover account deletion?** **"Yes, deletion keeps it"**. Deleting the account wipes everything tied to him EXCEPT the offline crisis card and the app shell. Confirms L647/L630 as built.
- **A help request still in flight when he logs out:** **"Let it complete"**. This changes the behaviour: the request is not cancelled by a log-out; it completes so the on-call expert still receives it, and he is told it was sent. Built as L652. Open with Crisis and security: how the expert's response reaches a man who has since signed out (or that it may not); the ticket side of `/api/crisis/tickets`.

### 29 Nov 2026, about 17:05 UTC (received by this session; the time the operator answered is not known to it): deletion with a help request in flight; the shared-phone trap (the operator's choices, relayed word for word by the supervisor session; not heard directly by the Screens and look cloud session)
- **Account deletion with a help request in flight:** **"Let it complete too"**. Match the log-out behaviour: a help request already going completes even if he then deletes; the identity link is still erased, only the already-raised ticket lives on.
- **The shared-phone trap (a kept, not-yet-sent request stops him logging out):** **"Add 'log out anyway'"**. He may log out and abandon the KEPT request, told plainly it won't be sent; the numbers stay reachable, no panel over them.
- **The STPA row for this control action:** Crisis and security owns the safety file and adds it. Built as L653.

### 30 Nov 2026: four questions from gate 5 (asked by the Screens and look cloud session in its own chat; the operator chose, word for word)
- **Deleting an account right after a help request** (today the purge keeps his whole account while any ticket he raised is open, and nothing closes a ticket): **"Erase on schedule (Recommended)"**: after the 30 days his account is erased as usual; the crisis ticket is kept, its link to him cut. Server change in `src/lib/server/rights.ts` (Crisis and security). ⟦LAWYER⟧ to confirm under POPIA s24/s14.
- **"Log out anyway: my help request will not be sent"**: **"One more try first"**: the phone tries once more (up to about 19 s), and the button's words say so.
- **Deleting while a help request is still unsent:** **"No, deletion waits"**: no "Delete anyway"; deletion stays held until the request is sent or refused. The numbers stay one tap away.
- **The phone cannot read its own storage** (cannot tell whether a help request is kept): **"Ask him"**: a plain question, "Did you ask for help in the last few minutes?", and the log-out or deletion waits only if he says yes.

### 30 Nov – 1 Dec 2026: eight open questions after gate 5 (asked by the Screens and look cloud session in its own chat; the operator's choices, word for word, with the session's reading where the answer was free text)
- **A help request started WHILE a log-out or deletion is talking to the server:** **"Hold the log-out for it (Recommended)"**: before the session ends, the phone checks again and lets a new request go first ("Let it complete").
- **A database fault in the session lookup when he taps "I'm not safe":** **"do both"**. Reading: raise an anonymous Tier-1 ticket at once (fail open, no identity), AND keep his identified copy on the phone to go as his when the lookup works; the team may see both, marked as the same moment. Server side: Crisis and security.
- **An older kept request when a newer one already reached the team:** **"wait and date them"**. Reading: log-out waits for the older one too, and every request carries the time he made it (the team sees when; his panels name it).
- **His grootman during the 30-day deletion grace:** **"Stop sharing at once (Recommended)"**: asking for deletion stops all goal sharing straight away. ⟦LAWYER⟧ still confirms.
- **The help page after a refused request:** **"option 1 + or try again"**. Reading: a plain line under the numbers, "Your request did not reach the on-call team. Please call a number above now, or try again." with the request able to be asked again. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧.
- **The deletion line once "Erase on schedule" lands:** **"Crisis removes it with the change (Recommended)"**: the purge change and the wording change land together, with a test that fails if the old line stays.
- **Real-phone checks** (largest font at 320 px, TalkBack, real waits, unreadable storage): **"List them for after 1 Dec"**: kept in the honesty report as not done.

### 8 Dec 2026: after the L402 gate 7 re-run (asked by the Crisis and security cloud session in its own chat; the operator's choices, word for word, with the session's reading where the answer was free text)
- **Semgrep for the pre-gate:** **"Install it here (Recommended)"**: semgrep from the hash-pinned lock on build/evidence, in this container only (no repository dependency change).
- **Sign-in once the deletion has started on the server:** first answered **"give an opt-in option for us to keep his data but anonymised or with permission identified"** (read as a new request, below), then **"Refuse sign-in (Recommended)"**: from the moment the purge starts, sign-in, recovery and new clinical writes are refused; a second Delete keeps the first due date; a final clinical pass runs before the account row goes.
- **His lines in the care thread of a kept help request:** **"Keep, id removed (Recommended)"**: the lines stay for the expert; the account id on them is replaced by a fixed blank marker in the same statement that unlinks the ticket.
- **"Sign in again before then and you can cancel":** **"Build the cancel (Recommended)"**: signed in during the 30 days, the privacy screen shows the pending deletion, its date and a button that cancels it (refused plainly once the deletion has started).
- **"Stop sharing at once" scope:** **"Refuse new shares", "Grootman deleting too", "Stay stopped on cancel"**: no new share during the grace period; a grootman who asks for deletion no longer receives or sees his men's goals; a man who cancels his deletion finds his shares stopped until he shares them again.
- **New, a separate unit after this one passes its gate:** an opt-in at deletion to keep his data **"Anonymised, for research"** ("Own unit, next (Recommended)"). Its wording comes from the operator or a lawyer, never the build; nothing about it is promised on screen until it exists. ⟦LAWYER⟧ ⟦COPY-UNREVIEWED⟧
- **A help request that names no account and was never given a severity ("not yet assessed"; gate 7 #18):** **"Alert, then closable (Recommended)"**: treat "not yet assessed" as urgent until an expert assesses it: it is alerted like Tier 1, and an admin can close it only after those alerts run out. (Session's reading: the build has no "assess" action today, so an unassessed request stays urgent for its whole life; every unassessed request is alerted, signed in or not, because the rule is about the missing severity. More on-call alerts for such requests, as the option said.)

## From `wip/ff-sw-proxy` and `wip/ticket-lookup-glitch` (28 to 30 Nov 2026)
- **28 Nov 2026, where he is asked when a KEPT help request is refused for consent at a flush (asked by the Crisis and security workstream via the supervisor; the operator's answer as relayed, word for word):** **"Take him to help"**. When the queue's send of his kept "I'm not safe" request gets 403 consent_required (his Crisis features switch is off on the server), the app opens the help screen: the numbers first, the same question under them, exactly the in-app L133 path; nothing gates the numbers. The rejected alternative was leaving him where he is and asking only when he next opens HELP. Built in L324.
- **28 Nov 2026, the two "not sent" lines under the numbers when a saved help request is refused (asked by the Crisis and security workstream via the supervisor; the operator approved the wording sent "as written"):** (a) refused because Crisis features is off: **"Your saved request for help was not sent: Crisis features is switched off. The numbers above work now."** (b) any other refusal: **"Your saved request for help was not sent. The numbers above work now."** Both stay COPY-UNREVIEWED and ⟦CLINICIAN-UNSIGNED⟧ (a clinician still reviews the words; other languages wait for native-speaker translators). Built in L324 (`config/copy-overrides.v0.json` ticketNotSentAsk / ticketNotSent).
- **29 Nov 2026, WebKit under the test tool fails about 1 run in 12 right after a test that cuts the connection; whether a real iPhone does this cannot be told from the cloud:** the operator answered: **"put it on my to-do list"**. Operator to-do (human task, real device): on a real iPhone in Safari, with the app installed, go offline, open a page of the app, and check the help card appears within about 10 s; repeat after switching flight mode on and off several times.
- **29 Nov 2026, the same question confirmed through the supervisor (a "shorten it" had been relayed earlier the same day and is superseded):** the operator's choice, word for word: **"Keep 24h (what's built)"**. `/help` keeps `max-age=86400`. The trade-off is stated in HONESTY_REPORT §8.
- **30 Nov 2026 (relayed by the supervisor session, word for word):** (a) /help stale-while-revalidate=2592000: **"Keep the 30-day fallback"** (no change). (b) Security console watching members' refused staff-page attempts: **"Yes, watch member attempts"** (built on wip/staff-deny-default after its re-gate). (c) Wording for a refused help request the phone could NOT save: **"Build + mark clinician-unsigned"** — built in L397: "Your request for help was not sent, and this phone could not keep it. The numbers above work now." and the Crisis-features variant; both ⟦CLINICIAN-UNSIGNED⟧, listed for the clinician.
- **30 Nov 2026, relayed by the supervisor session:** a live help request during a sign-in lookup fault: **"do both"** — raise the ticket anonymously at once AND keep retrying the lookup in the background, linking the ticket to him if it recovers (with his consent). Built in L399 (wip/ticket-lookup-glitch).

## From `wip/staff-deny-default` (30 Nov 2026)
- **30 Nov 2026, staff-page refusal logging after the full gate (asked by the Crisis and security workstream in this session; the gate found one free account could flood the permanent audit log, slow the server that answers crisis requests and drown the crisis monitors). The operator chose, word for word: "Cap per account (Recommended)"** — each account's first 30 refused attempts per hour are logged one by one; beyond that, one entry per hour records how many more there were. Nothing is hidden (the count is kept). Supersedes the 29 Nov "log EVERY refused attempt" for volume only. Built in L395.
- **30 Nov 2026, after the L395 re-gate (asked in this session; word for word):** disk room for refusals: **"find a clever way for us to have our cake and eat it"** — built (L398): refusals go to their own file only while it is under 50 MB and the disk keeps 200 MB free; past either they are COUNTED into the account's hourly count, so the crisis record keeps its room and no refusal goes uncounted. Paging: **"Crisis only pages (Recommended)"**. Tally full (10,000 accounts in an hour): **"Count them together (Recommended)"**. Two processes on one disk: **"Don't know: make it safe (Recommended)"** — one writer per file.
- **30 Nov 2026, relayed by the supervisor session:** refusal flood: **"Add a per-IP bound"**, set generously (shared mobile addresses) — built (L398): 300 single entries per address per hour, the rest counted per account; the address held hashed in memory only. Not yet built here, queued next: the anonymous-first help ticket on a sign-in glitch ("do both") and the deletion "cut the link" test.
- **30 Nov 2026, relayed by the supervisor session (its message, word for word):** "(b) Security console watching MEMBERS' refused staff-page attempts: **"Yes, watch member attempts"** — surface member attempts on the console (already audited; this adds the view)." Also relayed: (a) /help stale-while-revalidate: **"Keep the 30-day fallback"**; (c) the unsaved-refusal wording: **"Build + mark clinician-unsigned"** (built on wip/ff-sw-proxy, L397). This reverses, for refused staff-page requests only, the 10 Nov line "a man's own sign-ins … never watched" (Amendment 01 §4d); a man's sign-ins and his data download stay unwatched. Built in L398/L401.

## From `status/operator-answers.md` on `kb/vault` (6 to 21 Dec 2026)

### 6 and 7 Dec 2026
- **Screens and look — Better Man coping content.** Operator asked for research ("the breathing stuff is jus not enough"); report at `docs/research/better-man-research-2026-12-06.md`. Asked whether to send its five recommendations to Screens to build, marked for clinician sign-off, the operator answered, word for word: "Send to Screens".
- **Screens and look (and every session touching UI) — design bar.** Operator, word for word: "The entire app's UI design needs to display complete peak mastery of every single aspect of UI UX design by today's standards on every single screen. It current does not, in my opinion"
- **INTEGRATION — free CI jobs + speed-ups.** Operator, word for word: "yes to them all" (relayed by the other supervisor; confirmed directly to this supervisor: "Yes, confirmed"). Approved: macos-latest WebKit job, Semgrep OSS in CI, OSV-Scanner beside npm audit, Android emulator job (crisis card only); plus Screens' items 1-3 (mutation --workers, Chromium e2e shards). Free only; any cost stays a §12.2 stop.

### 8 Dec 2026
- **ALL — technology bar + clarification.** Operator, word for word: "The entire app should also display only peak mastery, by today's standards of technology in its entirety across all screens and nothing else. Please note that by nothing else, I mean like nothing should be less than peak mastery. I don't mean like ignore every other bar I've said. Includes the previous time I said it." So: every earlier bar stands; "nothing else" = nothing below peak mastery. *Supervisor's reading:* named targets (Core Web Vitals good on low-end Android, WCAG 2.2 AA, PWA offline-first, SLSA, DORA, CI perf budgets), each workstream adds a technology section to its audit.
- **ALL — graphic design + psychology bar.** Operator, word for word: "The entire app should also display only peak mastery, by today's standards in graphic design and human psychology across all screens and nothing else." *Supervisor's reading:* adds to the 6 Dec UI bar, measured against named practice (type scale/grid/hierarchy/Gestalt; cognitive load, SAMHSA trauma-informed principles, men's help-seeking, self-determination theory, no dark patterns). Screens audits all screens; Crisis covers its own screens; help/crisis stay plain (LOCKED).
- **ALL — backend bar.** Operator, word for word: "The entire app's backend system design needs to display complete peak mastery of every single aspect of systems design by today's standards in every single way." (Typed first about "UI design", interrupted, then restated for the backend.) *Supervisor's reading:* the build order is unchanged; Crisis leads a backend audit after the gate-7 fixes, with Integration on infra/CI; ranked gaps go to docs/design/backend-audit-2026-12-08.md and the operator sees them before big rework. LOCKED and §12 stops hold.
- **CRISIS + INTEGRATION — security/safety bar.** Operator, word for word: "Our crisis and security, they all just need to display like peak mastery by today's standards of cybersecurity, system safety. Full stack app development. Network architecture. And backend architecture. Ensure that that standard is met." *Supervisor's reading:* widens the 8 Dec backend audit to five areas, measured against named standards (OWASP ASVS 5.0 L3 on crisis/clinical/auth, Top 10, STRIDE, NIST SSDF/SLSA, STPA/FMEA hazard analysis of the crisis path). Crisis leads after gate 7; Integration covers network + supply chain. Pen-test/clinician/lawyer items listed, not claimed.
- **SCREENS — U7 motion.** The operator looked at U7 in the preview (A4, A20, S1 @ e7418b0); asked whether to roll the motion out to more screens, answered, word for word: "Roll it out". Same guards: Best experience only; never Offline-ready, Battery saver, Calm screen, reduced motion, help/crisis/distress; sound opt-in, only after a confirmed action.
- **ALL — fix the audit gaps.** Operator, word for word: "address all this issues the audit found". *Supervisor's reading:* every gap in Integration's infra and network/supply-chain audits is approved for fixing now, a free pinned scanner included; paid items (backups/PITR plan, second instance) come inside the priced Render list. Crisis fixes its five-area audit findings without stopping per item; big redesigns, LOCKED and §12 still ask. CLINICAL_FIELD_KEY rotation is Crisis's.
- **INTEGRATION — Render.** The operator shared the Render dashboard; asked whether to set it up now or prepare first, answered, word for word: "Prepare the setup first". Integration writes render.yaml (Frankfurt), finishes /ready + graceful shutdown, a role-setup script, and a priced list of what would be created. Nothing is created on Render until the operator says yes to that list (§12.2). Synthetic data only (s72).
- **INTEGRATION — Dependabot.** Asked "Should Integration add Dependabot, which opens automatic update pull requests?", the operator answered, word for word: "Yes, add it". No auto-merge; every PR through CI.
- **PENDING DECISIONS, answered by option pick (8 Dec, asked as multiple-choice).** Crisis: sign-in after purge = "Refuse sign-in (Recommended)"; care-thread lines on a kept ticket = "Keep, remove his ID (Recommended)"; cancel control = "Add a cancel button (Recommended)"; stop sharing = "From now on (Recommended)". Integration: Frankfurt = "Confirm Frankfurt (Recommended)" (written §12.5 decision overriding the SA-region default; synthetic only until s72 lawyer sign-off); DATA_MODE=synthetic = "Add it (Recommended)"; health check = "Basic 'alive' check (Recommended)"; Render plan = word for word "the free one, bruh... isn't there a free tier?" (Integration to check free-tier limits); Trivy = "Yes, add Trivy (Recommended)"; signed provenance = "Turn it on now"; Screens: A2b link = word for word "plain explainer with an expansion option in a button leading to the full notice".

### 12, 13, 15 and 16 Dec 2026
- **SCREENS — six decisions (12 Dec).** Operator, word for word: "Yes, all six" — to the supervisor's six recommendations: (1) **A13 map:** counts per province only, no pins, small counts hidden, opt-in men only; (2) **A4 feed:** real posts only; demo posts only in demo mode; (3) **A5 feeling pick:** sent only when health-data consent is on, stored in the clinical store; (4) **A25 grootman (§12.6 approved on these terms):** mentor sees nothing clinical, never handles a crisis alone, "Get help now" on every worried message (NODE A14 → A7); (5) **E5 session thread:** plain text-only chat between the man and the expert he booked, stored protected; (6) **A16 search promise:** make "blocked men never appear" true everywhere (filter blocked authors in feed/room posts). D3 escalation: build, wording marked ⟦CLINICIAN-UNSIGNED⟧. Also: "set up the 612 tracker" — every entry of MCSA_Screens_List_v1.md checked against the code.
- **TOOLS — free libraries for the screens (13 Dec), §12.3 yes.** Operator, word for word: "yes, add all five, but definitely, please, make sure that they're on brand and, still like upgrade them to basically match our mastery standards. Like, it cannot be obvious that we used free things, right? So we can use them as a base, but definitely upgrade them." Added, pinned: bits-ui 2.24.1 (MIT) + its required peer @internationalized/date (Apache-2.0), sveltekit-superforms 3.1.0 (MIT), web-push 4.0.0 (MPL-2.0; installed, not wired: its own unit), dev @faker-js/faker 10.6.0 (MIT), dev lucide-static 1.91.0 (ISC). Built as the kit (K1, branch build/ui-kit @ e647704): headless parts styled only from the look's tokens; native picker and action-sheet menu chosen after measuring (+42 KB gz, only where used). Also asked (12 Dec turn): "I want this whole app built and fully functional by the end of today" — supervisor's honest answer: not all 612 to this bar today; the kit plus Gemini's batches are the fastest safe path.
- **SCREENS — where new screens go, and pushes (15 Dec).** Operator, word for word: "Yes to both" — to (1) push build/ui-kit and the tools branch, and (2) the supervisor's rule: a screen on the 612 list that the mock-up doesn't have gets its own page under src/routes; a screen that is only a state of an existing one stays inside it. Built as tools/gemini/scaffold.mjs (branch tools/scaffold @ 11bac06): hidden skeletons (404 outside demo builds, no test, tracker status "stub" = still to do); refuses help/crisis, mock-up screens, existing routes. Pilot: ON-05, ON-06, ON-31, ON-32, N5 scaffolded in the review checkout and in the Gemini download.
- **MASTERY, widened, and the deadline (16 Dec).** Operator, word for word: "the system needs to like display and embody invariable perfect mastery by today's standards in efficient system design, coding, programming, software development, software engineering, front end desing, ui design, ux design, hardware, IT, communications technology, human psychology, mobile application development (where applicable) and desktop application development (where applicable) . It needs to punch well above its weight and use whatever (free) third-party tools we can to achieve this, because I'm not saying like we do everything. All I'm saying is we really need to finish this like yesterday." Scope, asked: "mastery and punch stuff only to mcsa only". Deadline: "i want this done by the end of the week".

### 16 Dec 2026: the ten deletion answers
- Operator: "Accept all ten" (the recommended answers, as put in chat):
  1. Build the passphrase/passkey re-confirm for deletion (31 Oct ruling, C-67, row 180) in this unit, now.
  2. Lines say plainly "This app cannot show you an answer from the team" (no logged-out condition); ⟦CLINICIAN⟧.
  3. "Without your name" becomes "the link to your account is removed; what you wrote is kept as written"; LAWYER.
  4. An expert with a pending deletion: on-call stays off until he cancels.
  5. A post (any community write) while deletion is pending is refused, with a line pointing to Privacy.
  6. isiZulu and isiXhosa carry the incomplete mark (the new deletion/help panels are English only).
  7. When a purge removes an item an expert holds, the expert is told "This request was removed because the account was deleted."; ⟦CLINICIAN⟧.
  8. A second phone signed in to the same account clears his on-device journal and goals when it learns he is signed out.
  9. "No severity yet = urgent" stays for every source until a clinician says otherwise.
  10. Two facts still OPEN (no recommendation could be accepted): has any database other than CI's and the demo's been migrated since 8 Dec at a commit with 0047_raised_by_index.sql? What is the longest one production request may run?

### 16 and 17 Dec 2026: free quality tools
- 16 Dec, operator, word for word: "Yes, all six" (Lighthouse CI, Unlighthouse, size-limit, Knip, Trivy, Dependabot; §12.3 yes for each).

### 17 Dec 2026: four defaults
- 17 Dec, operator: "Accept all four recommended defaults". The four, as asked:
  1. An urgent help request with no alert delivered to any person: an admin may NOT close it as "not reachable" (refuse the close).
  3. Closed help requests are still deleted 30 days after he asks; the professional spec's 6-year record rule is flagged as an OPEN lawyer item.
  4. When a grootman cancels his deletion, the men's shares stay hidden from him until each man shares again.
  - *Number 2, the log-out waits, is left out (see the top).*

### 17 Dec 2026: two facts about the database
- Operator, word for word: "Look, on the database, you'll have to check. I don't know. And I also don't know what the longest single server request may run is. Like, you recommend one."
- Checked: the only deploy of record is fly.toml (jnb, migrates on deploy); no record anywhere of a deploy since 8 Dec; no Fly access from the cloud session (and a deploy is a §12.2 stop). Made safe for every database instead: index migrations from 0048 use IF NOT EXISTS (guard: tests/unit/migrations-rerunnable.test.ts).
- Recommended and built (aad9444): the database itself ends any statement at 8 s (the app's own client limit) and an idle transaction at 15 s, so one request cannot write long after a deletion's mark; the 10-minute purge settle time has a wide margin (guard: tests/tier1/db-server-timeouts.test.ts).
- *Note, 26 Dec: commit aad9444 is on no branch on GitHub, so the time limits are being built again.*

### 20 and 21 Dec 2026: when the server is overloaded
- **L327 gate 9 (20 Dec), four answers, all "(Recommended)":** "Never shed posts" (POST /api/posts never-shed like check-ins, marked not proven by a load run); "Exempt sign-in routes" (/signin, /mfa and passkey sign-in never shed, already rate-limited); "Cacheable, as #78" (the directory's page data stays cacheable, filtered or not); "Allow, marked unproven" (the exemption descriptions stay, each marked not proven, AD2 quoted).
- **L327 gate 10 (21 Dec), operator, word for word:** "Send to review queue" (asked: when the server is overloaded, where should moderators land after signing in?). Built: /signin/next sends moderators and admins to /review while /moderate would be shed.

### 26 Dec 2026
- **Deleting an account, two cases the 6 and 8 Dec answers left open** (asked by the supervisor session, answered "Yes, both" to two recommendations): (A) a man's yes to a professional's check-in is kept without his name when he deletes his account; other check-in items and automatic tickets go with him. (B) That yes does not set off the Tier 1 alerts, because a professional had already looked at his situation; its ordinary alert repeats until someone claims it, with the wait ⟦CLINICIAN-UNSIGNED⟧. Every other request with no severity is still urgent (8 Dec). A yes to build, not to merge.
- **Order of the professionals' urgent list**, asked "In which order should professionals see urgent requests?", answer, word for word: "Longest waiting first". Tier 1 stays on top. Replaces "newest first" of 6 and 8 Dec; "Pages, never hidden" stands. Already built this way on main.
- **Told to the operator, not asked:** "do both" for an "I'm not safe" while the sign-in lookup fails (30 Nov, 1 Dec) is treated as standing. The operator was invited to object.

## 26 Dec 2026: private messages while an account deletion is planned
- **Asked directly in the helper builder's session:** "Should private messages keep working, both ways, for a man whose deletion is planned?" Answer, word for word: **"Keep, both ways"**.
- **RELAYED by the supervisor session, asked there the same day:** "May the other man reply to someone whose account deletion is planned?", with the recommendation "until the account is gone". Answer, word for word: **"Yes, let him reply"**.
- Both are a yes to build, not to merge. Built as L836.
