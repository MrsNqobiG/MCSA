# Screens-612 tracker (generated — do not edit; set statuses in config/screens-612.v0.json)

Source: `handoff/docs/claude/MCSA_Screens_List_v1.md` (612 entries). Generator: `tools/screens-612.mjs`. Operator, 12 Dec 2026: "set up the 612 tracker".

**Honest limit:** rows marked "unchecked" were found by a text search for the screen's code in `src/` and `tests/`. A code in a comment is not proof the screen works, and a screen built without naming its code shows as "not found". Only rows "works (checked)" have been checked by a person, a test or the mock-up inventory. To move a row, add it to `config/screens-612.v0.json` with evidence.

## Totals

| Status | Entries |
|---|---|
| works (checked) | 160 |
| partly works | 100 |
| demo only | 13 |
| built per the list on 1 Nov (unchecked since) | 8 |
| named in code and tests (unchecked) | 7 |
| named in code, no test (unchecked) | 20 |
| named in a test only | 10 |
| not found in code | 233 |
| skeleton only: hidden, not built (still to do) | 4 |
| not started (set by hand) | 20 |
| blocked on a decision | 6 |
| roadmap, not in scope now | 4 |
| removed or merged | 27 |
| **all** | **612** |

## By journey

| Journey | works (checked) | partly works | demo only | built per the list on 1 Nov (unchecked since) | named in code and tests (unchecked) | named in code, no test (unchecked) | named in a test only | not found in code | skeleton only: hidden, not built (still to do) | not started (set by hand) | blocked on a decision | roadmap, not in scope now | removed or merged |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| §1 A man's first visit: install, welcome and onboarding | 13 | 13 | 0 | 0 | 4 | 2 | 8 | 3 | 1 | 0 | 0 | 0 | 5 |
| §2 Majita: the brotherhood | 48 | 6 | 2 | 1 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 1 |
| §3 Better Man: growth, learning and Man Power | 16 | 18 | 4 | 0 | 0 | 6 | 0 | 5 | 3 | 0 | 0 | 0 | 6 |
| §4 Help: the human safety net | 15 | 21 | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 8 | 3 | 0 | 2 |
| §5 Messages and safety tools | 25 | 5 | 0 | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 2 |
| §6 Profile and Settings | 25 | 14 | 1 | 0 | 0 | 2 | 0 | 13 | 0 | 2 | 0 | 0 | 2 |
| §7 Grootman (mentor) journey | 0 | 5 | 0 | 0 | 0 | 1 | 0 | 47 | 0 | 0 | 0 | 1 | 0 |
| §8 Professional (pro) journey | 5 | 11 | 0 | 2 | 0 | 6 | 0 | 46 | 0 | 0 | 2 | 2 | 2 |
| §9 Moderators | 3 | 1 | 0 | 0 | 0 | 1 | 0 | 32 | 0 | 0 | 0 | 0 | 3 |
| §10 Admin, partners, sponsors and research | 1 | 2 | 0 | 0 | 1 | 1 | 1 | 44 | 0 | 4 | 0 | 1 | 3 |
| §11 Screens and states that cut across every journey | 9 | 4 | 0 | 4 | 0 | 1 | 0 | 31 | 0 | 1 | 0 | 0 | 1 |
| §12 Channels outside the app: WhatsApp and USSD | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 11 | 0 | 5 | 1 | 0 | 0 |

## §1 A man's first visit: install, welcome and onboarding

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| ON-01 | Install prompt | [D] changed | works (checked) | set by hand | /welcome/install — tests/e2e/first-visit.spec.ts, tests/e2e/onboarding-batch-03-part1..3.spec.ts (22 Dec 2026) — F29: offered on Home from the second visit, once a visit; "Not now" is kept on the phone and it is not offered again for 30 days (a stand-in: the list leaves how long open). Not tried on a real iPhone |
| ON-02 | Add to home screen on iPhone | [P] changed | partly works | set by hand | /welcome/install/iphone — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| ON-03 | Getting your phone ready | [P] keep | works (checked) | set by hand | /welcome/ready — tests/e2e/first-visit.spec.ts, tests/e2e/recovered-batch-2.spec.ts (22 Dec 2026) — F29: a first visit says on the landing that the phone is saving, then what really was saved; the page behind Settings lists each part |
| N1 | Splash / app start | [P] changed | not found in code | text search |  |
| A0 | Landing | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-27 | 18+ confirmation | [D] NEW | works (checked) | set by hand | / (on the first screen) and /welcome/age — tests/e2e/onboarding-batch-04-part1.spec.ts (chromium, 22 Dec 2026) — one tap on the landing; the server still refuses an account without the 18+ tick |
| ON-28 | Welcome story (skippable) | [D] NEW | works (checked) | set by hand | /welcome/story — tests/e2e/onboarding-batch-04-part1.spec.ts (chromium, 22 Dec 2026) — between the role choice and the notice; opens with no signal |
| ON-31 | Invite code entry (founding cohort) | [P] NEW | named in a test only | text search | tests/e2e/onboarding-batch-03-part1.spec.ts |
| ON-04 | Choose your language | [-] MERGED into ST-04 | removed or merged | list disposition | MERGED into ST-04 |
| ON-05 | What is MCSA? | [P] keep | partly works | set by hand | /welcome/about — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — linked from the landing; no audio, video or sign language clip |
| N5 | Free webinars, no account | [D] changed | named in code and tests (unchecked) | text search | src/routes/webinars/+page.svelte, tests/e2e/onboarding-batch-03-part1.spec.ts |
| A1 | Staff paths (from "Joining as a grootman, pro or moderator?") | [B] renamed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-06 | Here for someone else | [P] changed | partly works | set by hand | /welcome/someone-else — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — linked from the landing; the guidance waits for a clinician |
| ON-32 | For the people who love him (public page) | [D] NEW | partly works | set by hand | /for-family — tests/e2e/messages-batch-08-part2.spec.ts (chromium pass 19 Dec 2026, production build) — family guidance removed until a clinician signs it |
| A2 | The deal (consent) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-29 | Make it work better for me | [D] NEW | named in a test only | text search | tests/unit/batch-03-part2.test.ts |
| ON-30 | Show me around (offer and stops) | [D] NEW | partly works | set by hand | /welcome/tour — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — reached from the walk-out and Settings; stops link to the real screens instead of sitting on top of them |
| ON-07 | Under 18: help for you | [D] changed | works (checked) | set by hand | /welcome/under-18 — tests/e2e/onboarding-batch-04-part1.spec.ts (chromium, 22 Dec 2026) — one tap from the landing; nothing kept; no youth line until one is sourced and dialled |
| A2b | Your data, your call | [-] MERGED into A2 | removed or merged | list disposition | MERGED into A2 |
| ON-08 | Make it easier to read and hear | [D] changed | partly works | set by hand | /welcome/access — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — reuses AccessSettings |
| ON-09 | Privacy and safety on this phone | [D] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part2.spec.ts |
| A3 | Describe your avatar | [D] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-10 | Making your avatar | [P] keep | named in a test only | text search | tests/e2e/onboarding-batch-03-part3.spec.ts |
| ON-11 | Pick your avatar | [D] keep | named in a test only | text search | tests/unit/batch-03-part3.test.ts |
| ON-12 | Ready-made avatars | [D] keep | partly works | set by hand | /avatar/gallery — tests/e2e/onboarding-batch-03-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — real save via /api/profile/avatar (e2e mocks 401/500); placeholder art |
| ON-13 | Pick your scene | [D] keep | works (checked) | set by hand | /avatar/scene — tests/e2e/profile-scene.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F26: saved to his account; other men see it on his profile. Before he joins it stays on the phone and is offered again after. The mood-colour line is left out: whether others see mood is an open operator question. Saving without signal is not kept: he is told, and his pick stays |
| N2 | Pick your handle and passphrase | [B] changed | partly works | set by hand | the join panel — tests/e2e/onboarding-batch-04-part1.spec.ts (chromium, 22 Dec 2026) — asked when he joins, not at his first post, booking or crew |
| N3 | Your spare keys (recovery codes) | [B] keep | partly works | set by hand | the codes panel — tests/e2e/onboarding-batch-04-part1.spec.ts (chromium, 22 Dec 2026) — the codes are shown once and can be confirmed; Copy all and read-aloud not checked |
| ON-14 | Pick your phone mode | [-] REMOVED | removed or merged | list disposition | REMOVED |
| N98 | What are you working towards? | [D] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part1.spec.ts |
| ON-15 | Your first crew | [D] changed | works (checked) | set by hand | /crews/first — tests/e2e/crews.spec.ts (22 Dec 2026) |
| N99 | The walk-out | [D] changed | works (checked) | set by hand | /welcome/walkout — tests/e2e/onboarding-batch-04-part1.spec.ts (chromium, 22 Dec 2026) — once, right after joining; no sound; his own name and avatar; never after Help opened inside the app, or a failed save |
| N100 | Welcome card ("New Bruuuuu!!") | [D] renamed | partly works | set by hand | /welcome/card + /majita/new-brothers — tests/e2e/welcome-card.spec.ts (sees it, shares it, is welcomed, takes it back), tests/tier1/welcome.test.ts — F11. The card and the strip work. F23: a card opens his profile. Missing: nothing is queued offline (it says so); no line from a grootman on duty (grootman design); after joining he finds it in Your places and on the strip, not through the walk-out (N99) |
| ON-16 | Quick tour | [-] REMOVED | removed or merged | list disposition | REMOVED |
| ON-17 | Your first check-in: how it works | [-] MERGED into MJ-01 | removed or merged | list disposition | MERGED into MJ-01 |
| ON-18 | You're one of N majita (first map reveal) | [D] changed | named in a test only | text search | tests/unit/batch-04-part1.test.ts |
| ON-19 | Can we let you know? | [P] changed | named in code and tests (unchecked) | text search | src/lib/do-over-milestones.js, tests/unit/batch-04-part2.test.ts |
| ON-20 | Lock MCSA with a PIN? | [P] changed | named in a test only | text search | tests/e2e/onboarding-batch-04-part2.spec.ts |
| N4 | PIN set / PIN unlock | [D] changed | skeleton only: hidden, not built (still to do) | set by hand | /lock/pin, /lock/unlock — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — PIN lock NOT switched on (operator item) |
| N101 | First milestone | [D] changed | works (checked) | set by hand | /milestones/[id] — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026), tests/e2e/profile-details.spec.ts — F3: opens only for a milestone he reached; F23: shares to his crew, the Wins wall or outside; joining a first crew counts. Finishing a challenge is not a milestone yet (challenges stay on the phone). A share does not wait for signal: his words stay in the box |
| ON-21 | Ask the brothers for a new avatar | [D] changed | named in code and tests (unchecked) | text search | src/lib/do-over-milestones.js, tests/unit/batch-04-part2.test.ts |
| ON-22 | Do-over vote card | [D] changed | not found in code | text search |  |
| ON-23 | Do-over result | [P] keep | not found in code | text search |  |
| ON-24 | Welcome back | [D] keep | named in code and tests (unchecked) | text search | src/lib/onboarding-part2.js, tests/e2e/onboarding-batch-04-part3.spec.ts |
| /signin | Sign in | [B] keep | named in code, no test (unchecked) | route exists | src/routes/signin/+page.svelte |
| /recover | Get back in | [B] changed | named in code, no test (unchecked) | route exists | src/routes/recover/+page.svelte |
| ON-25 | Can't get back in | [P] keep | partly works | set by hand | /recover/cant-get-in — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |
| N6 | Signed out (session expired or elsewhere) | [P] changed | partly works | set by hand | /session-expired — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — nothing links to it yet |
| ON-26 | First visit, no signal | [P] changed | partly works | set by hand | /welcome/no-signal — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) |

## §2 Majita: the brotherhood

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A4 | Majita home (feed) | [B] changed | works (checked) | mock-up inventory, set by hand | Home — tests/e2e/today-card.spec.ts, tests/tier1/today.test.ts, tests/e2e/home-real.spec.ts, tests/e2e/home-older.spec.ts, tests/tier1/recovery-feed.test.ts (22 Dec 2026) — F25, F28, F31: only real posts, older ones to the last, the Today card first, and with no signal the posts this phone last saw, with nothing to press that could not be saved |
| N100 | New majita strip / welcome card | [D] changed | partly works | set by hand | /welcome/card + /majita/new-brothers — tests/e2e/welcome-card.spec.ts (sees it, shares it, is welcomed, takes it back), tests/tier1/welcome.test.ts — F11. The card and the strip work. F23: a card opens his profile. Missing: nothing is queued offline (it says so); no line from a grootman on duty (grootman design); after joining he finds it in Your places and on the strip, not through the walk-out (N99) |
| A16 | Search | [B] changed | partly works | mock-up inventory, set by hand | Search — tests/e2e/screens-search.spec.ts, tests/tier1/search-posts.test.ts, tests/unit/search.test.ts (22 Dec 2026) — F33: what he types is looked for on his phone; one button looks through all posts he may see, and his words are not kept. Left: talks and the help directory (nothing verified in them yet) and voice |
| A26 | Notifications | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A9 | Daily check-in (overlay) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-01 | First check-in: what happens to your face | [D] changed | named in code and tests (unchecked) | text search | src/lib/majita.js, tests/e2e/majita-batch-05-part1.spec.ts |
| MJ-02 | Checked in | [D] changed | works (checked) | set by hand | Home, after a check-in — tests/e2e/after-checkin.spec.ts, tests/tier1/checkin-today.test.ts (22 Dec 2026) — F40: rounded down to 5, nothing under 10, only for a man who checked in. The link to today's map waits for the map (A13) |
| MJ-22 | Want to talk about it? (after a check-in) | [D] NEW | partly works | set by hand | Home, after a check-in — tests/e2e/after-checkin.spec.ts (22 Dec 2026) — F40: journal, crew, professional, Fireside and majita work. The grootman choice waits for the operator to approve that design; the majita box opens empty |
| MJ-23 | Your week | [D] NEW | works (checked) | set by hand | /majita/week — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3: real; Plan steps are added on the phone. "Can we talk?" joins the backed count with M18 |
| MJ-24 | Your week in check-ins (opt-in) | [D] NEW | works (checked) | set by hand | /majita/week/check-ins — tests/e2e/week-checkins.spec.ts (chromium, 23 Dec 2026) — F46: opt-in, on this phone only, encrypted, with his health consent |
| MJ-03 | Heavy-day help card (heaviest face) | [D] changed | partly works | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — numbers, breathing, the honest line about his check-in, a person, Not now; no Net (N17), safety plan (N24) or encouragement line; words unsigned |
| A13 | Majita map | [B] changed | demo only | mock-up inventory, set by hand | /majita/map — tests/e2e/majita-batch-05-part1.spec.ts (chromium pass 19 Dec 2026, production build) — synthetic aggregates; mood layer is the open mood-ring question |
| A11 | Find a Fireside | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N7 | Start a Fireside (request) [B as a button; flow P] | [-] changed | works (checked) | set by hand | /firesides/request — tests/e2e/screens-firesides.spec.ts (ask, reload, waiting; a moderator approves and it opens), tests/tier1/firesides-community.test.ts — F10. The language list is the app's five |
| A10 | Fireside (room view) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-04 | Fireside rules and pins | [D] keep | works (checked) | set by hand | /firesides/rules?room= — tests/e2e/fireside-weekly.spec.ts (house rules, then the moderator's own rules and pin; offered on first join) — F10. No offline copy of the rules yet |
| MJ-05 | Better Man Journey (the sensitive Fireside) | [D] changed | named in code and tests (unchecked) | text search | src/lib/firesides-challenges.js, tests/e2e/majita-batch-05-part2.spec.ts |
| A18 | Fireside settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-25 | Fireside challenge: pick a rival | [D] NEW | works (checked) | set by hand | /challenges/new — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — stand-in: any man in a Fireside may send; same rival again after 7 days |
| MJ-26 | Challenge invite (rival Fireside) | [D] NEW | works (checked) | set by hand | /challenges/[id] (invited) — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — stand-in: any man in the rival Fireside may say yes; open 3 days; never the sender |
| MJ-27 | Play or cheer | [D] NEW | works (checked) | set by hand | /challenges/[id] (running) — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) |
| MJ-28 | Challenge in progress | [D] NEW | works (checked) | set by hand | /challenges/[id] (running) — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) |
| MJ-29 | How scoring works | [D] NEW | works (checked) | set by hand | /challenges/scoring and the sheet — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — wording not reviewed |
| MJ-30 | Challenge result card | [D] NEW | works (checked) | set by hand | /challenges/[id] (done) — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — worked out on the server; no number is stored; stand-in: three men a side |
| MJ-31 | Fireside leaderboard | [D] NEW | works (checked) | set by hand | /challenges/leaderboard — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — stand-in: a season is a quarter |
| MJ-32 | Challenge walkthrough | [D] NEW | works (checked) | set by hand | /challenges/walkthrough — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) |
| N11 | Weekly Fireside ritual | [P] keep | works (checked) | set by hand | /firesides/ritual?room= — tests/e2e/fireside-weekly.spec.ts (waits for its moderator, opens, two men answer, closes), tests/tier1/firesides-community.test.ts — F10. Each moderator sets the day and time. Text only. No card on Home yet |
| MJ-06 | Timeout notice | [D] keep | works (checked) | set by hand | /firesides/timeout — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) — one room only; the lengths (24 hours, 3 days, 7 days) are stand-ins |
| A5 | Post composer | [B] changed | partly works | mock-up inventory, set by hand | Composer — tests/e2e/post-offline.spec.ts, tests/e2e/own-post.spec.ts, tests/e2e/home-real.spec.ts, tests/tier1/post-visibility.test.ts (22 Dec 2026) — F32: a draft is never lost; a post is kept on the phone before it is sent and goes by itself, once. Left: a sticker in a post, voice, and the unsigned line about who can read the wall (it names applicants, who cannot read posts in this build) |
| MJ-07 | Heavy-words card (on-phone pre-sort) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | src/lib/majita-part2.js, tests/e2e/majita-batch-06-part1.spec.ts |
| A6 | Sticker picker | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-08 | Voice input: first-use notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| MJ-09 | Post held for a moderator | [D] changed | demo only | set by hand | /posts/held — tests/e2e/majita-batch-06-part1.spec.ts (chromium pass 19 Dec 2026, production build) — copy CLINICIAN-UNSIGNED |
| N8 | Post view and replies [P screen; replies D] | [-] changed | works (checked) | set by hand | /posts/[id] — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — reads one post with its replies; reply, react, save and ask for a rally are saved and read back |
| MJ-10 | Post actions (someone else's post) | [D] keep | works (checked) | set by hand | /posts/[id] (options on another man's post or reply) — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — report and block are real, and save, copy link |
| MJ-11 | Your post: options | [D] changed | works (checked) | set by hand | /posts/[id] (options on his own post) — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — edit, replies on/off, delete, show or hide the reaction counts |
| MJ-12 | Edit post | [D] keep | works (checked) | set by hand | /posts/[id]/edit — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — 15-minute window is a stand-in (config/one-post.v0.json) until the operator sets it; earlier words are staff-only |
| MJ-13 | Delete post | [D] keep | works (checked) | set by hand | /posts/[id]/delete — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — gone for everyone at once; words are wiped after any open report or safety item on it ends |
| N9 | Report a post [B text; flow P] | [-] keep | works (checked) | set by hand | /posts/report and the sheet on Home, a Fireside, a profile and a conversation — tests/e2e/protect-offline.spec.ts, tests/tier1/reports.test.ts, tests/e2e/firesides.spec.ts (22 Dec 2026) — F30: the report is in the database once; with no signal it is kept on the phone and goes by itself |
| MJ-14 | "I'm worried about him" | [D] keep | partly works | set by hand | /worried — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — with no signal he reads that it was not sent; it is not kept on the phone to send later |
| MJ-15 | Ask for a rally | [D] changed | works (checked) | set by hand | /rally/request — tests/e2e/rally.spec.ts, tests/tier1/rally.test.ts (22 Dec 2026) — three asks a day is a stand-in |
| MJ-16 | "Brothers want to back you | [-] open a rally?" [D] — keep | works (checked) | set by hand | /rally/confirm — tests/e2e/rally.spec.ts, tests/tier1/rally.test.ts (22 Dec 2026) — after his yes a moderator opens the words; a moderator's own offer waits for MD-12 |
| A12 | Rally moment | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N96 | Wins wall | [D] changed | works (checked) | set by hand | /wins — tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026) — F2: real wins and shown shoutouts; counts go to the author alone |
| MJ-17 | Post a win | [D] changed | works (checked) | set by hand | /wins/new — tests/e2e/crews.spec.ts, tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026) |
| N97 | Pass it down (ask / answer) | [D] changed | works (checked) | set by hand | /pass-it-down — tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026) — F2: real questions and answers; helpful marks are private to the two men |
| N102 | Shoutout compose | [D] changed | works (checked) | set by hand | /shoutouts/new — tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026), tests/tier1/crews.test.ts, tests/e2e/profile-details.spec.ts — F2: real between a member and his grootman, from a grootman to any member, and between crew mates (F7), from his name in the crew (F23); no link on another man's profile yet. Does not wait for signal: his line stays in the box |
| N103 | Shoutouts received | [D] keep | works (checked) | set by hand | /shoutouts — tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026) — F2: real; private until he shows one |
| N86 | Crews home | [D] changed | works (checked) | set by hand | /crews — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) |
| N87 | Join a crew: theme → language → time | [D] changed | works (checked) | set by hand | /crews/join — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) — two crews at most is a stand-in |
| MJ-18 | Browse open crews / join by code | [D] changed | works (checked) | set by hand | /crews/browse — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) |
| MJ-19 | Crew charter and small-group privacy [D charter; P privacy note] | [-] changed | works (checked) | set by hand | /crews/charter — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) — charter wording not reviewed by a professional |
| N88 | Start a crew | [D] changed | works (checked) | set by hand | /crews/start — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) — who guides a crew waits for the operator's yes on the grootman design; a moderator holds it until then |
| N89 | Crew page | [D] changed | works (checked) | set by hand | /crews/[id] — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) — the moderator who holds a crew reads only what is reported, not the chat |
| MJ-33 | Crew goal | [D] NEW | works (checked) | set by hand | /crews/[id]/goal — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) — the list of goals is a stand-in |
| N90 | Crew huddle | [D] changed | works (checked) | set by hand | /crews/[id]/huddle — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts (22 Dec 2026) — a grootman backup to open it waits for the grootman design; the Wednesday slot for weekday evenings and the 60 minutes are stand-ins |
| MJ-34 | Huddle awards | [D] NEW | works (checked) | set by hand | /crews/[id]/awards — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts (22 Dec 2026) — starts only when a moderator has approved three award names |
| MJ-35 | Suggest an award (private) | [D] NEW | works (checked) | set by hand | /crews/[id]/awards/suggest — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts (22 Dec 2026) — grootman awards (GM-28) not built |
| MJ-20 | Crew merge offer | [D] keep | works (checked) | set by hand | /crews/[id]/merge — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts (22 Dec 2026) |
| MJ-21 | Leave or move crew | [D] keep | works (checked) | set by hand | /crews/[id]/leave — tests/e2e/crews.spec.ts, tests/tier1/crews.test.ts (22 Dec 2026) |

## §3 Better Man: growth, learning and Man Power

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N114 | Better Man home (five parts) | [D] renamed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-01 | First visit: what Better Man is | [P] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| L1 | Courses (Learn) | [B] changed | demo only | mock-up inventory, set by hand | /better-man/courses — tests/e2e/courses.spec.ts, tests/unit/courses-store.test.ts — F14: his progress, Carry on and "see again" are real, on the phone. The courses are DEMO copy; no filter, no download |
| BM-02 | Course page (lessons list) | [P] changed | demo only | set by hand | /better-man/courses/[id] — tests/e2e/courses.spec.ts, tests/unit/courses-store.test.ts — F14: finished lessons are kept on the phone and can be undone. The course itself is still DEMO copy; no download, no grootman check-in |
| L2 | Lesson player (read-aloud) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| BM-03 | Lesson complete | [D] changed | demo only | set by hand | /better-man/courses/[id]/complete — tests/e2e/courses.spec.ts, tests/unit/courses-store.test.ts — F14: the tick, his answer and "show me again" are kept on the phone. Answers are not counted anywhere (needs the de-identified store); demo course; no Man Power |
| BM-04 | Course finished | [P] changed | demo only | set by hand | /better-man/courses/[id]/finished — tests/e2e/courses.spec.ts, tests/unit/courses-store.test.ts — F14: says done only when every lesson is ticked; demo course; no Man Power, no milestone offer |
| BM-05 | Optional extra (premium course or ebook) | [D] changed | skeleton only: hidden, not built (still to do) | set by hand | /better-man/courses/extra, tasks/confirm, brothers-fund — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — "coming soon" / not connected |
| BM-06 | Downloads for offline | [P] keep | partly works | set by hand | /better-man/downloads — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — the pictures really kept on the phone, measured and removable; courses and talks cannot be downloaded |
| N115 | Start a Plan from a lesson | [D] renamed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N116 | Choose a co-signer | [D] changed | partly works | set by hand | /better-man/plans/cosign/choose — tests/e2e/cosign-brother.spec.ts (ask, seen, a line, co-signed, passed, changed), tests/tier1/cosign.test.ts, tests/unit/plans.test.ts — F12: a crew brother or his grootman. A moderator, his Net and "myself" are not offered; nothing is queued offline (it says so) |
| BM-07 | Co-sign request sent (his waiting view) | [P] changed | works (checked) | set by hand | /better-man/plans/cosign/sent — tests/e2e/cosign-brother.spec.ts (ask, seen, a line, co-signed, passed, changed), tests/tier1/cosign.test.ts, tests/unit/plans.test.ts — F12. "Seen" is known for a brother, not for a grootman |
| N117 | Co-sign request (co-signer's view) | [D] changed | partly works | set by hand | /cosign, /cosign/[id] — tests/e2e/cosign-brother.spec.ts (ask, seen, a line, co-signed, passed, changed), tests/tier1/cosign.test.ts, tests/unit/plans.test.ts — F12: a brother's view works. The grootman's own view has no "not me this time" (grootman design) |
| BM-08 | Co-sign answer (his view) | [P] keep | works (checked) | set by hand | /better-man/plans/cosign/answer — tests/e2e/cosign-brother.spec.ts (ask, seen, a line, co-signed, passed, changed), tests/tier1/cosign.test.ts, tests/unit/plans.test.ts — F12 |
| N91 | My plans | [D] renamed | works (checked) | set by hand | /better-man/plans, new, [id] — tests/e2e/plan-reminder.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/unit/plan-reminder.test.ts (chromium, 23 Dec 2026) — F48: his own reminder shows on Home (no push), Stuck?, and sharing a win; Ask a grootman comes with the grootman pages |
| N92 | Start a Plan (goal + if-then step) | [D] renamed | works (checked) | set by hand | /better-man/plans, new, [id] — tests/e2e/plan-reminder.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/unit/plan-reminder.test.ts (chromium, 23 Dec 2026) — F48: his own reminder shows on Home (no push), Stuck?, and sharing a win; Ask a grootman comes with the grootman pages |
| BM-09 | Plan detail and progress | [D] renamed | works (checked) | set by hand | /better-man/plans, new, [id] — tests/e2e/plan-reminder.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/unit/plan-reminder.test.ts (chromium, 23 Dec 2026) — F48: his own reminder shows on Home (no push), Stuck?, and sharing a win; Ask a grootman comes with the grootman pages |
| BM-30 | Guided goal journal (WOOP + if-then) | [D] NEW | works (checked) | set by hand | /better-man/plans/[id]/journal — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — saved encrypted on the phone; prompts PRO-UNREVIEWED |
| BM-31 | Task offer (accept or decline) | [D] NEW | skeleton only: hidden, not built (still to do) | set by hand | /better-man/tasks/offer — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — no source of offers: empty state; demo build shows a synthetic offer |
| BM-32 | Confirm a finished task (setter or co-signer) | [D] NEW | skeleton only: hidden, not built (still to do) | set by hand | /better-man/courses/extra, tasks/confirm, brothers-fund — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — "coming soon" / not connected |
| BM-35 | Tools home | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — tool steps and card wording CLINICIAN-UNSIGNED |
| BM-36 | Tool player (calm shell) | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — tool steps and card wording CLINICIAN-UNSIGNED |
| BM-37 | Tool evidence and source | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — tool steps and card wording CLINICIAN-UNSIGNED |
| BM-38 | After a tool (three short questions) | [D] NEW | partly works | set by hand | /better-man/tools/[id]/after — tests/e2e/better-man.spec.ts, tests/unit/batch-13-part1.test.ts (22 Dec 2026) — F16: the tool and "Did that help?" are kept on the phone. How he feels and his note are not (storage policy needs the operator); no booking offer from a low score or frequent use (thresholds open); no group totals |
| BM-39 | "Is this normal?" cards | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — tool steps and card wording CLINICIAN-UNSIGNED |
| BM-41 | My patterns (on his phone) | [D] NEW | partly works | set by hand | /better-man/tools/patterns — tests/e2e/better-man.spec.ts, tests/unit/batch-13-part1.test.ts (22 Dec 2026) — F16: his own counts with the reason, on, off and reset. "Share with my pro" not built: the regulatory adviser must look first; thresholds are stand-ins |
| N118 | Goal reflection | [-] MERGED into BM-30 | removed or merged | list disposition | MERGED into BM-30 |
| BM-10 | Plan done | [P] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N93 | Weekly look-back | [D] changed | works (checked) | set by hand | /better-man/lookback — tests/e2e/better-man.spec.ts, tests/unit/batch-13-part1.test.ts, tests/unit/goals.test.ts (22 Dec 2026) — F16: his week counted on the phone, two questions kept in his journal, done once a week. No reminder |
| N94 | Challenge library | [D] changed | works (checked) | set by hand | /better-man/challenges — tests/e2e/better-man.spec.ts, tests/unit/batch-13-part1.test.ts (22 Dec 2026) — F16: shows which one he is in; four solo challenges, wording build-written. No alcohol challenge (clinician) |
| N95 | Challenge in progress (solo) | [D] changed | works (checked) | set by hand | /better-man/challenges/[id] — tests/e2e/better-man.spec.ts, tests/unit/batch-13-part1.test.ts (22 Dec 2026) — F16: start, done, not today, leave, end of the weeks, a win or a Plan; encrypted on the phone |
| N119 | Journal list | [D] changed | partly works | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts — F13: his own journal works on the phone, with no signal too. A request from a pro (BM-33), sharing into it (BM-42) and a PIN lock are not built |
| BM-11 | Journal entry (write and read) | [D] changed | partly works | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts — F13: write, prompts, unsaved words kept, save, read, delete. No voice input and no read-aloud on this page |
| BM-12 | Quiet help card (journal) | [D] changed | partly works | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts — the card shows on his phone only and opens the help card; the numbers are not on the card itself, and N17 and N24 do not exist; wording CLINICIAN-UNSIGNED |
| BM-13 | Journal privacy (first-use notice and privacy page) | [D] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-14 | Export or delete journal | [D] keep | works (checked) | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts — export to a file, delete one, delete all |
| BM-15 | Backup choice (journal and goals) | [D] keep | not found in code | text search |  |
| BM-33 | Journal request received | [D] NEW | not found in code | text search |  |
| BM-34 | Choose entries to send | [D] NEW | not found in code | text search |  |
| BM-42 | Share into my journal (from another app) | [D] NEW | not found in code | text search |  |
| BM-43 | Share my story (lived-experience consent) | [D] NEW | named in code, no test (unchecked) | text search | src/routes/better-man/courses/[id]/lesson/[lessonId]/+page.svelte |
| N26 | Indaba: live talks and webinars | [D] changed | not found in code | text search |  |
| BM-16 | Talk detail and sign-up | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte |
| BM-17 | Live talk | [D] changed | named in code, no test (unchecked) | text search | src/routes/events/[id]/+page.svelte |
| BM-18 | Recorded talk player | [D] keep | named in code, no test (unchecked) | text search | src/lib/better-man-more.js, src/routes/events/[id]/rsvp/+page.svelte |
| BM-40 | Better Man: Pros | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N12 | Events and conferences | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte, src/routes/events/[id]/+page.svelte |
| BM-45 | Ask the brother's fund (private) | [D] NEW | works (checked) | set by hand | /better-man/brothers-fund — tests/e2e/brothers-fund.spec.ts, tests/tier1/brothers-fund.test.ts (22 Dec 2026) — F15: he asks, an admin decides, he reads the answer. Closed while the fund is empty. Not queued offline. No money moves in the app |
| BM-46 | Nominate a brother (private) | [D] NEW | works (checked) | set by hand | /better-man/brothers-fund — tests/e2e/brothers-fund.spec.ts, tests/tier1/brothers-fund.test.ts (22 Dec 2026) — F15: he names a crew brother, his grootman or his mentee; only a yes reaches the brother, never who named him. Not queued offline |
| BM-19 | Event check-in (Man Power) | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte |
| BM-20 | Man Power wallet | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-21 | How Man Power works | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-22 | Rewards catalogue | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-23 | Redeem: your one-time code | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-24 | Man Power terms | [P] changed | works (checked) | set by hand | /better-man/man-power/terms — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — LEGAL-UNSIGNED; the company name is still needed |
| BM-25 | Man Power earned notice | [P] changed | works (checked) | set by hand | crew huddle, Learn — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — shown when he earns it himself; what a brother gives him shows on My Man Power |
| N101 | Milestone card + share | [D] changed | works (checked) | set by hand | /milestones/[id] — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026), tests/e2e/profile-details.spec.ts — F3: opens only for a milestone he reached; F23: shares to his crew, the Wins wall or outside; joining a first crew counts. Finishing a challenge is not a milestone yet (challenges stay on the phone). A share does not wait for signal: his words stay in the box |
| BM-29 | My milestones | [-] MERGED into PF-06 | removed or merged | list disposition | MERGED into PF-06 |

## §4 Help: the human safety net

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A8 | Help tab (home of Help) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| /help | Offline crisis card | [B] changed | partly works | set by hand | static/help-card.html — tests/e2e/crisis-path.spec.ts, tests/tier1/gc1-help-adversarial.test.ts (read against its entry 31 Dec 2026) — 6 kB, no scripts, works with no signal. It says "Numbers checked 4 September 2026" and nothing on file shows that check (the operator chooses the words, MP-13). Missing: the check note on each line and the Listen link |
| HP-01 | All numbers (the verified numbers list) | [P] changed | partly works | set by hand | /help/numbers — tests/e2e/help-numbers.spec.ts, tests/e2e/gc1-help-adversarial.spec.ts, tests/e2e/help-ways-on.spec.ts (read against its entry 31 Dec 2026) — missing: the language chips, which wait for the translations (no line of this page has been supplied in another language) |
| HP-02 | Tap-to-call confirmation | [-] REMOVED | removed or merged | list disposition | REMOVED |
| A7 | Crisis routing: "What do you need right now?" | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N20 | "Is this you?" (merged with the counsellor ask) | [D] changed | works (checked) | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — switch off: one screen, three answers, one with his handle; switch on: it goes at once and "I'm not <handle>" takes the name off the same request. The append-only audit log keeps the account id on a request that went first. Clinician and lawyer to confirm |
| N21 | Request status | [D] changed | works (checked) | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — 31 Dec 2026, read against its entry: built, saved and tested; waits for the clinician's signature. sent, alerted, taken, nobody yet, closed, kept, failed: each only when the server says it, with the time; no call-back (HP-07 needs the operator) |
| HP-03 | No counsellor free | [D] changed | partly works | set by hand | A8, line ticketNobodyYet — tests/e2e/help-card.spec.ts (read against its entry 31 Dec 2026) — the line and the numbers are there; missing: "Call my net", "My safety plan", and closing the request from here |
| HP-04 | Saved on this phone (offline request) | [D] changed | works (checked) | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — kept encrypted, never shown as sent, sent first when signal returns; the way to write a message himself opens with no signal; words unsigned |
| HP-05 | Care thread | [D] changed | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/care-thread.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — /care: numbers first, whether a professional has his request, messages both ways; no voice input, call-back, or message kept with no signal |
| HP-06 | Ask-first notice: "Someone from MCSA would like to check in" | [D] changed | partly works | set by hand | /care/question — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — the question ships switched off (askOn) until a clinician and a lawyer sign it; with no signal his answer is not kept to send later |
| HP-07 | Call-back number for this request | [D] changed | blocked on a decision | set by hand | not built: keeps a man's phone number, so the operator decides first |
| HP-08 | One-time location share request | [D] changed | blocked on a decision | set by hand | not built: shares a man's location, so the operator decides first |
| HP-09 | Location shared / not shared | [P] keep | blocked on a decision | set by hand | not built: shares a man's location, so the operator decides first |
| HP-10 | Next-morning follow-up | [D] keep | works (checked) | set by hand | tests/tier1/follow-up.test.ts, tests/e2e/follow-up.spec.ts — 31 Dec 2026, read against its entry: built, saved and tested; waits for the clinician's signature. the message is on /care under the numbers, sent by a person; the line in his app is built and off (clinician) |
| HP-11 | Gentle follow-up, then "door open" | [D] keep | partly works | set by hand | tests/tier1/follow-up.test.ts, tests/e2e/follow-up.spec.ts — one gentle message, then the door-open line; sending is off until the clinical lead sets the time; no call-back (no number is held) |
| HP-12 | Close this conversation | [P] keep | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/care-thread.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — asked first, says what stays, keep or close; no safety plan or Net to point to yet, and not with no signal |
| N22 | Someone else is in danger [B as option; flow P] | [-] changed | works (checked) | set by hand | /help/someone-else — tests/e2e/help-numbers.spec.ts, tests/e2e/gc1-help-adversarial.spec.ts, tests/e2e/help-ways-on.spec.ts (read against its entry 31 Dec 2026) — built and tested; waits for the clinician's signature (what to say, can't stay on the line, the pointer to "I'm worried about him") |
| N23 | Text instead of calling [B as option] | [-] keep | works (checked) | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — 31 Dec 2026, read against its entry: built, saved and tested; waits for the clinician's signature. /help/write: WhatsApp line with words filled in, an SMS to someone he picks, no scripts, opens with no signal. ⟦NEEDS-SOURCE: a listed line that takes SMS⟧ |
| HP-13 | Heavy check-in help card [D card; B escalation] | [-] changed | partly works | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — same card as MJ-03; same parts missing |
| HP-14 | GBV help-first card | [D] keep | works (checked) | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — 31 Dec 2026, read against its entry: built and tested; waits for the clinician, the GBV reviewer and the lawyer. three variants with the numbers, a person, the Better Man Journey Fireside, Not now; no language beyond English word lists; the post is not held (HP-15 waits for the operator); words unsigned by clinician, GBV sector, lawyer |
| HP-15 | "Your post is waiting for a person" | [D] changed | not started (set by hand) | set by hand | not built: a post goes up at once today. Holding posts needs the operator: CLAUDE.md §2 says the word list never blocks a post |
| N15 | His Net: manage | [D] changed | partly works | set by hand | tests/tier1/net.test.ts, tests/e2e/net.spec.ts — /net: his Net, who asked him, the Nets he is in; switched off until a clinician signs its wording |
| HP-16 | Invite to my Net | [D] changed | partly works | set by hand | tests/tier1/net.test.ts, tests/e2e/net.spec.ts — /net/invite: switched off until a clinician signs its wording; the form has not been seen in a browser |
| N16 | Net invite received | [D] changed | partly works | set by hand | tests/tier1/net.test.ts — the ask on /net; a no reads as "not yet" to the man who asked; never seen in a browser yet, the Net is switched off |
| N17 | Call my net | [D] keep | partly works | set by hand | tests/tier1/net.test.ts, tests/e2e/net.spec.ts — /net/call: numbers first; the form is switched off until a clinician signs its wording and has not been seen in a browser |
| HP-17 | Net call: sent / not sent yet | [D] changed | partly works | set by hand | tests/tier1/net.test.ts — how many men it went to, never that one has read it; with no signal nothing is kept and the browser shows its own error: "not sent yet" is not built |
| N18 | Incoming Net call (member side) | [D] changed | partly works | set by hand | tests/tier1/net.test.ts, tests/e2e/net.spec.ts — /net/call/[id]: who asked, his line, how to respond (unsigned by a clinician), the numbers; in-app notice only |
| HP-18 | Remove from Net / leave a Net | [D] keep | partly works | set by hand | tests/tier1/net.test.ts, tests/e2e/net.spec.ts — /net/leave: asked first, then done; nobody is told |
| N24 | My safety plan (view) | [D] keep | not started (set by hand) | set by hand | not built; keeping a safety plan on the phone needs the operator (device storage policy) |
| HP-19 | Safety plan: create or edit a step | [D] keep | not started (set by hand) | set by hand | not built; see N24 |
| HP-20 | Ask an expert: write a question | [D] changed | demo only | set by hand | /ask-expert (read against its entry 31 Dec 2026) — sample data only here; the real one, saved and tested, is F95 on build/men-ask-expert and is not in this branch |
| HP-21 | Question sent | [D] keep | demo only | set by hand | /ask-expert/sent (read against its entry 31 Dec 2026) — sample data only here; the real one, saved and tested, is F95 on build/men-ask-expert and is not in this branch |
| HP-22 | The expert's answer | [D] changed | demo only | set by hand | /ask-expert/[id] (read against its entry 31 Dec 2026) — sample data only here; the real one, saved and tested, is F95 on build/men-ask-expert and is not in this branch |
| HP-23 | My questions | [P] changed | demo only | set by hand | /ask-expert/mine (read against its entry 31 Dec 2026) — sample data only here; the real one, saved and tested, is F95 on build/men-ask-expert and is not in this branch |
| A22 | Find an expert (directory) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A23 | Expert profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| HP-24 | Your free sessions and sponsor code | [D] changed | not started (set by hand) | set by hand | no code; what a course is waits for the clinical lead (read against its entry 31 Dec 2026) |
| HP-25 | No sessions left: waitlist | [D] changed | not started (set by hand) | set by hand | no code (read against its entry 31 Dec 2026) |
| A24 | Book a session (slots) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N28 | Share my details with this professional | [D] keep | not started (set by hand) | set by hand | no code; keeps his real name and an emergency contact, so the operator and a lawyer decide first (read against its entry 31 Dec 2026) |
| HP-26 | Booking confirmation | [P] changed | works (checked) | set by hand | /bookings/confirmation?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: his booking as the server holds it, and the way on: two questions once, reminders, calendar file, cancel or change |
| HP-31 | Two quick questions (after the first booking) | [D] NEW | works (checked) | set by hand | /bookings/questions?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: once, after the first confirmed booking; answers kept with no name, booking or time |
| HP-27 | Reminders: push and SMS opt-in | [D] changed | partly works | set by hand | /bookings/reminders?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: two neutral reminders in his notifications. No SMS and no phone number (operator); push is not built, so he sees them only when he opens MCSA |
| N29 | My bookings | [P] changed | partly works | set by hand | /bookings — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: coming up, past, cancelled, and How was it?. Missing: joining a call (N30, no call provider), the reserved course, the list with no signal |
| HP-28 | Reschedule or cancel | [P] keep | works (checked) | set by hand | /bookings/change?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: one booking moves to a new time in one step; the old time is never lost to a time someone else took; the professional is told and must confirm again |
| N30 | Session (member side) [D hybrid; R in-app] | [-] changed | not started (set by hand) | set by hand | no code; a call needs a call provider (CLAUDE.md §12.3) (read against its entry 31 Dec 2026) |
| HP-29 | After the session ("How was it?") | [P] changed | partly works | set by hand | /bookings/after?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: how it was, for staff only, in closed groups of ten. Refer a brother (N110) waits for the lawyer |
| HP-30 | Share how it went | [D] NEW | partly works | set by hand | /bookings/share — tests/e2e/bookings-native.spec.ts, tests/unit/batch-02-part2.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: to one brother, a crew, a Fireside or the wall. Missing: the card has words only, no link to Help or the tool; a crew huddle; only a message to a brother waits with no signal |
| N111 | Rate a professional | [-] MERGED into HP-29 | removed or merged | list disposition | MERGED into HP-29 |
| N110 | Refer a brother to this professional | [D] keep | not started (set by hand) | set by hand | no code; whether it counts as touting is a question for the lawyer (read against its entry 31 Dec 2026) |
| /directory | Free services directory | [B] changed | partly works | set by hand | /directory — tests/e2e/directory.spec.ts (read against its entry 31 Dec 2026) — missing: numbers nobody has dialled are hidden here, the list shows them marked "not yet checked"; no drinking and drugs services |
| HP-32 | Directory entry detail | [P] NEW | partly works | set by hand | /directory/[id] (read against its entry 31 Dec 2026) — missing: what happens when he walks in, what to bring, directions, reporting a wrong entry, a test of its own |
| N121 | Community partners directory | [D] moved | demo only | set by hand | /partners — tests/unit/batch-02-part3.test.ts (read against its entry 31 Dec 2026) — sample partners only |
| N122 | Partner profile | [D] moved | demo only | set by hand | /partners/[id] — tests/unit/batch-02-part3.test.ts (read against its entry 31 Dec 2026) — sample partners only; Report is not connected; no talks or lessons |

## §5 Messages and safety tools

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A19 | Inbox | [B] changed | works (checked) | mock-up inventory, set by hand | /messages — tests/e2e/dm.spec.ts, tests/tier1/dm.test.ts (22 Dec 2026) — F17, F18, F20: with no signal, his last inbox from this phone (sealed, gone at log-out). "Can we talk?" requests are not kept for that |
| A21 | Inbox locked | [B] changed | works (checked) | set by hand | /messages — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F17: the server's own unlock; Find a Fireside |
| MS-01 | "Can we talk?" request: send | [D] changed | works (checked) | set by hand | /messages/ask — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F17: only after a reply or reaction between the two; daily limit and waiting time are stand-ins. With no signal it says so and keeps his line; it does not queue. Not yet reached from GM-17 |
| MS-02 | Request sent | [D] keep | works (checked) | set by hand | /messages/requests/[id] — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F17: waiting, and Withdraw |
| MS-03 | "Can we talk?" received | [D] changed | works (checked) | set by hand | /messages/requests/[id] — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F17: Yes, Not now, Block or report; no Fireside named |
| MS-04 | Request outcome (sender's view) [D accepted; P otherwise] | [-] keep | works (checked) | set by hand | /messages/requests/[id] — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F17: yes opens the conversation; every other end reads closed, with no reason |
| A20 | DM thread (conversation) | [B] changed | partly works | mock-up inventory, set by hand | /messages/[id] — tests/e2e/dm.spec.ts, tests/tier1/dm.test.ts (22 Dec 2026) — F17, F18, F20: real thread, sent once, edit, delete, read marks; with no signal what he writes waits on the phone and goes once, in order. Left: stickers, voice, and opening a conversation page fresh with no signal at all. The heavy-words offer is CLINICIAN-UNSIGNED |
| MS-05 | Conversation info | [P] changed | partly works | set by hand | /messages/[id]/info — tests/e2e/dm.spec.ts, tests/e2e/mutes.spec.ts (22 Dec 2026) — Block, mute, report, read receipts, remove and the link to his profile are real; block, mute and report also with no signal (F17 to F20, F29, F30). Left: the worried page it links to is a demo |
| MS-06 | Message actions sheet | [D] keep | works (checked) | set by hand | /messages/[id] — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F18: a button on each message, not a long press only; Edit goes when the time is up. No sticker or voice actions |
| MS-07 | Edit a message | [D] keep | works (checked) | set by hand | /messages/[id] — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F18: 15 minutes (stand-in); when the time runs out his words go to the box to send as new. With no signal it says so and keeps his words. No staff page shows the words before an edit |
| MS-08 | Delete a message | [D] keep | works (checked) | set by hand | /messages/[id] — tests/e2e/dm.spec.ts, tests/tier1/dm.test.ts (22 Dec 2026) — F18, F20: gone for both men; with no signal it waits, and he can still keep the message |
| MS-09 | Read receipts switch | [D] keep | works (checked) | set by hand | /messages/receipts — tests/e2e/dm.spec.ts, tests/tier1/dm.test.ts (22 Dec 2026) — F18, F20: works both ways; with no signal the choice waits, and no conversation opens before "off" is saved |
| A6 | Sticker picker in a DM [B picker; D in DMs] | [-] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-10 | Voice input: first-use notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| MS-11 | Heavy-words nudge (writer's side) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | src/routes/messages/[id]/+page.svelte |
| MS-12 | Mute | [D] keep | works (checked) | set by hand | /safety/mute — tests/tier1/mutes.test.ts, tests/e2e/mutes.spec.ts, tests/e2e/protect-offline.spec.ts (22 Dec 2026) — F19: no notices from him, his posts out of the lists, nobody told. What it covers is a stand-in reading; Net invites are not built, so not covered |
| N10 | Block confirm [B in A15] | [-] changed | works (checked) | set by hand | /safety/block — tests/e2e/protect-offline.spec.ts, tests/e2e/messages-batch-08-part2.spec.ts (22 Dec 2026) — F30: with no signal it is kept, his phone hides the man at once, and no waiting message to him ever goes |
| MS-13 | Blocked a crew mate | [D] keep | works (checked) | set by hand | /safety/block — tests/tier1/mutes.test.ts, tests/e2e/crews.spec.ts (22 Dec 2026) — F19: after a block, each crew the two share, with Stay or Leave or move. Says nothing where that would show he was blocked himself |
| N37 | Blocked list | [B] changed | works (checked) | set by hand | /settings/blocked — tests/e2e/protect-offline.spec.ts, tests/e2e/recovered-batch-1.spec.ts (22 Dec 2026) — F30: his real list; with no signal the last one this phone saw, with what still waits |
| MS-14 | Unblock confirm | [P] changed | works (checked) | set by hand | /settings/blocked/unblock?handle= — tests/e2e/protect-offline.spec.ts, tests/e2e/recovered-batch-1.spec.ts (22 Dec 2026) — real unblock, kept when there is no signal (F30); the old conversation comes back for both men (operator, 22 Dec 2026; replaces the list's 'don't reopen') |
| N9 | Report sheet [B text; flow P] | [-] keep | works (checked) | set by hand | /posts/report and the sheet on Home, a Fireside, a profile and a conversation — tests/e2e/protect-offline.spec.ts, tests/tier1/reports.test.ts, tests/e2e/firesides.spec.ts (22 Dec 2026) — F30: the report is in the database once; with no signal it is kept on the phone and goes by itself |
| MS-15 | Report sent | [D] keep | works (checked) | set by hand | the report sheet and /posts/report — tests/e2e/own-post.spec.ts, tests/e2e/protect-offline.spec.ts (chromium, 22 Dec 2026) — sent, or kept with no signal; Also block |
| MS-16 | "I'm worried about him" | [D] keep | partly works | set by hand | /worried?from=message — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — with no signal he reads that it was not sent; it is not kept on the phone to send later |
| MS-17 | Worried: sent | [D] keep | partly works | set by hand | /worried, once sent — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — with no signal he reads that it was not sent; it is not kept on the phone to send later |
| MS-18 | Staff notices | [D] keep | works (checked) | set by hand | /messages/notices — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) |
| MS-19 | Decision notice (removal or timeout) | [D] keep | works (checked) | set by hand | /messages/notices/decision — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) |
| MS-20 | "Ask for a second look" | [D] keep | works (checked) | set by hand | /appeals/new — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) — once per decision |
| MS-21 | Appeal outcome | [D] keep | works (checked) | set by hand | /appeals/outcome — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) — no time is promised |
| MS-22 | Ask-an-expert thread | [-] MERGED into HP-22 | removed or merged | list disposition | MERGED into HP-22 |
| MS-23 | Booking thread (member side) | [P] keep | named in a test only | text search | tests/e2e/messages-batch-08-part3.spec.ts |
| MS-24 | "Why am I seeing this?" | [P] changed | works (checked) | set by hand | /messages/why — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) — a line from before 22 Dec says it cannot show where it came from |
| MS-25 | Delete a conversation | [P] keep | works (checked) | set by hand | /messages/[id]/info — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F18: out of his own inbox; the other man keeps his copy |
| A26 | Notification centre | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-26 | Notification permission ask | [P] keep | not found in code | text search |  |
| MS-27 | Neutral lock-screen preview | [D] changed | partly works | set by hand | /messages/lock-preview — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — shows the server's one lock-screen line; no push or SMS sender exists |

## §6 Profile and Settings

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A14 | My profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N27 | Days you showed up (history) | [D] NEW | works (checked) | set by hand | /profile/days — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3: real; what counts as showing up is for the operator to confirm |
| PF-01 | How others see me | [P] keep | works (checked) | set by hand | /profile/preview — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026), tests/e2e/profile-details.spec.ts — F3, F23: his real profile as any man or a crew mate sees it, with where to change each part. Not kept for no signal |
| A15 | Member profile | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N14 | Edit profile | [P] keep | partly works | set by hand | /profile/edit — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — F23: avatar, rooms, province and languages are real. No bio (the data rules allow fixed choices only: operator to decide), no striving picks, and no saving without signal |
| PF-02 | My avatar | [D] keep | partly works | set by hand | /profile/avatar — tests/e2e/progress.spec.ts, tests/e2e/profile-scene.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3, F26: his real picture and scene. Do-over votes and a generated picture are not built |
| PF-03 | My Man Power | [D] changed | works (checked) | set by hand | /profile/man-power — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) |
| PF-04 | Use my Man Power | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PF-05 | How Man Power works | [D] changed | works (checked) | set by hand | /profile/man-power/how — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — confirmed real-life actions earn nothing until they can be confirmed (M12) |
| PF-06 | My milestones | [D] changed | works (checked) | set by hand | /profile/milestones — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3: real; first crew and finished challenge join with those features |
| N103 | Shoutouts received | [D] keep | works (checked) | set by hand | /shoutouts — tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026) — F2: real; private until he shows one |
| PF-07 | My pros and bookings | [D] keep | partly works | set by hand | /profile/pros — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — F21: bookings and How was it? are real; Ask an expert is demo; sponsor code and refer are not built |
| A17 | Saved | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A25 | My grootman | [B] NEW (in the mock-up; no Inventory v2 entry) | demo only | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| S1 | Settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N113 | Phone mode | [D] changed | works (checked) | set by hand | /settings/phone-mode and Settings — tests/e2e/phone-mode.spec.ts, tests/e2e/post-offline.spec.ts (chromium, 22 Dec 2026) — F44: Offline-ready saves every calm tool; Battery saver lets posts wait for the next open |
| ST-01 | Switch mode: what changes | [D] keep | works (checked) | set by hand | the sheet before every switch — tests/e2e/phone-mode.spec.ts (chromium, 22 Dec 2026) — F44 |
| ST-02 | Fine-tune my mode | [P] keep | partly works | set by hand | /settings/phone-mode/mix — tests/e2e/phone-mode.spec.ts (chromium, 22 Dec 2026) — F44: five parts, Reset, and "Your mix"; no switch for celebrations, because there are none |
| ST-03 | Low battery: switch to saver? | [P] keep | works (checked) | set by hand | /settings/low-battery and the offer over any page but help — tests/e2e/phone-mode.spec.ts, tests/e2e/recovered-batch-3.spec.ts (chromium, 22 Dec 2026) — F44: once a visit; only where the browser shares the battery level, which iPhones and Firefox do not |
| ST-04 | Language | [D] changed | partly works | set by hand | /settings/language — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — translations unreviewed; Setswana/Afrikaans show English |
| ST-25 | Pick your area ("Near you") | [D] NEW | partly works | set by hand | /settings/area — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — province only, kept on the phone; only /events reads it |
| N31 | Accessibility and read-aloud | [D] changed | partly works | set by hand | /access — tests/e2e/access-settings.spec.ts (chromium, 22 Dec 2026) — size, contrast, calm screen and read-aloud work; focus mode, captions, SASL and voice input are not there |
| ST-05 | Voice input: first-time notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| ST-06 | Messages and privacy | [D] changed | works (checked) | set by hand | /settings/messages — tests/tier1/mutes.test.ts, tests/e2e/mutes.spec.ts (22 Dec 2026) — F19: counts on new posts, read receipts, who can ask to talk, men he muted and blocked. The mood ring (ST-08) is not built |
| ST-07 | Turn off read receipts? | [D] keep | works (checked) | set by hand | /messages/receipts — tests/tier1/dm.test.ts, tests/e2e/dm.spec.ts (22 Dec 2026) — F18: asked on the read receipts page; the privacy page ST-06 is F19 |
| ST-08 | Who sees my mood ring | [D] changed | named in code, no test (unchecked) | text search | src/routes/settings/messages/+page.svelte |
| N32 | Notifications and quiet hours | [D] changed | partly works | set by hand | /settings/notifications — tests/e2e/recovered-batch-2.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — per-room switches are real (the same Notify me as Room settings); quiet hours, push, supportive messages and SMS are named on the page as not built |
| ST-09 | SMS reminders | [D] keep | not found in code | text search |  |
| S2 | Privacy centre | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ST-10 | Research: your say | [D] changed | not found in code | text search |  |
| ST-11 | Join a study (Tier B) | [R] changed | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): men; research rules: no Man Power for taking part until ethics decides |
| ST-12 | Interview or group consent (Tier C) | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): men; research rules: no Man Power for taking part until ethics decides |
| ST-13 | Leave a study | [D] changed | not found in code | text search |  |
| ST-26 | Research prompt (micro-survey) | [D] NEW | not found in code | text search |  |
| ST-14 | Your data helped | [P] keep | not found in code | text search |  |
| ST-15 | Today's mood on the map | [D] changed | not found in code | text search |  |
| ST-16 | Back up my journal and goals | [D] keep | partly works | set by hand | /settings/backup — tests/e2e/recovered-batch-2.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — says there is no backup and points to the journal export; no backup service exists and goals cannot be exported |
| ST-17 | Dead-zone forecast | [D] keep | not found in code | text search |  |
| ST-18 | Who can see my details | [P] keep | not found in code | text search |  |
| N33 | Access log | [P] changed | works (checked) | set by hand | /privacy/access — tests/e2e/access-log.spec.ts, tests/tier1/access-log.test.ts, tests/e2e/receipts.spec.ts, tests/tier1/receipts.test.ts (22 Dec 2026) — F35: reached from the privacy centre, in the current look, and in his data file. Never kept on the phone, so it needs signal. The words are not reviewed |
| N34 | Consent receipts | [P] keep | works (checked) | set by hand | /privacy/receipts — tests/e2e/receipts.spec.ts, tests/tier1/receipts.test.ts (22 Dec 2026) — F35: every yes and no, with the date we got it. The date of a change made with no signal, and locking the records, are in docs/plan/needs-crisis.md |
| ST-19 | Receipt detail | [P] keep | works (checked) | set by hand | /privacy/receipts/[n] — tests/e2e/receipts.spec.ts, tests/tier1/receipts.test.ts (22 Dec 2026) — F35: the answer, whether it still counts, the words kept with it, and a file to keep |
| N37 | Blocked list | [B] changed | works (checked) | set by hand | /settings/blocked — tests/e2e/protect-offline.spec.ts, tests/e2e/recovered-batch-1.spec.ts (22 Dec 2026) — F30: his real list; with no signal the last one this phone saw, with what still waits |
| N35 | Download my data | [B] changed | partly works | set by hand | /settings/download-data — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — real /api/me/export; no re-confirm step |
| ST-20 | Sponsor code | [D] changed | not found in code | text search |  |
| ST-21 | PIN and quick exit | [D] changed | not found in code | text search |  |
| ST-22 | Shared phone check-up | [P] changed | partly works | set by hand | /settings/shared-phone — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — real state per row; the PIN is not asked for, and quick exit, neutral icon and leave-no-trace are not built, so no 'all done' line |
| ST-24 | Choose an app icon | [D] NEW | not found in code | text search |  |
| N39 | Devices and sessions | [P] keep | partly works | set by hand | Settings, Where you are signed in — tests/e2e/devices.spec.ts, tests/tier1/my-sessions.test.ts (22 Dec 2026) — F41: signing out everywhere else works. The kind of phone and when it was last used need a change to sessions (docs/plan/needs-crisis.md) |
| N40 | Change passphrase / new recovery codes | [P] changed | not found in code | text search |  |
| N41 | About and legal | [B] keep | partly works | set by hand | /settings/about — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — company and IO details NEEDS-SOURCE |
| ST-27 | Contact us | [P] NEW | works (checked) | set by hand | /settings/contact, /admin/contact — tests/e2e/contact.spec.ts, tests/tier1/contact.test.ts (22 Dec 2026) — F38: he writes, an admin answers in the app, he reads it and can delete it; with no signal it waits encrypted. The promise "within two working days" is left out until a staff owner is named |
| N38 | Log out | [B] keep | works (checked) | set by hand | the Log out panel — tests/e2e/log-out.spec.ts (chromium, 22 Dec 2026) — F42: says what goes and what has not been sent; a log-out the server did not answer is finished later |
| N36 | Delete my account | [B] changed | partly works | set by hand | Privacy centre and /settings/keep-account — tests/e2e/leaving.spec.ts, tests/tier1/goodbye.test.ts, tests/e2e/privacy-checkin.spec.ts (22 Dec 2026) — F34: he can come back within the 30 days and keep his account, with the date shown. Left: asking for his passphrase before he deletes (docs/plan/needs-crisis.md); the lawyer sets the length |
| ST-23 | Deletion pending | [D] changed | works (checked) | set by hand | Privacy centre, after Delete — tests/e2e/delete-reply-lost.spec.ts, tests/tier1/goodbye.test.ts (22 Dec 2026) — F36: when the reply is lost the app finds out and tells him; the phone is cleared only when the server confirms. The end date is on the page he sees when he signs in again |
| N104 | Goodbye | [D] changed | works (checked) | set by hand | /goodbye — tests/e2e/leaving.spec.ts, tests/tier1/goodbye.test.ts (22 Dec 2026) — F34: his own counts only if he asks, one question answered without his name and read by an admin, and how to come back. The words are not reviewed |
| BM-26 | Awards (in Profile) | [D] moved from §3; renamed | works (checked) | set by hand | /profile/awards — tests/tier1/crew-huddles.test.ts, tests/e2e/crew-huddles.spec.ts (chromium, 23 Dec 2026) — F47: his crews' awards, for him alone. Course awards are not built |
| BM-27 | Cast a vote | [P] moved from §3 | named in code, no test (unchecked) | text search | src/lib/settings-account.js |
| BM-28 | Vote saved and results | [P] moved from §3 | not found in code | text search |  |

## §7 Grootman (mentor) journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| GM-01 | Become a grootman | [P] changed | not found in code | text search |  |
| GM-49 | Become a grootman later (pay-it-forward card) | [D] NEW | not found in code | text search |  |
| GM-02 | Grootman application | [P] changed | not found in code | text search |  |
| GM-03 | Invitation from the coordinator | [P] keep | not found in code | text search |  |
| GM-04 | Application status | [P] changed | not found in code | text search |  |
| GM-05 | Vetting steps | [P] keep | not found in code | text search |  |
| GM-06 | Grootman notice and agreement (role consents) | [P] changed | not found in code | text search |  |
| N54 | Grootman onboarding and training | [P] changed | not found in code | text search |  |
| GM-07 | Training module | [P] keep | not found in code | text search |  |
| GM-08 | Training check | [P] keep | not found in code | text search |  |
| GM-09 | You're a grootman | [P] keep | not found in code | text search |  |
| N52 | Grootman home | [P] changed | not found in code | text search |  |
| GM-10 | Match suggestion | [D] changed | not found in code | text search |  |
| GM-11 | My men | [P] changed | not found in code | text search |  |
| N53 | Mentee view (limited) | [P] changed | not found in code | text search |  |
| GM-12 | Mentee conversation | [D] changed | not found in code | text search |  |
| GM-13 | Plan a check-in | [P] keep | not found in code | text search |  |
| GM-47 | Set a task (grootman) | [D] NEW | not found in code | text search |  |
| GM-14 | Voice call | [R] keep | roadmap, not in scope now | list tag [R] |  |
| GM-15 | Crews I guide | [D] keep | not found in code | text search |  |
| GM-16 | Crew huddle: guide view | [D] changed | not found in code | text search |  |
| GM-17 | Crew reports (guide view) | [P] changed | not found in code | text search |  |
| GM-18 | Rally words waiting (grootman on duty) | [D] keep | not found in code | text search |  |
| GM-19 | Co-sign requests | [P] keep | not found in code | text search |  |
| N117 | Co-sign request (co-signer's view) | [D] changed | partly works | set by hand | /cosign, /cosign/[id] — tests/e2e/cosign-brother.spec.ts (ask, seen, a line, co-signed, passed, changed), tests/tier1/cosign.test.ts, tests/unit/plans.test.ts — F12: a brother's view works. The grootman's own view has no "not me this time" (grootman design) |
| GM-20 | Suggest a tweak | [D] keep | not found in code | text search |  |
| GM-21 | I can't co-sign this one | [P] keep | not found in code | text search |  |
| GM-22 | Co-signed goal progress | [P] keep | not found in code | text search |  |
| GM-23 | "I'm worried about him" (grootman) | [D] keep | partly works | set by hand | /worried?from=grootman — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — with no signal he reads that it was not sent; it is not kept on the phone to send later; the hand-off card (GM-25) is not built, so danger leads to /help/someone-else |
| GM-24 | Worried flag sent | [D] keep | partly works | set by hand | /worried?from=grootman, once sent — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — with no signal he reads that it was not sent; it is not kept on the phone to send later; GM-26 and GM-30 are not built |
| GM-25 | If he's in danger: hand-off card | [P] changed | partly works | set by hand | tests/tier1/grootman-handoff.test.ts, tests/e2e/grootman-handoff.spec.ts — /grootman/handoff: numbers, the ready-made message (off until a clinician signs it), then the worry page; not kept offline |
| GM-26 | After a hand-off: support offer | [P] changed | partly works | set by hand | tests/tier1/grootman-handoff.test.ts, tests/e2e/grootman-handoff.spec.ts — /grootman/handoff/after: a note to the team, the coordinator for now, and every support line on the help card (operator, 25 Dec) |
| GM-27 | Grootman rules | [P] changed | not found in code | text search |  |
| GM-28 | Grootman awards ("most likely to") | [P] changed | named in code, no test (unchecked) | text search | src/routes/crews/[id]/awards/suggest/+page.svelte |
| GM-29 | My pay | [P] keep | not found in code | text search |  |
| GM-30 | My support | [P] changed | not found in code | text search |  |
| GM-48 | Grootman huddle | [D] NEW | not found in code | text search |  |
| GM-31 | What's recorded about me | [P] changed | not found in code | text search |  |
| GM-32 | Pairing ended or he asked for another | [P] changed | not found in code | text search |  |
| GM-33 | Paused while a report is reviewed | [P] changed | not found in code | text search |  |
| GM-34 | Take a break | [P] keep | not found in code | text search |  |
| GM-35 | Step back | [P] changed | not found in code | text search |  |
| N106 | Goodbye (grootman) | [P] changed | not found in code | text search |  |
| GM-36 | Coordinator home | [P] changed | not found in code | text search |  |
| GM-37 | Applications queue | [P] keep | not found in code | text search |  |
| GM-38 | Applicant review and decision | [P] keep | not found in code | text search |  |
| GM-39 | Training progress | [P] keep | not found in code | text search |  |
| GM-40 | Match a man with a grootman | [D] changed | not found in code | text search |  |
| GM-41 | Caseloads and waitlist | [D] changed | not found in code | text search |  |
| GM-42 | "Ask for another" requests | [D] keep | not found in code | text search |  |
| GM-43 | Grootman support log | [P] keep | not found in code | text search |  |
| GM-44 | Reports about grootmen | [P] changed | not found in code | text search |  |
| GM-45 | Breaks and step-back handovers | [P] keep | not found in code | text search |  |
| GM-46 | Grootman settings (open values) | [P] changed | not found in code | text search |  |

## §8 Professional (pro) journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| PR-01 | Professional notice | [P] changed | not found in code | text search |  |
| N42 | Professional agreement and ethics | [P] changed | not found in code | text search |  |
| E1 | Professional onboarding (your practice) | [B] keep | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| E2 | Verify credentials | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-02 | Prove it's you: ID, live selfie, reference | [D] keep | not found in code | text search |  |
| /mfa/enrol | Set up your second factor | [B] keep | named in code, no test (unchecked) | route exists | src/routes/mfa/enrol/+page.svelte |
| /mfa | Second-factor sign-in | [B] changed | named in code, no test (unchecked) | route exists | src/routes/mfa/+page.svelte |
| E3 | Verification status | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-03 | More information needed | [P] keep | not found in code | text search |  |
| PR-04 | Not verified, and appeal | [P] keep | not found in code | text search |  |
| N107 | Professional walk-out (verified welcome) | [P] changed | not found in code | text search |  |
| N49 | Professional profile editor | [P] changed | not found in code | text search |  |
| N45 | Availability and on-call rota | [P] changed | not found in code | text search |  |
| N44 | Alert settings | [D] changed | not found in code | text search |  |
| N51 | My pay | [D] changed | not found in code | text search |  |
| E4 | Today (expert dashboard) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-05 | Registration re-check | [D] keep | not found in code | text search |  |
| PR-06 | Status strip and status page | [D] keep | not found in code | text search |  |
| PR-07 | Incoming on-call alert | [D] changed | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/crisis-desk.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — /expert/alert, opened by a tap on an on-call alert: tier, time since the tap, "Another professional has him". SMS is off (needs a provider), no clinical lead is named; never tried on a real phone |
| /expert | On-call queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/expert/+page.svelte |
| PR-08 | Why are you opening this? | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N43 | Ticket detail | [D] keep | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/crisis-desk.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — /expert/ticket/[id]: tier, time, how to reach him, renew, first contact, messages, hand over; closing is off |
| PR-09 | Lease reminder and "returned to the queue" | [D] changed | works (checked) | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/crisis-desk.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — on /expert/ticket/[id]: renew by, a countdown, "Still with him", and the returned line. Lease length CLINICIAN-UNSIGNED |
| /review | Distress queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/review/+page.svelte |
| PR-10 | Distress item outcome | [D] changed | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/crisis-desk.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — /review: a professional, waiting, and no action work, for a staff moderator too (operator, 25 Dec; "no action" by a moderator is clinician-unsigned); inviting is off (askOn), and referring waits for a first listed service |
| PR-11 | Worried flag check-in | [D] changed | partly works | set by hand | /expert/worries — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — the question ships switched off (askOn) until a clinician and a lawyer sign it; no page sends one from a crew yet |
| PR-12 | Ask-first notice status | [D] changed | partly works | set by hand | /expert/worries/[id] — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — the question ships switched off (askOn) until a clinician and a lawyer sign it; what he does when there is no answer waits for the clinician |
| PR-13 | Care thread (professional side) | [D] changed | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/crisis-desk.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — his handle after a logged reason, how it opened, numbers, hand over; no location, call-back, tasks or journal request |
| PR-14 | Ask him to share his location | [D] keep | blocked on a decision | set by hand | not built: shares a man's location, so the operator decides first |
| PR-15 | Location received | [D] changed | blocked on a decision | set by hand | not built: shares a man's location, so the operator decides first |
| PR-16 | Quiet after a reply | [D] keep | partly works | set by hand | tests/tier1/follow-up.test.ts, tests/e2e/follow-up.spec.ts — on /expert/care/[id]: how long it has been quiet; the one gentle message is off until the clinical lead sets the time; no call-back |
| PR-17 | Next-morning follow-ups | [D] keep | partly works | set by hand | tests/tier1/follow-up.test.ts, tests/e2e/follow-up.spec.ts — /expert/follow-ups: requests from before 07:00 nobody took; follow up is a claim; the first line is a suggestion he sends himself |
| PR-18 | Close or hand over | [D] changed | partly works | set by hand | tests/tier1/crisis-desk.test.ts, tests/e2e/crisis-desk.spec.ts (all 5 browser projects, 25 Dec 2026, production build) — handing over works; closing is built and switched off (closeOn) until a clinician signs; no end-of-shift step yet |
| PR-51 | Shift summary | [D] NEW | not found in code | text search |  |
| PR-19 | Practice shift | [D] keep | partly works | set by hand | tests/unit/practice-shift.test.ts, tests/tier1/practice-log.test.ts, tests/e2e/number-checks.spec.ts — /expert/practice: seven made-up steps; kept: when and how far he got, never what he typed; he and the admins see it |
| PR-20 | Ask an expert inbox | [D] changed | named in code, no test (unchecked) | text search | src/lib/server/ask-expert.ts |
| PR-21 | Answer a question | [D] keep | named in code, no test (unchecked) | text search | src/lib/server/ask-expert.ts |
| N46 | Bookings list | [P] changed | not found in code | text search |  |
| PR-22 | Booking request detail | [P] keep | not found in code | text search |  |
| PR-23 | Reschedule, cancel or no-show | [P] keep | not found in code | text search |  |
| PR-24 | Details he shared with you | [D] changed | not found in code | text search |  |
| PR-48 | Request journal entries | [D] NEW | not found in code | text search |  |
| PR-49 | Shared journal entries | [D] NEW | not found in code | text search |  |
| PR-50 | Set a task (pro) | [D] NEW | not found in code | text search |  |
| PR-52 | His tool use and trends (with consent) | [D] NEW | not found in code | text search |  |
| PR-25 | Before the session | [P] changed | not found in code | text search |  |
| E5 | Session thread | [B] keep | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N47 | Session room | [R] keep | roadmap, not in scope now | list tag [R] |  |
| PR-26 | Session notes | [D] keep | not found in code | text search |  |
| PR-27 | AI transcript and summary sign-off | [R] changed | roadmap, not in scope now | list tag [R] |  |
| PR-28 | Export notes to my practice system | [D] keep | not found in code | text search |  |
| PR-29 | His request for his notes | [D] keep | not found in code | text search |  |
| PR-30 | Correction request from him | [P] keep | not found in code | text search |  |
| PR-31 | Ask for edit history | [D] keep | not found in code | text search |  |
| PR-32 | Edit history received | [D] keep | not found in code | text search |  |
| PR-33 | Refer out | [D] keep | not found in code | text search |  |
| PR-34 | My referrals | [D] keep | not found in code | text search |  |
| PR-35 | Sponsor-funded sessions | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PR-36 | My lessons | [P] keep | not found in code | text search |  |
| N120 | Lesson authoring: SMART templates | [D] changed | not found in code | text search |  |
| PR-37 | Second-expert review | [P] keep | not found in code | text search |  |
| PR-38 | Course outline drafting help | [P] changed | not found in code | text search |  |
| PR-39 | Host a live talk (Indaba) | [P] keep | not found in code | text search |  |
| PR-40 | Rally moments and pinned resources | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N48 | Supervision | [P] keep | not found in code | text search |  |
| PR-53 | Pro huddle | [D] NEW | not found in code | text search |  |
| PR-41 | What the system watches | [-] MERGED into MD-21 | removed or merged | list disposition | MERGED into MD-21 |
| PR-42 | My record | [D] changed | not found in code | text search |  |
| PR-43 | Exposure and breaks | [D] keep | not found in code | text search |  |
| PR-44 | Awards and ratings (professional view) | [P] changed | not found in code | text search |  |
| N50 | CPD course | [D] changed | not found in code | text search |  |
| PR-45 | Pause or step back | [P] changed | not found in code | text search |  |
| PR-46 | Hand over open work | [P] keep | not found in code | text search |  |
| N105 | Goodbye (professional) | [P] changed | not found in code | text search |  |
| PR-47 | Suspended, lapsed or removed | [P] keep | not found in code | text search |  |
| PR-54 | A report about you | [P] NEW | not found in code | text search |  |

## §9 Moderators

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N61 | Moderator onboarding and training [D/P] | [-] changed | not found in code | text search |  |
| MD-26 | Join by invite link | [D] NEW | not found in code | text search |  |
| MD-01 | Staff notice (read and acknowledge) | [P] changed | not found in code | text search |  |
| MD-02 | Optional staff consents | [P] changed | not found in code | text search |  |
| MD-03 | Shift hub (Today) | [P] changed | not found in code | text search |  |
| D1 | Room health | [B] keep | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MD-04 | Room rules, pins and auto-rules | [D] changed | not found in code | text search |  |
| MD-05 | Pinned posts manager | [-] MERGED into MD-04 | removed or merged | list disposition | MERGED into MD-04 |
| MD-06 | Room auto-rules | [-] MERGED into MD-04 | removed or merged | list disposition | MERGED into MD-04 |
| MD-07 | Held posts (approve or remove) | [D] changed | not found in code | text search |  |
| MD-27 | Spam burst: hold all | [D] NEW | not found in code | text search |  |
| N60 | Room requests approval | [P] changed | not found in code | text search |  |
| D2 | Moderator queue (mock-up) | [-] MERGED into /moderate | removed or merged | list disposition | MERGED into /moderate |
| /moderate | Reports queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/moderate/+page.svelte |
| MD-08 | Report detail | [D] changed | not found in code | text search |  |
| MD-09 | Decision sheet (keep or remove, with reason) | [D] changed | not found in code | text search |  |
| MD-10 | Member actions panel [D/P] | [-] keep | not found in code | text search |  |
| MD-11 | Timeout sheet | [D] changed | not found in code | text search |  |
| MD-12 | Rally requests | [D] changed | not found in code | text search |  |
| MD-28 | Live talk moderation | [P] NEW | not found in code | text search |  |
| MD-13 | Next-shift review of auto-opened words | [D] keep | not found in code | text search |  |
| MD-14 | Worried-flag marker (staff view) | [D] keep | works (checked) | set by hand | /moderate/worried/[report] — tests/tier1/worried-pages.test.ts, tests/e2e/worried.spec.ts (all 5 browser projects, 25 Dec 2026, production build) |
| MD-15 | Edit history (staff only) | [D] keep | not found in code | text search |  |
| MD-16 | Send edit history to a professional | [D] changed | not found in code | text search |  |
| N56 | Appeals queue ("Ask for a second look") | [D] changed | works (checked) | set by hand | /moderate (Second looks) — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) — never the moderator who decided; support line for a changed call waits for MD-03 |
| N57 | QA second review | [D] changed | not found in code | text search |  |
| D3 | Escalation | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N55 | Statutory report | [D] changed | not found in code | text search |  |
| MD-17 | Request-abuse queue ("Something feels off") | [P] keep | not found in code | text search |  |
| N58 | Shift wellbeing: exposure counter, break prompt, end-of-shift check-in | [D] changed | not found in code | text search |  |
| MD-18 | Shift handover | [P] changed | not found in code | text search |  |
| N59 | Moderators' room (private peer space) | [D] changed | not found in code | text search |  |
| MD-19 | Policy library and runbook | [P] keep | not found in code | text search |  |
| MD-20 | Practice shift | [P] keep | not found in code | text search |  |
| MD-21 | What the system watches you for | [P] changed | not found in code | text search |  |
| MD-22 | My record | [P] changed | not found in code | text search |  |
| MD-23 | Moderation log (audit trail view) | [P] keep | not found in code | text search |  |
| MD-24 | Moderator alert settings | [P] changed | not found in code | text search |  |
| MD-25 | Access paused or removed | [P] keep | not found in code | text search |  |
| N106 | Goodbye (moderator) | [P] changed | not found in code | text search |  |

## §10 Admin, partners, sponsors and research

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N62 | Admin cockpit | [D] changed | not found in code | text search |  |
| N72 | Staff and roles | [P] keep | not found in code | text search |  |
| AD-01 | Role permissions matrix | [P] changed | not found in code | text search |  |
| AD-02 | Two-person approvals | [P] keep | not found in code | text search |  |
| AD-03 | Access review (join, move, leave) | [P] keep | not found in code | text search |  |
| AD-04 | Break-glass record | [P] changed | not found in code | text search |  |
| /verify | Verify professionals | [B] changed | named in code, no test (unchecked) | route exists | src/routes/verify/+page.svelte |
| AD-05 | Credential re-check queue | [P] keep | not found in code | text search |  |
| N112 | Professional ratings oversight | [D] changed | not found in code | text search |  |
| AD-06 | Grootman coordination | [-] MERGED into GM-36 | removed or merged | list disposition | MERGED into GM-36 |
| AD-07 | Audit log viewer | [P] keep | named in a test only | text search | tests/unit/prelaunch-gates-audit.test.ts |
| N73 | Audit chain verify [B tool; P screen] | [-] keep | not found in code | text search |  |
| AD-18 | Decryption monitor | [P] NEW | named in code and tests (unchecked) | text search | src/lib/server/decrypt-guard.ts, src/routes/admin/decrypt/+page.server.ts, tests/e2e/admin-decrypt.spec.ts |
| N63 | Incident doc | [D] keep | not found in code | text search |  |
| N64 | Breach flow | [D] keep | not found in code | text search |  |
| N65 | Rights requests | [D] changed | not found in code | text search |  |
| N69 | Transparency report builder | [D] changed | not found in code | text search |  |
| AD-08 | Verified numbers list [P screen; D rule] | [-] changed | partly works | set by hand | tests/tier1/number-checks.test.ts, tests/e2e/number-checks.spec.ts — /admin/numbers: every line, how and when it was checked, by whom, and the log as CSV; no Publish: the card changes only in the build |
| AD-09 | Record a dial check | [P] changed | partly works | set by hand | tests/tier1/number-checks.test.ts, tests/e2e/number-checks.spec.ts — /admin/numbers/check: admins record a check, logged with who and when (operator, 25 Dec); not kept offline |
| AD-19 | Dial-check audit sample | [P] NEW | not found in code | text search |  |
| N71 | Clinical rules status [B banner; P screen] | [-] keep | not found in code | text search |  |
| N70 | Content management | [P] changed | not found in code | text search |  |
| AD-10 | Content and course sign-off [D rule; P screen] | [-] changed | not found in code | text search |  |
| AD-11 | Man Power catalogue | [-] REMOVED | removed or merged | list disposition | REMOVED |
| AD-12 | Man Power code issuance | [-] REMOVED | removed or merged | list disposition | REMOVED |
| AD-13 | Man Power earn rules [D rules] | [-] changed | not found in code | text search |  |
| AD-14 | Config | [P] changed | not found in code | text search |  |
| N67 | System health [B monitors; D views] | [-] keep | not found in code | text search |  |
| N66 | Roster and staffing | [D] changed | not found in code | text search |  |
| AD-15 | Load-shedding plan [D design; R build] | [-] keep | not found in code | text search |  |
| AD-16 | Demo and hallway-test controls | [D] changed | not found in code | text search |  |
| CP-01 | Partner verification review [D role; R screen] | [-] keep | not found in code | text search |  |
| CP-02 | Partner listing editor | [P] changed | not found in code | text search |  |
| N123 | Partner onboarding and verification | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research |
| CP-03 | Partner agreement | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research |
| CP-04 | Partner webinar submission | [D] keep | not found in code | text search |  |
| CP-05 | Partner dashboard | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research |
| SP-01 | Sponsor sign-in | [P] keep | not found in code | text search |  |
| SP-02 | Sponsor contract and pool setup | [P] keep | not found in code | text search |  |
| N75 | Sponsor dashboard (Tier 1) | [D] changed | not found in code | text search |  |
| SP-03 | Sponsor codes [D codes; P screen] | [-] keep | not found in code | text search |  |
| SP-04 | Session pool counts | [D] changed | not found in code | text search |  |
| SP-05 | Group-total report download | [P] changed | not found in code | text search |  |
| SP-06 | General pool (CSR and grants) [D pool; P screen] | [-] keep | not found in code | text search |  |
| AD-17 | Brother's fund requests | [D] NEW | works (checked) | set by hand | /admin/fund — tests/e2e/brothers-fund.spec.ts, tests/tier1/brothers-fund.test.ts (22 Dec 2026) — F15: balance typed in by staff, one answer per request. Criteria for choosing are an open operator decision |
| RS-01 | Research console home | [D] changed | not found in code | text search |  |
| RS-02 | Study register and ethics gate | [D] changed | not found in code | text search |  |
| RS-03 | Synthetic twin workspace | [D] changed | not found in code | text search |  |
| RS-08 | Coding workspace (codebook suggestions) | [R] NEW | roadmap, not in scope now | list tag [R] |  |
| RS-04 | Run on real data and disclosure check [D design; R real data] | [-] changed | not found in code | text search |  |
| N68 | Data releases | [D] changed | not found in code | text search |  |
| N78 | Public release register and transparency report | [D] changed | not found in code | text search |  |
| N74 | Open indicators (Tier 0) | [D] changed | not found in code | text search |  |
| N77 | Methodology and disclosure policy | [D] keep | not found in code | text search |  |
| RS-05 | Consent tiers overview | [P] keep | not found in code | text search |  |
| RS-06 | Research ID custodian [D separation; P screen] | [-] keep | not found in code | text search |  |
| RS-07 | R9 sub-study governance | [D] changed | not found in code | text search |  |
| N76 | Research request (Tier 2) | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research; never an export of rows |

## §11 Screens and states that cut across every journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| X-01 | Help route on every screen | [B] keep | works (checked) | set by hand | every screen — tests/e2e/crisis-path.spec.ts, tests/e2e/help-first.spec.ts (chromium, 22 Dec 2026) — the help route is first in focus order and within three taps |
| X-02 | Back control | [B] keep | partly works | set by hand | the phone app — tests/e2e/post-offline.spec.ts (chromium, 22 Dec 2026) — an unfinished post and journal words are kept; other boxes are not |
| X-03 | Status line | [D] keep | partly works | set by hand | the line above the tabs — tests/e2e/waiting.spec.ts (chromium, 22 Dec 2026) — says what waits and links to it; no "up to date" claim |
| N79 | Offline, queued, not sent | [D] changed | works (checked) | set by hand | /settings/waiting — tests/e2e/waiting.spec.ts (chromium, 22 Dec 2026) — F43: what waits on this phone, Send now, Take it back |
| X-04 | Encrypted offline queue and sync | [D] changed | not found in code | text search |  |
| N80 | Needs signal | [D] keep | not found in code | text search |  |
| X-05 | Connected but nothing gets through ("lie-fi") | [P] keep | not found in code | text search |  |
| X-06 | Cold open with no signal [D fix] | [-] changed | not found in code | text search |  |
| X-07 | Phone mode indicator | [D] keep | works (checked) | set by hand | the line above the tabs — tests/e2e/phone-mode.spec.ts, tests/e2e/look-modes.spec.ts (chromium, 22 Dec 2026) — his mode, or "Your mix" |
| X-08 | Low-battery offer | [D] keep | works (checked) | set by hand | the low-battery bar — tests/e2e/phone-mode.spec.ts (chromium, 22 Dec 2026) — the same offer as ST-03 |
| X-09 | Dead-zone forecast and "get ready" [D forecast; P prefetch] | [-] keep | not found in code | text search |  |
| X-10 | Power cut (load-shedding) state [D design; R build] | [-] changed | not found in code | text search |  |
| N81 | Busy page (server under strain) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N82 | Update available | [P] keep | works (checked) | set by hand | every page, /system/update-available — tests/e2e/app-notice.spec.ts (22 Dec 2026) — F24: the bar shows only on a page older than the version the phone holds. No separate refresh-failed message: with no signal the kept copy opens |
| N83 | Storage cleared by the phone | [P] keep | works (checked) | set by hand | every page, /system/storage-cleared — tests/e2e/app-notice.spec.ts (22 Dec 2026) — F24: help is saved again first. Lost unsent items are described, not listed one by one; a phone that clears everything at once cannot be told |
| X-11 | Edited on two phones | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): shared state; no new library |
| X-32 | Install to home screen | [-] MERGED into ON-01 | removed or merged | list disposition | MERGED into ON-01 |
| N6 | Session expired or signed out elsewhere | [P] changed | partly works | set by hand | /session-expired — tests/e2e/onboarding-batch-04-part1..3.spec.ts (chromium pass 19 Dec 2026, production build) — nothing links to it yet |
| X-12 | Staff idle sign-out | [D] keep | not found in code | text search |  |
| +error | Something went wrong | [B] keep | named in code, no test (unchecked) | route exists | src/routes/+error.svelte |
| X-13 | Notification permission prompt | [P] keep | not found in code | text search |  |
| X-14 | Lock-screen notification text | [D] changed | not found in code | text search |  |
| X-15 | Page not found (404) | [P] keep | works (checked) | set by hand | any address that is not there — tests/e2e/not-found.spec.ts (22 Dec 2026) — F39: says so in plain words and leads home or to help, with scripts off too |
| N84 | Maintenance | [P] keep | partly works | set by hand | /system/update-available, storage-cleared, maintenance — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) — pages work; nothing detects the condition yet |
| N85 | Empty states for every list [B some; D all] | [-] keep | not found in code | text search |  |
| X-16 | Language switcher and its effects [B/D] | [-] changed | not found in code | text search |  |
| X-17 | Read-aloud control | [D] keep | not found in code | text search |  |
| X-18 | Voice input and first-use notice [D voice; P notice] | [-] changed | not found in code | text search |  |
| X-19 | Accessibility baseline [B/D] | [-] changed | not found in code | text search |  |
| X-33 | Offline placeholder art | [D] keep | not found in code | text search |  |
| X-20 | Notification badge (batched) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-21 | Toasts and confirmations | [D] changed | not found in code | text search |  |
| X-22 | "Did that help?" sheet | [D] changed | not found in code | text search |  |
| X-25 | Consent receipt | [P] keep | not found in code | text search |  |
| X-36 | Role consents (staff) | [D] NEW | not found in code | text search |  |
| X-37 | Make it work for me (staff customisation) | [D] NEW | not found in code | text search |  |
| X-38 | Applicant waiting room | [D] NEW | not found in code | text search |  |
| X-39 | Demo tour (applicants) | [D] NEW | not found in code | text search |  |
| X-40 | Public Majita wall (read-only, applicants) | [D] NEW | not found in code | text search |  |
| X-41 | Flexes (team board, opt-in) | [D] NEW | not found in code | text search |  |
| X-42 | Cross-role huddle | [D] NEW | not found in code | text search |  |
| X-26 | "Not an emergency service" notice [P app; D website] | [-] changed | not found in code | text search |  |
| X-27 | Who runs this app [D fix] | [-] keep | not found in code | text search |  |
| X-28 | DEMO DATA badge and synthetic-data banner | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-29 | Demo crisis ticket label | [D] keep | works (checked) | set by hand | tests/e2e/help-card.spec.ts (chromium, firefox, webkit, 25 Dec 2026) — shown with every request on a site that runs on demo rules and sends no real alerts; words unsigned |
| X-30 | Practice marker (staff) | [P] keep | not found in code | text search |  |
| X-23 | Unsigned clinical rules banner (staff) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-24 | Staff status strip | [P] keep | not found in code | text search |  |
| X-31 | PIN lock and quick exit | [D] keep | not found in code | text search |  |
| X-34 | No-JavaScript route to help | [B] keep | works (checked) | set by hand | /help — tests/e2e/crisis-path.spec.ts (chromium, 22 Dec 2026) — both JavaScript-off tests |
| X-35 | Known defect: the false "numbers re-checked" notification [B · defect, to remove] | [-] changed | not found in code | text search |  |

## §12 Channels outside the app: WhatsApp and USSD

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| CH-W1 | WhatsApp menu (front door) [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-W2 | WhatsApp: what is MCSA + install link [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-W3 | WhatsApp: distress message in → fixed help block only [D surface; P screen] | [-] NEW | not started (set by hand) | set by hand | not built; WhatsApp and USSD come last (CLAUDE.md §8) |
| CH-W4 | WhatsApp: event notice and opt-out [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-U00 | USSD start [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U01 | USSD 1 Help now [D draft; R build] | [-] NEW | not started (set by hand) | set by hand | not built; WhatsApp and USSD come last (CLAUDE.md §8) |
| CH-U02 | USSD 1.1 Show help numbers [D draft; R build] | [-] NEW | not started (set by hand) | set by hand | not built; WhatsApp and USSD come last (CLAUDE.md §8) |
| CH-U03 | USSD 1.2 A counsellor calls me (+ done) [D draft; R build] | [-] NEW | blocked on a decision | set by hand | not built: keeps a man's phone number, so the operator decides first |
| CH-U04 | USSD 1.3 Someone else is in danger [D draft; R build] | [-] NEW | not started (set by hand) | set by hand | not built; WhatsApp and USSD come last (CLAUDE.md §8) |
| CH-U05 | USSD 1.4 Things are hard at home [D draft; R build] | [-] NEW | not started (set by hand) | set by hand | not built; WhatsApp and USSD come last (CLAUDE.md §8) |
| CH-U06 | USSD 2 Meet-ups: pick province [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U07 | USSD 2 Meet-ups: town and events + SMS reminder [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U08 | USSD 3 A small step today [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U09 | USSD 4 Talk to a grootman [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U10 | USSD 4.1 Ask a grootman to call me [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U11 | USSD 4.2 Crews that meet near me [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U12 | USSD 5 Language [D draft; R build] | [-] NEW | not found in code | text search |  |
