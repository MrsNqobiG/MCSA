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
- **29 Nov 2026, account deletion with a help request in flight (relayed by the supervisor to the Crisis and security workstream, word for word as relayed):** "account DELETION with a help request in flight must now ALSO let it complete (not cancel) — match logout; identity link still erased, only the already-raised ticket lives on. Make sure a ticket already raised survives his account deletion on your side." Also 30 Nov: "fix the ticket lifecycle so a ticket can reach 'closed' (by the expert/ops flow, not the man) and the s24 purge can then proceed". Built in L381 (rights.ts), L391/L394 (closeTicket).
- **6 Dec 2026 (asked in the Crisis and security session after the deletion/close gate; word for word):**
  1. Which open tickets survive an account deletion: **"Only his own help requests (Recommended)"** — tickets he raised himself as a help request (source `help`, the "I'm not safe" path, or `manual`); check-in items and other automatic tickets are deleted with him.
  2. Who may close a ticket nobody can reach (anonymous, or account deleted): **"Admin, with a typed reason (Recommended)"** — an admin closes it as `not_reachable` with a typed reason, logged; the outcome word is ⟦CLINICIAN-UNSIGNED⟧.
  3. The expert's waiting list: **"All urgent shown, newest first (Recommended)"** — every Tier-1 ticket shown, no cap, newest waiting first; the 50 cap only below Tier 1.
  4. The delete screen: **"Build + mark for review (Recommended)"** — the build writes one plain line saying an open help request stays with the on-call team without his name, marked COPY-UNREVIEWED, ⟦LAWYER⟧ and ⟦CLINICIAN⟧.
- **8 Dec 2026 (asked in the Crisis and security session after deletion/close gate 7; word for word):**
  1. When an admin may close a request nobody can reach: **"Only after the alerts ran out (Recommended)"** — never while any expert holds it or has recorded contact; an urgent one only after its alert round AND the backup round passed with no claim; plus a minimum wait in config, ⟦CLINICIAN-UNSIGNED⟧.
  2. The delete screen: **"Honest lines, marked for review (Recommended)"** — no "everything", no "reaches someone"; his open request stays with the team without his name, nobody can reply in the app, the numbers work now; COPY-UNREVIEWED, ⟦LAWYER⟧, ⟦CLINICIAN⟧; Screens told.
  3. The expert's urgent list under a flood: **"Pages, never hidden (Recommended)"** — newest first, 50 a page, the total count and a link to older ones.
  4. The deletion and privacy branches: **"Combine them, one gate (Recommended)"**.
- **6 Dec 2026 (in this session; recorded 8 Dec):** the dev dependencies @vitest/coverage-v8 5.0.1 (**"Yes, on my branches too (Recommended)"**) and fake-indexeddb 6.2.8 (**"Yes, add fake-indexeddb (Recommended)"**).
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
- **23 Nov 2026, ~23:30 SAST, where the live banner's "Reload the list" takes the expert when the queue runs past one page (asked by session A via the supervisor; the operator's answer as relayed):** **"Top of queue"**: Reload goes to page 1, to the request to claim next (Tier 1 first, then the longest waiting); the count line says how many are waiting, and the banner says a new one arrived. No jump to the newest: the fair order stands. This matches what was built (L313's link is `/expert`; L301's status line counts the whole queue), so no app change; recorded in L320.

## 22 Nov 2026, ~01:20 and ~01:30 SAST: A5 open items, origin, L630 (relayed word for word by the supervisor session)
- **A5 open items:** "Fine do it". Show the Tier-1 RED on pre-L632 code; an honest "not saved" state when the feelings consent is off (help still always shows); the STPA row for the composer trigger; the tests for the savePost args and the offline-queued origin.
- **Should the on-call expert see that a help request came from the feeling pick on a post?** "See". Origin is carried end to end and shown on the expert's ticket view in plain words; ticket metadata in the clinical store, never in analytics or logs. /expert is session A's surface: session C builds the server and data part, session A reviews or owns the display line.
- **L630 (the log-out wipe):** the supervisor's recommendation approved ("cool"): a behavioural Playwright test (no new dependency) that both private IndexedDB stores are empty after sign-out and after account deletion; wipeDb closes open connections first, with a ~5 s timeout that reports failure and never hangs; honest failure (deletion always completes on the server, s24; if the phone wipe fails he is told plainly his private journal is still on this phone, with a tap to clear it and a retry on next open; never "wiped" falsely; sign-out the same).
- Both: quality-gate, merge into build/screens only when clean.

## 28 Nov 2026: the device wipe, L436 scope, the gate until 1 Dec (relayed by the supervisor session in `handoffs/screens-look.md` on branch `kb/vault`; recorded here 29 Nov by the Screens and look cloud session, which did not hear them directly)
- **What sign-out and account deletion leave on the phone:** operator, word for word: **"sign out keeps crisis card"**. As relayed by the supervisor: sign-out AND account deletion wipe everything user-linked EXCEPT the offline crisis card and the app shell. This supersedes Gate 0.5's "account deletion clears all Cache Storage, the crisis card included" (`docs/gate0/05-device-storage-policy.md`, amended the same day, L651). **Confirmed 29 Nov** (below).
- **L436 scope:** operator, word for word: **"Leak fix only (Recommended)"**. L436 fixes its own blockers and passes a re-gate on its own change; findings already present at `d6dd66f` move to the L433 re-gate, which stays BLOCKED.
- **Blocker 5 (`hooks.server.ts`):** the supervisor's answer: go ahead, test-first, full gate, Crisis and security to review (built as L649, widened by gate 3 as L651).
- **Until 1 Dec:** the full quality gate runs on "Crisis/consent/security only"; the Dec 1 goal is "a fully working app".

## 29 Nov 2026, about 16:50 UTC (received by this session; the time the operator answered is not known to it): deletion and the crisis card; a help request in flight at log-out (the operator's choices, relayed word for word by the supervisor session to the Screens and look cloud session, which did not hear them directly)
- **Does "sign out keeps crisis card" also cover account deletion?** **"Yes, deletion keeps it"**. Deleting the account wipes everything tied to him EXCEPT the offline crisis card and the app shell. Confirms L647/L630 as built.
- **A help request still in flight when he logs out:** **"Let it complete"**. This changes the behaviour: the request is not cancelled by a log-out; it completes so the on-call expert still receives it, and he is told it was sent. Built as L652. Open with Crisis and security: how the expert's response reaches a man who has since signed out (or that it may not); the ticket side of `/api/crisis/tickets`.

## 29 Nov 2026, about 17:05 UTC (received by this session; the time the operator answered is not known to it): deletion with a help request in flight; the shared-phone trap (the operator's choices, relayed word for word by the supervisor session; not heard directly by the Screens and look cloud session)
- **Account deletion with a help request in flight:** **"Let it complete too"**. Match the log-out behaviour: a help request already going completes even if he then deletes; the identity link is still erased, only the already-raised ticket lives on.
- **The shared-phone trap (a kept, not-yet-sent request stops him logging out):** **"Add 'log out anyway'"**. He may log out and abandon the KEPT request, told plainly it won't be sent; the numbers stay reachable, no panel over them.
- **The STPA row for this control action:** Crisis and security owns the safety file and adds it. Built as L653.

## 30 Nov 2026: four questions from gate 5 (asked by the Screens and look cloud session in its own chat; the operator chose, word for word)
- **Deleting an account right after a help request** (today the purge keeps his whole account while any ticket he raised is open, and nothing closes a ticket): **"Erase on schedule (Recommended)"**: after the 30 days his account is erased as usual; the crisis ticket is kept, its link to him cut. Server change in `src/lib/server/rights.ts` (Crisis and security). ⟦LAWYER⟧ to confirm under POPIA s24/s14.
- **"Log out anyway: my help request will not be sent"**: **"One more try first"**: the phone tries once more (up to about 19 s), and the button's words say so.
- **Deleting while a help request is still unsent:** **"No, deletion waits"**: no "Delete anyway"; deletion stays held until the request is sent or refused. The numbers stay one tap away.
- **The phone cannot read its own storage** (cannot tell whether a help request is kept): **"Ask him"**: a plain question, "Did you ask for help in the last few minutes?", and the log-out or deletion waits only if he says yes.

## 30 Nov – 1 Dec 2026: eight open questions after gate 5 (asked by the Screens and look cloud session in its own chat; the operator's choices, word for word, with the session's reading where the answer was free text)
- **A help request started WHILE a log-out or deletion is talking to the server:** **"Hold the log-out for it (Recommended)"**: before the session ends, the phone checks again and lets a new request go first ("Let it complete").
- **A database fault in the session lookup when he taps "I'm not safe":** **"do both"**. Reading: raise an anonymous Tier-1 ticket at once (fail open, no identity), AND keep his identified copy on the phone to go as his when the lookup works; the team may see both, marked as the same moment. Server side: Crisis and security.
- **An older kept request when a newer one already reached the team:** **"wait and date them"**. Reading: log-out waits for the older one too, and every request carries the time he made it (the team sees when; his panels name it).
- **His grootman during the 30-day deletion grace:** **"Stop sharing at once (Recommended)"**: asking for deletion stops all goal sharing straight away. ⟦LAWYER⟧ still confirms.
- **The help page after a refused request:** **"option 1 + or try again"**. Reading: a plain line under the numbers, "Your request did not reach the on-call team. Please call a number above now, or try again." with the request able to be asked again. ⟦COPY-UNREVIEWED⟧ ⟦CLINICIAN-UNSIGNED⟧.
- **The waits (19 s; about 62 s in all after "Try once more"):** **"Keep, clinician decides (Recommended)"**.
- **The deletion line once "Erase on schedule" lands:** **"Crisis removes it with the change (Recommended)"**: the purge change and the wording change land together, with a test that fails if the old line stays.
- **Real-phone checks** (largest font at 320 px, TalkBack, real waits, unreadable storage): **"List them for after 1 Dec"**: kept in the honesty report as not done.


## 8 Dec 2026: after the L402 gate 7 re-run (asked by the Crisis and security cloud session in its own chat; the operator's choices, word for word, with the session's reading where the answer was free text)
- **Semgrep for the pre-gate:** **"Install it here (Recommended)"**: semgrep from the hash-pinned lock on build/evidence, in this container only (no repository dependency change).
- **Sign-in once the deletion has started on the server:** first answered **"give an opt-in option for us to keep his data but anonymised or with permission identified"** (read as a new request, below), then **"Refuse sign-in (Recommended)"**: from the moment the purge starts, sign-in, recovery and new clinical writes are refused; a second Delete keeps the first due date; a final clinical pass runs before the account row goes.
- **His lines in the care thread of a kept help request:** **"Keep, id removed (Recommended)"**: the lines stay for the expert; the account id on them is replaced by a fixed blank marker in the same statement that unlinks the ticket.
- **"Sign in again before then and you can cancel":** **"Build the cancel (Recommended)"**: signed in during the 30 days, the privacy screen shows the pending deletion, its date and a button that cancels it (refused plainly once the deletion has started).
- **"Stop sharing at once" scope:** **"Refuse new shares", "Grootman deleting too", "Stay stopped on cancel"**: no new share during the grace period; a grootman who asks for deletion no longer receives or sees his men's goals; a man who cancels his deletion finds his shares stopped until he shares them again.
- **New, a separate unit after this one passes its gate:** an opt-in at deletion to keep his data **"Anonymised, for research"** ("Own unit, next (Recommended)"). Its wording comes from the operator or a lawyer, never the build; nothing about it is promised on screen until it exists. ⟦LAWYER⟧ ⟦COPY-UNREVIEWED⟧
- **A help request that names no account and was never given a severity ("not yet assessed"; gate 7 #18):** **"Alert, then closable (Recommended)"**: treat "not yet assessed" as urgent until an expert assesses it: it is alerted like Tier 1, and an admin can close it only after those alerts run out. (Session's reading: the build has no "assess" action today, so an unassessed request stays urgent for its whole life; every unassessed request is alerted, signed in or not, because the rule is about the missing severity. More on-call alerts for such requests, as the option said.)
