# Screens-612 tracker (generated — do not edit; set statuses in config/screens-612.v0.json)

Source: `handoff/docs/claude/MCSA_Screens_List_v1.md` (612 entries). Generator: `tools/screens-612.mjs`. Operator, 12 Dec 2026: "set up the 612 tracker".

**Honest limit:** rows marked "unchecked" were found by a text search for the screen's code in `src/` and `tests/`. A code in a comment is not proof the screen works, and a screen built without naming its code shows as "not found". Only rows "works (checked)" have been checked by a person, a test or the mock-up inventory. To move a row, add it to `config/screens-612.v0.json` with evidence.

## Totals

| Status | Entries |
|---|---|
| works (checked) | 205 |
| partly works | 163 |
| demo only | 4 |
| built per the list on 1 Nov (unchecked since) | 8 |
| named in code and tests (unchecked) | 11 |
| named in code, no test (unchecked) | 18 |
| named in a test only | 9 |
| not found in code | 149 |
| skeleton only: hidden, not built (still to do) | 3 |
| not started (set by hand) | 7 |
| blocked on a decision | 4 |
| roadmap, not in scope now | 4 |
| removed or merged | 27 |
| **all** | **612** |

## By journey

| Journey | works (checked) | partly works | demo only | built per the list on 1 Nov (unchecked since) | named in code and tests (unchecked) | named in code, no test (unchecked) | named in a test only | not found in code | skeleton only: hidden, not built (still to do) | not started (set by hand) | blocked on a decision | roadmap, not in scope now | removed or merged |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| §1 A man's first visit: install, welcome and onboarding | 15 | 12 | 0 | 0 | 4 | 2 | 7 | 3 | 1 | 0 | 0 | 0 | 5 |
| §2 Majita: the brotherhood | 49 | 5 | 0 | 1 | 2 | 0 | 0 | 1 | 1 | 0 | 0 | 0 | 1 |
| §3 Better Man: growth, learning and Man Power | 17 | 22 | 4 | 0 | 0 | 4 | 0 | 4 | 1 | 0 | 0 | 0 | 6 |
| §4 Help: the human safety net | 16 | 3 | 0 | 0 | 4 | 3 | 1 | 26 | 0 | 0 | 0 | 0 | 2 |
| §5 Messages and safety tools | 25 | 3 | 0 | 1 | 0 | 0 | 1 | 3 | 0 | 0 | 0 | 0 | 2 |
| §6 Profile and Settings | 31 | 14 | 0 | 0 | 0 | 1 | 0 | 9 | 0 | 2 | 0 | 0 | 2 |
| §7 Grootman (mentor) journey | 12 | 20 | 0 | 0 | 0 | 0 | 0 | 20 | 0 | 0 | 1 | 1 | 0 |
| §8 Professional (pro) journey | 12 | 24 | 0 | 2 | 0 | 5 | 0 | 29 | 0 | 0 | 0 | 2 | 2 |
| §9 Moderators | 6 | 22 | 0 | 0 | 0 | 1 | 0 | 7 | 0 | 0 | 1 | 0 | 3 |
| §10 Admin, partners, sponsors and research | 6 | 21 | 0 | 0 | 1 | 1 | 0 | 19 | 0 | 4 | 2 | 1 | 3 |
| §11 Screens and states that cut across every journey | 16 | 17 | 0 | 4 | 0 | 1 | 0 | 11 | 0 | 1 | 0 | 0 | 1 |
| §12 Channels outside the app: WhatsApp and USSD | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 0 | 0 | 0 | 0 | 0 |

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
| N3 | Your spare keys (recovery codes) | [B] keep | works (checked) | set by hand | the codes panel — tests/e2e/spare-keys.spec.ts, tests/unit/spare-keys.test.ts, tests/e2e/onboarding-batch-04-part1.spec.ts (Chromium, mobile Safari, Firefox, 24 Dec 2026) — F115: five codes shown once; Copy all (one a line); Read them aloud with a voice on the phone only, a character at a time, Stop; he confirms he saved them. F154: Clear the copy. Not checked on a real phone or with TalkBack |
| ON-14 | Pick your phone mode | [-] REMOVED | removed or merged | list disposition | REMOVED |
| N98 | What are you working towards? | [D] changed | partly works | set by hand | /profile/aims — tests/e2e/aims.spec.ts, tests/tier1/aims.test.ts — F172: ten picks, who sees them, and where each leads. Waits for the lawyer: health and faith picks. Not built: "Something else" in his own words, asking when he joins, keeping it with no signal |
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
| N6 | Signed out (session expired or elsewhere) | [P] changed | works (checked) | set by hand | /session-expired — tests/e2e/signed-out.spec.ts (chromium, 25 Dec 2026), tests/e2e/onboarding-batch-04-part3.spec.ts — F123, F154: every page that finds nobody signed in links here with the same words for everybody, and this page says "if you were signed in", so another man on the phone learns nothing. It cannot tell a time-out from a sign-out elsewhere, so it names both. Sign-in does not take him back to the page he was on yet (needs-crisis); the home screen shows its usual sign-in, without these words |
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
| MJ-22 | Want to talk about it? (after a check-in) | [D] NEW | partly works | set by hand | Home, after a check-in — tests/e2e/after-checkin.spec.ts (22 Dec 2026) — F40: journal, crew, professional, Fireside and majita work. F103: a man with a grootman is offered him by name, and the link opens My grootman (nothing about the check-in is sent to him). Left: the majita box opens empty |
| MJ-23 | Your week | [D] NEW | works (checked) | set by hand | /majita/week — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3: real; Plan steps are added on the phone. "Can we talk?" joins the backed count with M18 |
| MJ-24 | Your week in check-ins (opt-in) | [D] NEW | works (checked) | set by hand | /majita/week/check-ins — tests/e2e/week-checkins.spec.ts (chromium, 23 Dec 2026) — F46: opt-in, on this phone only, encrypted, with his health consent |
| MJ-03 | Heavy-day help card (heaviest face) | [D] changed | not found in code | text search |  |
| A13 | Majita map | [B] changed | works (checked) | mock-up inventory, set by hand | /majita/map — tests/e2e/majita-map.spec.ts (his yes, province, counted once, change, no signal, stop; Chromium, mobile Safari, Firefox 24 Dec 2026), tests/tier1/map-count.test.ts, tests/tier1/profile-and-map-province.test.ts — F105: the real count from /api/map, rounded, hidden under 10; shown after his check-in or Not today; his yes, province and no are saved. No moods (operator question open). Wording unreviewed; consent words lawyer-unsigned |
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
| MJ-09 | Post held for a moderator | [D] changed | partly works | set by hand | /posts/held — tests/tier1/held-posts.test.ts, tests/e2e/held-posts.spec.ts — F196: his own posts a room rule holds, why, change the words, delete; told when a person decided. Holding a post about anger or harm at home is the Crisis builder's and is not built |
| N8 | Post view and replies [P screen; replies D] | [-] changed | works (checked) | set by hand | /posts/[id] — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — reads one post with its replies; reply, react, save and ask for a rally are saved and read back |
| MJ-10 | Post actions (someone else's post) | [D] keep | works (checked) | set by hand | /posts/[id] (options on another man's post or reply) — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — report and block are real, and save, copy link |
| MJ-11 | Your post: options | [D] changed | works (checked) | set by hand | /posts/[id] (options on his own post) — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — edit, replies on/off, delete, show or hide the reaction counts |
| MJ-12 | Edit post | [D] keep | works (checked) | set by hand | /posts/[id]/edit — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — 15-minute window is a stand-in (config/one-post.v0.json) until the operator sets it; earlier words are staff-only |
| MJ-13 | Delete post | [D] keep | works (checked) | set by hand | /posts/[id]/delete — tests/e2e/own-post.spec.ts, tests/tier1/own-post.test.ts (22 Dec 2026) — gone for everyone at once; words are wiped after any open report or safety item on it ends |
| N9 | Report a post [B text; flow P] | [-] keep | works (checked) | set by hand | /posts/report and the sheet on Home, a Fireside, a profile and a conversation — tests/e2e/protect-offline.spec.ts, tests/tier1/reports.test.ts, tests/e2e/firesides.spec.ts (22 Dec 2026) — F30: the report is in the database once; with no signal it is kept on the phone and goes by itself |
| MJ-14 | "I'm worried about him" | [D] keep | skeleton only: hidden, not built (still to do) | set by hand | /worried — tests/e2e/messages-batch-08-part2.spec.ts (chromium pass 19 Dec 2026, production build) — plain page; sending a worry is NOT connected |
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
| MJ-35 | Suggest an award (private) | [D] NEW | works (checked) | set by hand | /crews/[id]/awards/suggest — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts (22 Dec 2026) — F252: grootman awards (GM-28) work the same way, on their own page |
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
| N117 | Co-sign request (co-signer's view) | [D] changed | works (checked) | set by hand | /cosign, /cosign/[id], /grootman/[id]/cosign/[shareId] — tests/e2e/cosign-brother.spec.ts, tests/e2e/grootman-requests.spec.ts, tests/tier1/grootman.test.ts, tests/tier1/cosign.test.ts — F12 a brother's view, F144 a grootman's |
| BM-08 | Co-sign answer (his view) | [P] keep | works (checked) | set by hand | /better-man/plans/cosign/answer — tests/e2e/cosign-brother.spec.ts (ask, seen, a line, co-signed, passed, changed), tests/tier1/cosign.test.ts, tests/unit/plans.test.ts — F12 |
| N91 | My plans | [D] renamed | works (checked) | set by hand | /better-man/plans, new, [id] — tests/e2e/plan-reminder.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/e2e/plans-offline.spec.ts, tests/unit/plan-reminder.test.ts (chromium, 23 Dec 2026) — F48: his own reminder shows on Home (no push), Stuck?, and sharing a win; Ask a grootman comes with the grootman pages |
| N92 | Start a Plan (goal + if-then step) | [D] renamed | works (checked) | set by hand | /better-man/plans, new, [id] — tests/e2e/plan-reminder.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/e2e/plans-offline.spec.ts, tests/unit/plan-reminder.test.ts (chromium, 23 Dec 2026) — F48: his own reminder shows on Home (no push), Stuck?, and sharing a win; Ask a grootman comes with the grootman pages |
| BM-09 | Plan detail and progress | [D] renamed | works (checked) | set by hand | /better-man/plans, new, [id] — tests/e2e/plan-reminder.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/e2e/plans-offline.spec.ts, tests/unit/plan-reminder.test.ts (chromium, 23 Dec 2026) — F48: his own reminder shows on Home (no push), Stuck?, and sharing a win; Ask a grootman comes with the grootman pages |
| BM-30 | Guided goal journal (WOOP + if-then) | [D] NEW | works (checked) | set by hand | /better-man/plans/[id]/journal — tests/e2e/plans-batch-12-part2.spec.ts + tests/unit/plans.test.ts (chromium pass 19 Dec 2026, production build) — saved encrypted on the phone; prompts PRO-UNREVIEWED |
| BM-31 | Task offer (accept or decline) | [D] NEW | partly works | set by hand | /better-man/tasks/offer — tests/e2e/grootman-task.spec.ts, tests/e2e/plans-batch-12-part2.spec.ts, tests/tier1/grootman-task.test.ts — F157: a grootman's task is real: accept (also in My plans), pass, done, drop; needs signal; professionals can't set one yet; earns no Man Power yet |
| BM-32 | Confirm a finished task (setter or co-signer) | [D] NEW | partly works | set by hand | /grootman/task/[id] — tests/e2e/grootman-task.spec.ts, tests/tier1/grootman-task.test.ts — F157: the grootman who set it confirms, only when the man chose to tell him; no co-signer or staff confirming, no Man Power |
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
| N119 | Journal list | [D] changed | partly works | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts, tests/unit/access-prefs.test.ts (24 Dec 2026) — F13: his own journal works on the phone, with no signal too. A request from a pro (BM-33), sharing into it (BM-42) and a PIN lock are not built |
| BM-11 | Journal entry (write and read) | [D] changed | partly works | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts — F13: write, prompts, unsaved words kept, save, read, delete. F100: the phone reads an entry aloud with its own voice only. No voice input: on most phones that sends his voice to a company's servers, and the journal sends nothing |
| BM-12 | Quiet help card (journal) | [D] changed | partly works | set by hand | /journal — tests/e2e/journal.spec.ts (chromium, firefox, mobile Safari, 24 Dec 2026), tests/unit/journal.test.ts — F98: the card shows on his phone only, with the help numbers on it (they show with no signal), a link to the help card and Not now. Call my net (N17) and My safety plan (N24) do not exist; wording CLINICIAN-UNSIGNED |
| BM-13 | Journal privacy (first-use notice and privacy page) | [D] changed | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| BM-14 | Export or delete journal | [D] keep | works (checked) | set by hand | /journal — tests/e2e/journal.spec.ts, tests/unit/journal.test.ts — export to a file, delete one, delete all |
| BM-15 | Backup choice (journal and goals) | [D] keep | not found in code | text search |  |
| BM-33 | Journal request received | [D] NEW | not found in code | text search |  |
| BM-34 | Choose entries to send | [D] NEW | not found in code | text search |  |
| BM-42 | Share into my journal (from another app) | [D] NEW | partly works | set by hand | /journal/shared, /journal — tests/e2e/journal-share-in.spec.ts, tests/unit/share-in.test.ts — F145: works from the moment a phone hands the words over; a real Android share sheet is not tried yet, and iPhone does not offer it to web apps |
| BM-43 | Share my story (lived-experience consent) | [D] NEW | named in code, no test (unchecked) | text search | src/routes/better-man/courses/[id]/lesson/[lessonId]/+page.svelte |
| N26 | Indaba: live talks and webinars | [D] changed | not found in code | text search |  |
| BM-16 | Talk detail and sign-up | [P] changed | named in code, no test (unchecked) | text search | src/routes/events/+page.svelte |
| BM-17 | Live talk | [D] changed | named in code, no test (unchecked) | text search | src/routes/events/[id]/+page.svelte |
| BM-18 | Recorded talk player | [D] keep | named in code, no test (unchecked) | text search | src/lib/better-man-more.js, src/routes/events/[id]/rsvp/+page.svelte |
| BM-40 | Better Man: Pros | [D] NEW | partly works | set by hand | /better-man/* — tests/e2e/better-man.spec.ts (chromium pass 19 Dec 2026, production build) — courses and templates are build-written DEMO copy; tool steps CLINICIAN-UNSIGNED; BM-38 answers not kept |
| N12 | Events and conferences | [P] changed | partly works | set by hand | /events, /events/on/[id], /admin/events — tests/e2e/events.spec.ts, tests/tier1/events.test.ts — F173: staff post events, he says he's coming (only he sees it), calendar, tickets, directions, called off is told. No event is posted yet, so he sees labelled samples. Crew link-ups are still samples; not kept for no signal |
| BM-45 | Ask the brother's fund (private) | [D] NEW | works (checked) | set by hand | /better-man/brothers-fund — tests/e2e/brothers-fund.spec.ts, tests/tier1/brothers-fund.test.ts (22 Dec 2026) — F15: he asks, an admin decides, he reads the answer. Closed while the fund is empty. Not queued offline. No money moves in the app |
| BM-46 | Nominate a brother (private) | [D] NEW | works (checked) | set by hand | /better-man/brothers-fund — tests/e2e/brothers-fund.spec.ts, tests/tier1/brothers-fund.test.ts (22 Dec 2026) — F15: he names a crew brother, his grootman or his mentee; only a yes reaches the brother, never who named him. Not queued offline |
| BM-19 | Event check-in (Man Power) | [P] changed | partly works | set by hand | /events/on/[id] — tests/e2e/events.spec.ts, tests/tier1/events.test.ts — F174: the host's code works from 15 minutes after the start; once per event; counts as showing up if Man Power is on; no location. Needs signal: not kept to send later |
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
| /help | Offline crisis card | [B] changed | named in code, no test (unchecked) | route exists | src/routes/help/+page.svelte |
| HP-01 | All numbers (the verified numbers list) | [P] changed | named in code and tests (unchecked) | text search | src/routes/help/numbers/+page.svelte, tests/e2e/gc1-help-adversarial.spec.ts |
| HP-02 | Tap-to-call confirmation | [-] REMOVED | removed or merged | list disposition | REMOVED |
| A7 | Crisis routing: "What do you need right now?" | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N20 | "Is this you?" (merged with the counsellor ask) | [D] changed | not found in code | text search |  |
| N21 | Request status | [D] changed | not found in code | text search |  |
| HP-03 | No counsellor free | [D] changed | named in a test only | text search | tests/unit/screen-stubs.test.ts |
| HP-04 | Saved on this phone (offline request) | [D] changed | not found in code | text search |  |
| HP-05 | Care thread | [D] changed | not found in code | text search |  |
| HP-06 | Ask-first notice: "Someone from MCSA would like to check in" | [D] changed | not found in code | text search |  |
| HP-07 | Call-back number for this request | [D] changed | not found in code | text search |  |
| HP-08 | One-time location share request | [D] changed | not found in code | text search |  |
| HP-09 | Location shared / not shared | [P] keep | not found in code | text search |  |
| HP-10 | Next-morning follow-up | [D] keep | not found in code | text search |  |
| HP-11 | Gentle follow-up, then "door open" | [D] keep | not found in code | text search |  |
| HP-12 | Close this conversation | [P] keep | not found in code | text search |  |
| N22 | Someone else is in danger [B as option; flow P] | [-] changed | named in code and tests (unchecked) | text search | src/routes/help/someone-else/+page.svelte, tests/e2e/gc1-help-adversarial.spec.ts |
| N23 | Text instead of calling [B as option] | [-] keep | not found in code | text search |  |
| HP-13 | Heavy check-in help card [D card; B escalation] | [-] changed | not found in code | text search |  |
| HP-14 | GBV help-first card | [D] keep | not found in code | text search |  |
| HP-15 | "Your post is waiting for a person" | [D] changed | not found in code | text search |  |
| N15 | His Net: manage | [D] changed | not found in code | text search |  |
| HP-16 | Invite to my Net | [D] changed | not found in code | text search |  |
| N16 | Net invite received | [D] changed | not found in code | text search |  |
| N17 | Call my net | [D] keep | not found in code | text search |  |
| HP-17 | Net call: sent / not sent yet | [D] changed | not found in code | text search |  |
| N18 | Incoming Net call (member side) | [D] changed | not found in code | text search |  |
| HP-18 | Remove from Net / leave a Net | [D] keep | not found in code | text search |  |
| N24 | My safety plan (view) | [D] keep | works (checked) | set by hand | /safety-plan — tests/e2e/safety-plan.spec.ts — F152: six steps in our own words, unsigned by a clinician; encrypted on his phone only; no file copy; the "people I can ask" step is his own words, not a contact list (N15 not built) |
| HP-19 | Safety plan: create or edit a step | [D] keep | works (checked) | set by hand | /safety-plan — tests/e2e/safety-plan.spec.ts — F152: one step at a time, unsaved words kept, works with no signal; no voice input (operator has not decided) |
| HP-20 | Ask an expert: write a question | [D] changed | works (checked) | set by hand | /ask-expert — tests/e2e/ask-expert.spec.ts, tests/tier1/ask-expert.test.ts (chromium, firefox, mobile Safari, 24 Dec 2026) — F95: he picks one verified professional (one of the four kinds) and gives his yes on the form; no 'first available' and no 'prefer a man' (the store has neither); with no signal nothing is queued, his words stay in the box |
| HP-21 | Question sent | [D] keep | works (checked) | set by hand | /ask-expert/sent — tests/e2e/ask-expert.spec.ts, tests/tier1/ask-expert.test.ts (chromium, firefox, mobile Safari, 24 Dec 2026) — F95: says sent only for a question the store holds; no waiting time is promised (not decided) |
| HP-22 | The expert's answer | [D] changed | works (checked) | set by hand | /ask-expert/[id] — tests/e2e/ask-expert.spec.ts, tests/tier1/ask-expert.test.ts (chromium, firefox, mobile Safari, 24 Dec 2026) — F95: one question, one answer; he can take back one with no answer yet; an answer withdrawn by staff is not built (the store has none) |
| HP-23 | My questions | [P] changed | works (checked) | set by hand | /ask-expert/mine — tests/e2e/ask-expert.spec.ts, tests/tier1/ask-expert.test.ts (chromium, firefox, mobile Safari, 24 Dec 2026) — F95: waiting and answered lists; he takes his yes back here |
| A22 | Find an expert (directory) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A23 | Expert profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| HP-24 | Your free sessions and sponsor code | [D] changed | not found in code | text search |  |
| HP-25 | No sessions left: waitlist | [D] changed | not found in code | text search |  |
| A24 | Book a session (slots) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N28 | Share my details with this professional | [D] keep | works (checked) | set by hand | /bookings/details?id= — tests/e2e/share-details.spec.ts, tests/tier1/share-details.test.ts — F155: his real name and area, one professional, Skip as easy as Share. Synthetic only until the lawyer has signed the consent words |
| HP-26 | Booking confirmation | [P] changed | works (checked) | set by hand | /bookings/confirmation?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: his booking as the server holds it, and the way on: two questions once, reminders, calendar file, cancel or change |
| HP-31 | Two quick questions (after the first booking) | [D] NEW | works (checked) | set by hand | /bookings/questions?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: once, after the first confirmed booking; answers kept with no name, booking or time |
| HP-27 | Reminders: push and SMS opt-in | [D] changed | partly works | set by hand | /bookings/reminders?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: two neutral reminders in his notifications. No SMS and no phone number (operator); push is not built, so he sees them only when he opens MCSA |
| N29 | My bookings | [P] changed | partly works | set by hand | /bookings — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: coming up, past, cancelled, and How was it?. Missing: joining a call (N30, no call provider), the reserved course, the list with no signal |
| HP-28 | Reschedule or cancel | [P] keep | works (checked) | set by hand | /bookings/change?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: one booking moves to a new time in one step; the old time is never lost to a time someone else took; the professional is told and must confirm again |
| N30 | Session (member side) [D hybrid; R in-app] | [-] changed | not found in code | text search |  |
| HP-29 | After the session ("How was it?") | [P] changed | partly works | set by hand | /bookings/after?id= — tests/e2e/bookings-native.spec.ts, tests/tier1/booking-followups.test.ts (chromium pass 22 Dec 2026, Postgres 16) — F21: how it was, for staff only, in closed groups of ten. Refer a brother (N110) waits for the lawyer |
| HP-30 | Share how it went | [D] NEW | works (checked) | set by hand | /bookings/share — tests/e2e/bookings-native.spec.ts (to a brother, a Fireside, the wall and his crew; the link saved and shown; with no signal each waits on the phone and lands once; Chromium, mobile Safari, Firefox 24 Dec 2026), tests/unit/share-card.test.ts — F21, F108 to F110: one link under his words to Help or the tool; every place waits on the phone with no signal. Naming the professional to one brother is not built: it waits for the lawyer. In the feed and room lists the link shows once the post is opened. Wording unreviewed |
| N111 | Rate a professional | [-] MERGED into HP-29 | removed or merged | list disposition | MERGED into HP-29 |
| N110 | Refer a brother to this professional | [D] keep | not found in code | text search |  |
| /directory | Free services directory | [B] changed | named in code, no test (unchecked) | route exists | src/routes/directory/+page.svelte |
| HP-32 | Directory entry detail | [P] NEW | named in code, no test (unchecked) | text search | src/routes/directory/[id]/+page.svelte, src/routes/directory/[id]/+page.ts |
| N121 | Community partners directory | [D] moved | named in code and tests (unchecked) | text search | src/lib/partners.js, src/routes/partners/+page.svelte, tests/unit/batch-02-part3.test.ts |
| N122 | Partner profile | [D] moved | named in code and tests (unchecked) | text search | src/lib/partners.js, src/routes/partners/[id]/+page.svelte, tests/unit/batch-02-part3.test.ts |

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
| MS-16 | "I'm worried about him" | [D] keep | not found in code | text search |  |
| MS-17 | Worried: sent | [D] keep | not found in code | text search |  |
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
| N14 | Edit profile | [P] keep | partly works | set by hand | /profile/edit — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16); tests/e2e/profile-picks-kept.spec.ts (chromium, 25 Dec 2026) — F23: avatar, rooms, province and languages are real. F128: province and language picks he could not save stay on his phone and go when the signal is back. No bio (the data rules allow fixed choices only: operator to decide), no striving picks; the room switches do not wait without signal |
| PF-02 | My avatar | [D] keep | partly works | set by hand | /profile/avatar — tests/e2e/progress.spec.ts, tests/e2e/profile-scene.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3, F26: his real picture and scene. Do-over votes and a generated picture are not built |
| PF-03 | My Man Power | [D] changed | works (checked) | set by hand | /profile/man-power — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) |
| PF-04 | Use my Man Power | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PF-05 | How Man Power works | [D] changed | works (checked) | set by hand | /profile/man-power/how — tests/e2e/challenges.spec.ts, tests/tier1/challenges.test.ts (22 Dec 2026) — confirmed real-life actions earn nothing until they can be confirmed (M12) |
| PF-06 | My milestones | [D] changed | works (checked) | set by hand | /profile/milestones — tests/e2e/progress.spec.ts, tests/tier1/progress.test.ts (22 Dec 2026) — F3: real; first crew and finished challenge join with those features |
| N103 | Shoutouts received | [D] keep | works (checked) | set by hand | /shoutouts — tests/e2e/walls.spec.ts, tests/tier1/walls.test.ts (22 Dec 2026) — F2: real; private until he shows one |
| PF-07 | My pros and bookings | [D] keep | partly works | set by hand | /profile/pros — tests/e2e/recovered-batch-1.spec.ts, tests/e2e/pros-free-sessions.spec.ts (chromium, 23 Dec 2026) — F21, F67, F95: bookings, How was it?, what his sponsor offers and Ask an expert are real (F136: free sessions left is not built: no booking records who paid); refer a brother is not built (lawyer) |
| A17 | Saved | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A25 | My grootman | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory, set by hand | /?screen=bigbro — tests/e2e/my-grootman.spec.ts (chromium, firefox, mobile Safari, 24 Dec 2026); /grootman/ask — tests/e2e/grootman-match.spec.ts, tests/tier1/grootman-match.test.ts — F96, F148, F149: his own grootman, a break, asking for one or for another, and his yes or no. No calls or check-in plans yet; the last message is not shown here. |
| S1 | Settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N113 | Phone mode | [D] changed | works (checked) | set by hand | /settings/phone-mode and Settings — tests/e2e/phone-mode.spec.ts, tests/e2e/post-offline.spec.ts (chromium, 22 Dec 2026) — F44: Offline-ready saves every calm tool; Battery saver lets posts wait for the next open |
| ST-01 | Switch mode: what changes | [D] keep | works (checked) | set by hand | the sheet before every switch — tests/e2e/phone-mode.spec.ts (chromium, 22 Dec 2026) — F44 |
| ST-02 | Fine-tune my mode | [P] keep | partly works | set by hand | /settings/phone-mode/mix — tests/e2e/phone-mode.spec.ts (chromium, 22 Dec 2026) — F44: five parts, Reset, and "Your mix"; no switch for celebrations, because there are none |
| ST-03 | Low battery: switch to saver? | [P] keep | works (checked) | set by hand | /settings/low-battery and the offer over any page but help — tests/e2e/phone-mode.spec.ts, tests/e2e/recovered-batch-3.spec.ts (chromium, 22 Dec 2026) — F44: once a visit; only where the browser shares the battery level, which iPhones and Firefox do not |
| ST-04 | Language | [D] changed | partly works | set by hand | /settings/language — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — translations unreviewed; Setswana/Afrikaans show English |
| ST-25 | Pick your area ("Near you") | [D] NEW | partly works | set by hand | /settings/area — tests/e2e/recovered-batch-1.spec.ts (chromium pass 21 Dec 2026, Postgres 16) — province only, kept on the phone; only /events reads it |
| N31 | Accessibility and read-aloud | [D] changed | partly works | set by hand | /access — tests/e2e/access-settings.spec.ts (chromium, 22 Dec 2026), tests/e2e/access-no-code.spec.ts — size, contrast, calm screen and read-aloud work; focus mode, captions, SASL and voice input are not there |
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
| ST-16 | Back up my journal and goals | [D] keep | partly works | set by hand | /settings/backup — tests/e2e/recovered-batch-2.spec.ts, tests/unit/plans-export.test.ts (Chromium and the Safari engine pass 23 Dec 2026) — says there is no backup; his journal (from /journal) and his Plans (here, F69) can each be exported to a plain text file made on the phone; no backup service exists: a real backup would keep his words off the phone, which is the operator's and the stores owner's decision |
| ST-17 | Dead-zone forecast | [D] keep | works (checked) | set by hand | /settings/dead-zone — tests/e2e/dead-zone.spec.ts, tests/unit/dead-zone.test.ts (chromium, 23 Dec 2026) — F66: forecast only (operator, 23 Dec): it says when his signal usually drops, learned on the phone; it does not save things ahead (X-09 stays not built) |
| ST-18 | Who can see my details | [P] keep | partly works | set by hand | /privacy/details — tests/e2e/share-details.spec.ts, tests/tier1/share-details.test.ts — F155: who has his name and area, and stop. A professional can't ask for them in the app |
| N33 | Access log | [P] changed | works (checked) | set by hand | /privacy/access — tests/e2e/access-log.spec.ts, tests/tier1/access-log.test.ts, tests/e2e/receipts.spec.ts, tests/tier1/receipts.test.ts (22 Dec 2026) — F35: reached from the privacy centre, in the current look, and in his data file. Never kept on the phone, so it needs signal. The words are not reviewed |
| N34 | Consent receipts | [P] keep | works (checked) | set by hand | /privacy/receipts — tests/e2e/receipts.spec.ts, tests/tier1/receipts.test.ts (22 Dec 2026) — F35: every yes and no, with the date we got it. The date of a change made with no signal, and locking the records, are in docs/plan/needs-crisis.md |
| ST-19 | Receipt detail | [P] keep | works (checked) | set by hand | /privacy/receipts/[n] — tests/e2e/receipts.spec.ts, tests/tier1/receipts.test.ts (22 Dec 2026) — F35: the answer, whether it still counts, the words kept with it, and a file to keep |
| N37 | Blocked list | [B] changed | works (checked) | set by hand | /settings/blocked — tests/e2e/protect-offline.spec.ts, tests/e2e/recovered-batch-1.spec.ts (22 Dec 2026) — F30: his real list; with no signal the last one this phone saw, with what still waits |
| N35 | Download my data | [B] changed | works (checked) | set by hand | /settings/download-data — tests/e2e/settings-batch-11-part1.spec.ts (no passphrase, a wrong one, then his real file), tests/e2e/passphrase-step.spec.ts, tests/tier1/confirm-himself.test.ts (Chromium, mobile Safari, Firefox 24 Dec 2026) — F107: the server asks for his passphrase before the file is made (SG3, from main). Wording unreviewed |
| ST-20 | Sponsor code | [D] changed | partly works | set by hand | /settings/sponsor-code, /admin/sponsors — tests/e2e/sponsor-code.spec.ts, tests/tier1/sponsor-codes.test.ts (chromium, 25 Dec 2026) — F65: he types a code and that sponsor is saved for him; F136: a sponsor's sessions can't be used for a booking yet (no booking records who paid), and the page says so; sessions a year is typed by the admin per sponsor (per contract, open) |
| ST-21 | PIN and quick exit | [D] changed | not found in code | text search |  |
| ST-22 | Shared phone check-up | [P] changed | partly works | set by hand | /settings/shared-phone — tests/e2e/recovered-batch-3.spec.ts (chromium and mobile-chrome pass 22 Dec 2026, Postgres 16) — real state per row; the PIN is not asked for, and quick exit, neutral icon and leave-no-trace are not built, so no 'all done' line |
| ST-24 | Choose an app icon | [D] NEW | not found in code | text search |  |
| N39 | Devices and sessions | [P] keep | partly works | set by hand | Settings, Where you are signed in — tests/e2e/devices.spec.ts, tests/tier1/my-sessions.test.ts (22 Dec 2026) — F41: signing out everywhere else works. The kind of phone and when it was last used need a change to sessions (docs/plan/needs-crisis.md) |
| N40 | Change passphrase / new recovery codes | [P] changed | not found in code | text search |  |
| N41 | About and legal | [B] keep | partly works | set by hand | /settings/about — tests/e2e/settings-batch-11-part1.spec.ts (chromium pass 19 Dec 2026, production build) — company and IO details NEEDS-SOURCE |
| ST-27 | Contact us | [P] NEW | works (checked) | set by hand | /settings/contact, /admin/contact — tests/e2e/contact.spec.ts, tests/tier1/contact.test.ts (22 Dec 2026) — F38: he writes, an admin answers in the app, he reads it and can delete it; with no signal it waits encrypted. The promise "within two working days" is left out until a staff owner is named |
| N38 | Log out | [B] keep | works (checked) | set by hand | the Log out panel — tests/e2e/log-out.spec.ts (chromium, 22 Dec 2026) — F42: says what goes and what has not been sent; a log-out the server did not answer is finished later |
| N36 | Delete my account | [B] changed | works (checked) | set by hand | Privacy centre and /settings/keep-account — tests/e2e/leaving.spec.ts, tests/e2e/passphrase-step.spec.ts, tests/e2e/privacy-checkin.spec.ts, tests/tier1/goodbye.test.ts, tests/tier1/confirm-himself.test.ts (Chromium, mobile Safari, Firefox 24 Dec 2026) — F107: the server asks for his passphrase before he deletes (SG3, from main); he can come back within the 30 days and keep his account. The lawyer sets the length |
| ST-23 | Deletion pending | [D] changed | works (checked) | set by hand | Privacy centre, after Delete — tests/e2e/delete-reply-lost.spec.ts, tests/tier1/goodbye.test.ts (22 Dec 2026) — F36: when the reply is lost the app finds out and tells him; the phone is cleared only when the server confirms. The end date is on the page he sees when he signs in again |
| N104 | Goodbye | [D] changed | works (checked) | set by hand | /goodbye — tests/e2e/leaving.spec.ts, tests/tier1/goodbye.test.ts (22 Dec 2026) — F34: his own counts only if he asks, one question answered without his name and read by an admin, and how to come back. The words are not reviewed |
| BM-26 | Awards (in Profile) | [D] moved from §3; renamed | works (checked) | set by hand | /profile/awards — tests/tier1/crew-huddles.test.ts, tests/e2e/crew-huddles.spec.ts (chromium, 23 Dec 2026) — F47: his crews' awards, for him alone. Course awards are not built |
| BM-27 | Cast a vote | [P] moved from §3 | works (checked) | set by hand | /profile/awards/vote, /admin/awards — tests/e2e/course-votes.spec.ts, tests/tier1/course-votes.test.ts (chromium, 23 Dec 2026) — F55: one secret vote, changed or taken back until the close (F154); demo courses, labelled; no reason line yet (needs the post pre-sort); who may vote and the dates are open |
| BM-28 | Vote saved and results | [P] moved from §3 | works (checked) | set by hand | /profile/awards/vote, /admin/awards — tests/e2e/course-votes.spec.ts, tests/tier1/course-votes.test.ts (chromium, 23 Dec 2026) — F55: same address as BM-27; under 5 voters no course is named; a vote with no signal is not queued, the page keeps his pick |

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
| N52 | Grootman home | [P] changed | partly works | set by hand | /grootman — tests/e2e/grootman-break.spec.ts, tests/tier1/grootman-break.test.ts — F148: his standing, his men, co-sign requests and the break; check-ins, matches, tasks, rally words are not built |
| GM-10 | Match suggestion | [D] changed | works (checked) | set by hand | /grootman/match — tests/e2e/grootman-match.spec.ts, tests/tier1/grootman-match.test.ts — F149: yes or no; the pairing starts only when both say yes |
| GM-11 | My men | [P] changed | partly works | set by hand | /grootman — tests/e2e/grootman-break.spec.ts, tests/tier1/grootman-break.test.ts, tests/e2e/grootman-man.spec.ts, tests/tier1/grootman-man.test.ts — F148, F153, F159: handle, together since, when they last wrote, tasks he is busy with, the next time to talk (first in the list), goals; no weekly check-in ask from a course yet |
| N53 | Mentee view (limited) | [P] changed | partly works | set by hand | /grootman/[id] — tests/e2e/grootman.spec.ts, tests/e2e/grootman-check-in.spec.ts, tests/tier1/grootman-check-in.test.ts, tests/e2e/grootman-man.spec.ts, tests/tier1/grootman-man.test.ts — L433, F153, F157, F159: goals he shared, his province, languages and newest wins, plan a time to talk, set him a task, message him; the worried button is the help options (the Crisis builder has that screen); his mood colour is not shown |
| GM-12 | Mentee conversation | [D] changed | not found in code | text search |  |
| GM-13 | Plan a check-in | [P] keep | partly works | set by hand | /grootman/check-in/[id] — tests/e2e/grootman-check-in.spec.ts, tests/tier1/grootman-check-in.test.ts — F153: suggest, yes, another time, call off, opt-in reminder in the app; needs signal (no offline queue yet) |
| GM-47 | Set a task (grootman) | [D] NEW | partly works | set by hand | /grootman/task/[id] — tests/e2e/grootman-task.spec.ts, tests/tier1/grootman-task.test.ts — F157: set, take back, his answer, confirm; needs signal (the list wants it queued), and the fixed list of tasks is a stand-in for the operator |
| GM-14 | Voice call | [R] keep | roadmap, not in scope now | list tag [R] |  |
| GM-15 | Crews I guide | [D] keep | works (checked) | set by hand | /grootman/crews — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts — F201: the crews he is in, the next huddle and who opens it; he offers to be a crew's backup, and stops |
| GM-16 | Crew huddle: guide view | [D] changed | partly works | set by hand | /crews/[id]/huddle — tests/e2e/crew-huddles.spec.ts, tests/tier1/crew-huddles.test.ts — F201: he opens and closes the crew's huddle as its backup; a low turnout line and reports he sees as a guide are not built |
| GM-17 | Crew reports (guide view) | [P] changed | blocked on a decision | set by hand | Crew guides are moderators today and a grootman is a crew mate: in a small crew the reason for a report would show him who sent it. Who may read a message after a report is an open operator question |
| GM-18 | Rally words waiting (grootman on duty) | [D] keep | not found in code | text search |  |
| GM-19 | Co-sign requests | [P] keep | works (checked) | set by hand | /grootman/requests — tests/e2e/grootman-requests.spec.ts, tests/tier1/grootman.test.ts, tests/tier1/today.test.ts — F144 |
| N117 | Co-sign request (co-signer's view) | [D] changed | works (checked) | set by hand | /cosign, /cosign/[id], /grootman/[id]/cosign/[shareId] — tests/e2e/cosign-brother.spec.ts, tests/e2e/grootman-requests.spec.ts, tests/tier1/grootman.test.ts, tests/tier1/cosign.test.ts — F12 a brother's view, F144 a grootman's |
| GM-20 | Suggest a tweak | [D] keep | works (checked) | set by hand | /grootman/[id]/cosign/[shareId] — tests/e2e/grootman-requests.spec.ts, tests/tier1/grootman.test.ts — F144: one line, once; a lost answer keeps it |
| GM-21 | I can't co-sign this one | [P] keep | works (checked) | set by hand | /grootman/[id]/cosign/[shareId] — tests/e2e/grootman-requests.spec.ts, tests/tier1/grootman.test.ts — F144 |
| GM-22 | Co-signed goal progress | [P] keep | partly works | set by hand | /grootman/[id]/cosign/[shareId] — tests/e2e/grootman-requests.spec.ts, tests/tier1/grootman.test.ts — F144: the co-signed goal shows, but the days are the ones from when he shared it; newer days need his own yes |
| GM-23 | "I'm worried about him" (grootman) | [D] keep | not found in code | text search |  |
| GM-24 | Worried flag sent | [D] keep | not found in code | text search |  |
| GM-25 | If he's in danger: hand-off card | [P] changed | not found in code | text search |  |
| GM-26 | After a hand-off: support offer | [P] changed | partly works | set by hand | /grootman/heavy — tests/tier1/grootman-heavy.test.ts, tests/e2e/grootman-heavy.spec.ts — F241: an offer, one press asks the team, "Not now" the same size and never written down. He opens it himself from the man's page or his support page: the hand-off pages that should lead to it (GM-24, GM-25) are the Crisis builder's. The outside line is not set up, and it says so. Needs signal |
| GM-27 | Grootman rules | [P] changed | partly works | set by hand | /grootman/rules — tests/e2e/grootman-rules.spec.ts, tests/tier1/grootman-rules.test.ts, tests/unit/grootman-rules.test.ts — F158: the decided rules, what is not settled, and a versioned "I've read them"; the rest of the rules is OPEN for the operator; needs signal |
| GM-28 | Grootman awards ("most likely to") | [P] changed | works (checked) | set by hand | /grootman/awards — tests/tier1/grootman-awards.test.ts, tests/e2e/grootman-awards.spec.ts — F252: one a month for every grootman, from what his men and other grootmen suggest in private; only he sees it, and he may share it. Where else it may show is open |
| GM-29 | My pay | [P] keep | not found in code | text search |  |
| GM-30 | My support | [P] changed | partly works | set by hand | /grootman/support — tests/e2e/grootman-goodbye.spec.ts — F161: write to the team (seen first), help, a professional, a break; the grootmen's huddle (F203); the outside line is not set up and the page says so; hours for messages wait on the operator |
| GM-48 | Grootman huddle | [D] NEW | partly works | set by hand | /grootman/huddle — tests/e2e/staff-huddle.spec.ts, tests/tier1/staff-huddle.test.ts — F203: the thread, the purpose line, the monthly question with a skip nobody sees; words written with no signal stay in the box and are not queued (keeping them on the phone needs its own yes) |
| GM-31 | What's recorded about me | [P] changed | partly works | set by hand | /grootman/record — tests/e2e/grootman-rules.spec.ts, tests/tier1/grootman-rules.test.ts — F158: what is kept, who can see it, his own log; no team board (Flexes) part; whether MD-21 is the same page is OPEN; needs signal |
| GM-32 | Pairing ended or he asked for another | [P] changed | partly works | set by hand | the notice and /grootman — tests/e2e/grootman-step-back.spec.ts, tests/tier1/grootman-step-back.test.ts, tests/tier1/grootman-match.test.ts — F149, F151: a neutral notice, no reason; their messages stay open as between any two men; no page of its own |
| GM-33 | Paused while a report is reviewed | [P] changed | partly works | set by hand | /grootman — tests/e2e/grootman-pause.spec.ts, tests/tier1/grootman-pause.test.ts — F160: paused while a report about him is open, told both times, a way to write to the team; no "second look" (nothing is decided about him yet) |
| GM-34 | Take a break | [P] keep | works (checked) | set by hand | /grootman/break — tests/e2e/grootman-break.spec.ts, tests/tier1/grootman-break.test.ts — F148: until he comes back, or a day; his men are told; the team sees who has nobody |
| GM-35 | Step back | [P] changed | works (checked) | set by hand | /grootman/step-back — tests/e2e/grootman-step-back.spec.ts, tests/tier1/grootman-step-back.test.ts — F151: one tap, 24 hours to undo (a stand-in); the team sees his men first; each man is told and can ask for another |
| N106 | Goodbye (grootman) | [P] changed | works (checked) | set by hand | /grootman/step-back — tests/e2e/grootman-goodbye.spec.ts, tests/tier1/grootman-rules.test.ts — F161: his own numbers, seen by him only, once he has stepped back; an optional word to the team; the door stays open. No huddles held yet, so none are counted |
| GM-36 | Coordinator home | [P] changed | partly works | set by hand | /admin/grootmen — tests/e2e/grootman-pause.spec.ts, tests/e2e/grootman-support.spec.ts — reports about grootmen first, then men waiting, stepping back, on a break, and the support talks. Not built: applications (GM-37) and training (GM-39), which wait on who may apply (GM-01) |
| GM-37 | Applications queue | [P] keep | not found in code | text search |  |
| GM-38 | Applicant review and decision | [P] keep | not found in code | text search |  |
| GM-39 | Training progress | [P] keep | not found in code | text search |  |
| GM-40 | Match a man with a grootman | [D] changed | works (checked) | set by hand | /admin/grootmen — tests/e2e/grootman-match.spec.ts, tests/tier1/grootman-match.test.ts — F149: an admin picks by hand; free places, language and province shown as facts, never a score; no match note yet |
| GM-41 | Caseloads and waitlist | [D] changed | partly works | set by hand | /admin/grootmen — tests/e2e/grootman-match.spec.ts, tests/tier1/grootman-match.test.ts — F149: the men who wait and since when; places are a fixed 3, not changeable per grootman yet |
| GM-42 | "Ask for another" requests | [D] keep | works (checked) | set by hand | /grootman/ask, /admin/grootmen — tests/e2e/grootman-match.spec.ts, tests/tier1/grootman-match.test.ts — F149: asking for another ends the pairing at once; no reason is asked of anyone |
| GM-43 | Grootman support log | [P] keep | partly works | set by hand | /admin/grootmen/support — tests/e2e/grootman-support.spec.ts, tests/tier1/grootman-support.test.ts — F175: talks, notes about him, the next day, late ones first. A grootman who asked to talk comes first (GM-26, F241); breaks are on the Grootmen page; how many grootmen per coordinator is OPEN |
| GM-44 | Reports about grootmen | [P] changed | partly works | set by hand | /moderate, /admin/grootmen — tests/e2e/grootman-pause.spec.ts, tests/tier1/grootman-pause.test.ts — F160, F162: the pause, reports about grootmen first, and ending the role with a note (or giving it back). No "warn", and nobody reads their messages: who may read them is OPEN |
| GM-45 | Breaks and step-back handovers | [P] keep | partly works | set by hand | /admin/grootmen — tests/e2e/grootman-break.spec.ts, tests/tier1/grootman-break.test.ts — F148, F149, F151: who is on a break or stepping back, and the men that leaves; each man asks for another himself |
| GM-46 | Grootman settings (open values) | [P] changed | partly works | set by hand | /admin/grootmen/settings — tests/e2e/grootman-break.spec.ts, tests/unit/grootman-settings.test.ts — F204: every number, as decided, a stand-in or OPEN, read from where the app reads it; setting one on the page is not built, as each needs the operator's word |

## §8 Professional (pro) journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| PR-01 | Professional notice | [P] changed | works (checked) | set by hand | /expert/notice and in the app after he makes his account — tests/tier1/pro-notice.test.ts, tests/e2e/expert-onboarding.spec.ts — F232: the server takes no details and no paper before he has read the words as they are now; what he typed waits and goes after. Notice, not consent. Wording and lawful basis for the lawyer; how long most of it is kept is open. N42 (F233) comes after it |
| N42 | Professional agreement and ethics | [P] changed | works (checked) | set by hand | /expert/agreement — tests/tier1/pro-agreement.test.ts, tests/e2e/expert-onboarding.spec.ts, tests/e2e/pro-agreement.spec.ts — F233: signed before a person gets his file, not before he types his details (the spec puts it between PR-01 and E1). Words not approved by a lawyer or clinician, and the page says so. Taking notes to his own system is not in the words: it is not built |
| E1 | Professional onboarding (your practice) | [B] keep | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| E2 | Verify credentials | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-02 | Prove it's you: ID, live selfie, reference | [D] keep | not found in code | text search |  |
| /mfa/enrol | Set up your second factor | [B] keep | named in code, no test (unchecked) | route exists | src/routes/mfa/enrol/+page.svelte |
| /mfa | Second-factor sign-in | [B] changed | named in code, no test (unchecked) | route exists | src/routes/mfa/+page.svelte |
| E3 | Verification status | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-03 | More information needed | [P] keep | partly works | set by hand | /expert/check — tests/tier1/verification-answers.test.ts, tests/e2e/expert-check.spec.ts — F195: a person writes what is missing, he reads it, adds it and sends his file again. No message to one checker: a question goes to the team |
| PR-04 | Not verified, and appeal | [P] keep | partly works | set by hand | /expert/check — tests/tier1/verification-answers.test.ts, tests/e2e/expert-check.spec.ts — F195: the reason, one second look read by somebody else, send again, close his account |
| N107 | Professional walk-out (verified welcome) | [P] changed | partly works | set by hand | /expert/welcome — tests/e2e/expert-welcome.spec.ts, tests/tier1/expert-welcome.test.ts — F176: his choice to be shown as new for 30 days (stand-in), then his profile. The "Working with men" module waits for the clinical lead; the page is not opened by itself, it is the first link on his page |
| N49 | Professional profile editor | [P] changed | partly works | set by hand | /expert/profile — tests/e2e/expert-bookings.spec.ts, tests/tier1/experts.test.ts — F167: about, how he works, languages, session types and a preview. Not built: real name and council shown to men, focus areas, in-person area, gender (lawyer) |
| N45 | Availability and on-call rota | [P] changed | not found in code | text search |  |
| N44 | Alert settings | [D] changed | not found in code | text search |  |
| N51 | My pay | [D] changed | not found in code | text search |  |
| E4 | Today (expert dashboard) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| PR-05 | Registration re-check | [D] keep | named in code, no test (unchecked) | text search | src/lib/server/staff-access.ts |
| PR-06 | Status strip and status page | [D] keep | partly works | set by hand | /staff/status — tests/unit/staff-status.test.ts, tests/tier1/staff-status.test.ts, tests/e2e/staff-status.spec.ts — F220: who is on call, alerts, urgent requests, posts, the log, the app's own checks. The line that leads to it is not on the on-call desk (the Crisis builder's page). A change is seen when a page is opened, not while it is open |
| PR-07 | Incoming on-call alert | [D] changed | not found in code | text search |  |
| /expert | On-call queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/expert/+page.svelte |
| PR-08 | Why are you opening this? | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N43 | Ticket detail | [D] keep | not found in code | text search |  |
| PR-09 | Lease reminder and "returned to the queue" | [D] changed | not found in code | text search |  |
| /review | Distress queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/review/+page.svelte |
| PR-10 | Distress item outcome | [D] changed | not found in code | text search |  |
| PR-11 | Worried flag check-in | [D] changed | not found in code | text search |  |
| PR-12 | Ask-first notice status | [D] changed | not found in code | text search |  |
| PR-13 | Care thread (professional side) | [D] changed | not found in code | text search |  |
| PR-14 | Ask him to share his location | [D] keep | not found in code | text search |  |
| PR-15 | Location received | [D] changed | not found in code | text search |  |
| PR-16 | Quiet after a reply | [D] keep | not found in code | text search |  |
| PR-17 | Next-morning follow-ups | [D] keep | not found in code | text search |  |
| PR-18 | Close or hand over | [D] changed | not found in code | text search |  |
| PR-51 | Shift summary | [D] NEW | not found in code | text search |  |
| PR-19 | Practice shift | [D] keep | partly works | set by hand | /expert/practice — tests/unit/pro-practice.test.ts, tests/e2e/pro-practice.spec.ts — F250: receive, claim, say why, first contact, still with him, and a claim that goes back. Made up, nothing kept. Not built: a practice log (who may see it is open), closing a ticket (the real page has no button for it), and practice for a professional who is not checked yet |
| PR-20 | Ask an expert inbox | [D] changed | works (checked) | set by hand | /expert/questions — tests/e2e/ask-expert.spec.ts, tests/tier1/ask-expert.test.ts (chromium, firefox, mobile Safari, 24 Dec 2026) — F95: when each was asked, no words, nothing about the man |
| PR-21 | Answer a question | [D] keep | works (checked) | set by hand | /expert/questions/[id] — tests/e2e/ask-expert.spec.ts, tests/tier1/ask-expert.test.ts (chromium, firefox, mobile Safari, 24 Dec 2026) — F95: opened by his press (counted and logged by the store), answered once; what to do when a question shows danger is not decided (clinician) |
| N46 | Bookings list | [P] changed | partly works | set by hand | /expert/bookings — tests/e2e/expert-bookings.spec.ts, tests/tier1/booking-expert.test.ts — F163: requests, coming up, past; by how they talk; a calendar file per session. No Funded or Waitlisted tag; calendar sync is roadmap |
| PR-22 | Booking request detail | [P] keep | partly works | set by hand | /expert/bookings — tests/e2e/expert-bookings.spec.ts, tests/tier1/booking-expert.test.ts — F163: confirm, or say he can't make it and the man is asked to pick another; the professional can't put forward a time himself |
| PR-23 | Reschedule, cancel or no-show | [P] keep | partly works | set by hand | /expert/bookings — tests/e2e/expert-bookings.spec.ts, tests/tier1/booking-expert.test.ts — F163: a confirmed session can be called off until it starts, and the man is told it is not about him; no no-show mark (pay for one is OPEN) |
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
| PR-31 | Ask for edit history | [D] keep | partly works | set by hand | /expert/edits?post= — tests/tier1/edit-asks.test.ts, tests/e2e/edit-asks.spec.ts — F227: for a post or a reply. Not for a private message (messages keep no earlier versions), and the way in is the post itself, not a care thread (PR-13 is the Crisis builder's) |
| PR-32 | Edit history received | [D] keep | works (checked) | set by hand | /expert/edits/[id] — tests/tier1/edit-asks.test.ts, tests/e2e/edit-asks.spec.ts — F227: 7 days, a stand-in the operator sets |
| PR-33 | Refer out | [D] keep | partly works | set by hand | /expert/referrals, /bookings/pass-on/[id] — tests/tier1/referrals.test.ts, tests/e2e/referrals.spec.ts — F222: to a colleague on MCSA, only after the man says yes, and only his chosen name. Not built: an outside service (the directory is empty until a person has checked one). A man asks for a grootman himself. A lawyer has not signed the consent words |
| PR-34 | My referrals | [D] keep | works (checked) | set by hand | /expert/referrals, /bookings/pass-on/[id] — tests/tier1/referrals.test.ts, tests/e2e/referrals.spec.ts — F222: waiting, said no, told, read, booked, closed. No session time is shown |
| PR-35 | Sponsor-funded sessions | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PR-36 | My lessons | [P] keep | partly works | set by hand | /expert/lessons — tests/tier1/pro-lessons.test.ts, tests/e2e/pro-lessons.spec.ts — F245: his lessons with their state, a new one, and others waiting for a second look. Not built: drafts kept on the phone with no signal (anything new kept on a phone needs the operator's yes), and outline help from a paper (PR-38, proposed) |
| N120 | Lesson authoring: SMART templates | [D] changed | partly works | set by hand | /expert/lessons/[id] — tests/tier1/pro-lessons.test.ts, tests/e2e/pro-lessons.spec.ts — F245: up to three goals a man can start a Plan from, the sensitive switch, sources and his signature. A goal is one line: the app does not fill dates or counts by itself. A sensitive lesson can't go live: the app has no clinician sign-off for lessons |
| PR-37 | Second-expert review | [P] keep | works (checked) | set by hand | /expert/lessons/[id] — tests/tier1/pro-lessons.test.ts, tests/e2e/pro-lessons.spec.ts — F245: any checked professional but the author. Approve, or send back with a note; the yes is only for the words he read |
| PR-38 | Course outline drafting help | [P] changed | partly works | set by hand | /expert/lessons/from-paper — tests/unit/paper-outline.test.ts, tests/e2e/paper-outline.spec.ts — F249: he pastes the words; headings, common words and a theme by fixed rules, then a draft, only if he holds the rights. A PDF can't be uploaded: reading one needs a new dependency (operator) |
| PR-39 | Host a live talk (Indaba) | [P] keep | works (checked) | set by hand | /expert/talks, /admin/talks — tests/tier1/pro-talks.test.ts, tests/e2e/pro-talks.spec.ts — F246: offered, sent back or given a time and a link by an admin, shown to men under Events, called off with a reason. The app does not carry the talk itself: men join on the page the admin links to. No recording is kept in the app |
| PR-40 | Rally moments and pinned resources | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N48 | Supervision | [P] keep | not found in code | text search |  |
| PR-53 | Pro huddle | [D] NEW | partly works | set by hand | /expert/huddle — tests/tier1/staff-huddle.test.ts — F203: as GM-48, for checked professionals; the outside line is not set up and it says so; words written with no signal stay in the box and are not queued (keeping them on the phone needs its own yes) |
| PR-41 | What the system watches | [-] MERGED into MD-21 | removed or merged | list disposition | MERGED into MD-21 |
| PR-42 | My record | [D] changed | partly works | set by hand | /staff/record — tests/e2e/staff-record.spec.ts, tests/tier1/staff-record.test.ts — F164, F165: his own entries in plain words, the reason he gave, when his reading was stopped, and a link to what the system watches; no notice acknowledgements, no Flexes |
| PR-43 | Exposure and breaks | [D] keep | partly works | set by hand | /expert/breaks — tests/tier1/expert-breaks.test.ts, tests/e2e/expert-breaks.spec.ts — F209: his own day, on call since, and a break that keeps him on call. The number at which a break is offered is not set (clinical lead) |
| PR-44 | Awards and ratings (professional view) | [P] changed | partly works | set by hand | /expert/thanks, /admin/thanks — tests/tier1/staff-thanks.test.ts, tests/e2e/staff-thanks.spec.ts — F247: thanks and awards from the team, his own month and fullest month for him alone, and where ratings go. Not built: a quality check-in from staff and the line below which he can't go on (not decided) |
| N50 | CPD course | [D] changed | not found in code | text search |  |
| PR-45 | Pause or step back | [P] changed | partly works | set by hand | /expert/pause, /staff/goodbye — tests/e2e/expert-bookings.spec.ts, tests/tier1/booking-expert.test.ts, tests/e2e/staff-goodbye.spec.ts — F166, F190: the pause, coming back, and stepping back for good with an undo window. A ticket he holds is not handed over at once: it goes back when its time runs out (the Crisis builder's) |
| PR-46 | Hand over open work | [P] keep | partly works | set by hand | /expert/handover — tests/e2e/expert-handover.spec.ts, tests/tier1/expert-handover.test.ts — F182: sessions only. Several men are told at once and a colleague can be named; the man books, or not. No handover note. Tickets go back from the desk; care conversations are the Crisis builder's; questions stay with the one he asked |
| N105 | Goodbye (professional) | [P] changed | partly works | set by hand | /staff/goodbye — tests/e2e/staff-goodbye.spec.ts, tests/tier1/staff-step-back.test.ts — F190: thanks, sessions held and men helped, for him only. No letter of appreciation, and hours on call are not kept, so they are not shown |
| PR-47 | Suspended, lapsed or removed | [P] keep | partly works | set by hand | /staff/ended — tests/e2e/role-removal.spec.ts, tests/tier1/role-removal.test.ts — F183, F189: removed, why, what it changes, and a second look by an admin who did not decide it. Suspended, lapsed and below a rating threshold are not built: nobody has decided what happens then |
| PR-54 | A report about you | [P] NEW | partly works | set by hand | /expert/reports, /moderate/report/[id], /ask-expert/report — tests/tier1/report-account.test.ts, tests/e2e/report-account.spec.ts — F218: a moderator asks for his side, he answers once, both are read before a decision. Not built: the verified-mark line (operator decides), a second look at the decision itself, a second person who decides |

## §9 Moderators

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N61 | Moderator onboarding and training [D/P] | [-] changed | not found in code | text search |  |
| MD-26 | Join by invite link | [D] NEW | partly works | set by hand | /staff/join/[code], /admin/invites — tests/tier1/staff-invites.test.ts, tests/e2e/staff-invites.spec.ts — F219: works once, for 7 days (stand-in); a second admin still agrees. Not built: two kinds of moderator (staff and room), the app has one |
| MD-01 | Staff notice (read and acknowledge) | [P] changed | partly works | set by hand | /staff/notice — tests/e2e/staff-notice.spec.ts, tests/tier1/staff-notice.test.ts — F180: read once and again when the words change, with the hash of the words; never a yes and closes nothing. It is a link on the shift page and in My record; the invite path that would open it by itself (MD-26) is not built. Wording for the lawyer; how long things are kept is open |
| MD-02 | Optional staff consents | [P] changed | partly works | set by hand | /staff/choices, /admin/pilot — tests/tier1/staff-choices.test.ts, tests/unit/staff-choices.test.ts, tests/e2e/staff-choices.spec.ts — F223: one choice, being asked about the pilot. "Join Flexes" waits for the team board (X-41), which is not built. No queue when there is no signal: a staff page needs signal. A lawyer has not signed the words |
| MD-03 | Shift hub (Today) | [P] changed | partly works | set by hand | /staff/shift — tests/e2e/staff-shift.spec.ts, tests/tier1/shifts.test.ts — F168: counts, who is on, is a professional on call, start and end, earlier notes. Not built: exposure budget (N58), appeals count, next-shift words, support line (operator), weekly thank-you |
| D1 | Room health | [B] keep | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MD-04 | Room rules, pins and auto-rules | [D] changed | partly works | set by hand | /moderate (Rooms you hold) — tests/tier1/held-posts.test.ts, tests/e2e/held-posts.spec.ts — F196: rules, pins and two fixed auto-rules (web links, listed phrases). New accounts and near-copies wait for the moderation lead's numbers; no reorder or preview |
| MD-05 | Pinned posts manager | [-] MERGED into MD-04 | removed or merged | list disposition | MERGED into MD-04 |
| MD-06 | Room auto-rules | [-] MERGED into MD-04 | removed or merged | list disposition | MERGED into MD-04 |
| MD-07 | Held posts (approve or remove) | [D] changed | partly works | set by hand | /moderate/held — tests/tier1/held-posts.test.ts, tests/e2e/held-posts.spec.ts — F196: let it through or remove it with a rule, a notice and a second look. No anger or harm-at-home queue, no lock while another moderator reads |
| MD-27 | Spam burst: hold all | [D] NEW | works (checked) | set by hand | /moderate/burst — tests/tier1/spam-burst.test.ts, tests/e2e/spam-burst.spec.ts — F207: found by a fixed count, held with one press, removed with one rule. The numbers are stand-ins; the moderation lead sets them |
| N60 | Room requests approval | [P] changed | works (checked) | set by hand | /moderate (Fireside requests) — tests/tier1/firesides-community.test.ts, tests/e2e/screens-firesides.spec.ts — F216: approve with a named moderator, ask for changes, or decline, always with a note he reads. With no moderator free it stays in the queue |
| D2 | Moderator queue (mock-up) | [-] MERGED into /moderate | removed or merged | list disposition | MERGED into /moderate |
| /moderate | Reports queue | [B] changed | named in code, no test (unchecked) | route exists | src/routes/moderate/+page.svelte |
| MD-08 | Report detail | [D] changed | partly works | set by hand | /moderate/report/[id] — tests/e2e/report-detail.spec.ts, tests/tier1/report-detail.test.ts — F169: the post in its thread, the room's rules, earlier decisions. He decides on the reports page. Not built: member actions (MD-10), claiming a report |
| MD-09 | Decision sheet (keep or remove, with reason) | [D] changed | partly works | set by hand | /moderate — tests/e2e/reports.spec.ts, tests/tier1/reports.test.ts, tests/tier1/notices.test.ts — Keep or remove, the rule he reads, a note that is always asked for, the notice and the second look. F193: he reads the man's notice before he sends it. F215: pressing with no signal keeps his note; what he typed is not kept |
| MD-10 | Member actions panel [D/P] | [-] keep | partly works | set by hand | /moderate/report/[id], /moderate/bans, /banned — tests/tier1/notices.test.ts, tests/e2e/report-detail.spec.ts, tests/tier1/bans.test.ts, tests/e2e/ban.spec.ts — F194: what he was told before, warn, pause in this room, and remove on the reports page. F200: a ban is asked for and one admin decides. Not here: opening it from a member's handle; reasons and length of a ban are the moderation lead's |
| MD-11 | Timeout sheet | [D] changed | partly works | set by hand | /moderate, /moderate/report/[id] — tests/e2e/notices.spec.ts, tests/e2e/report-detail.spec.ts, tests/tier1/notices.test.ts — One room, a length, the reason he reads. F194: with a removal, or on its own while the post stays up. Only from a report, never from a man's name. The lengths wait for the moderation lead |
| MD-12 | Rally requests | [D] changed | partly works | set by hand | /moderate — tests/e2e/rally.spec.ts — The request, his private yes first, words open or stickers only, words in review. No quiet check on him, and no opening by itself when no moderator is on shift (the wait is not decided) |
| MD-28 | Live talk moderation | [P] NEW | blocked on a decision | set by hand | Blocked: live talks happen on an outside page (PR-39), so there are no questions in the app to moderate until the app hosts talks itself |
| MD-13 | Next-shift review of auto-opened words | [D] keep | not found in code | text search |  |
| MD-14 | Worried-flag marker (staff view) | [D] keep | not found in code | text search |  |
| MD-15 | Edit history (staff only) | [D] keep | partly works | set by hand | /moderate/report/[id] — tests/e2e/report-detail.spec.ts, tests/tier1/report-detail.test.ts — F169: earlier versions with their times. Sending them is MD-16 (F227). How long they are kept is not decided |
| MD-16 | Send edit history to a professional | [D] changed | works (checked) | set by hand | /moderate/edits, /moderate/edits/[id] — tests/tier1/edit-asks.test.ts, tests/e2e/edit-asks.spec.ts — F227: he reads exactly what would be sent, gives a reason, and sends or says no |
| N56 | Appeals queue ("Ask for a second look") | [D] changed | works (checked) | set by hand | /moderate (Second looks) — tests/e2e/notices.spec.ts, tests/tier1/notices.test.ts (22 Dec 2026) — never the moderator who decided; support line for a changed call waits for MD-03 |
| N57 | QA second review | [D] changed | works (checked) | set by hand | /staff/look-again — tests/tier1/look-again.test.ts, tests/e2e/look-again.spec.ts — F228: blind, newest first, 3 a week each (a stand-in: the sample size is open). Posts and replies only. Private to the first moderator; no score |
| D3 | Escalation | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N55 | Statutory report | [D] changed | not found in code | text search |  |
| MD-17 | Request-abuse queue ("Something feels off") | [P] keep | not found in code | text search |  |
| N58 | Shift wellbeing: exposure counter, break prompt, end-of-shift check-in | [D] changed | not found in code | text search |  |
| MD-18 | Shift handover | [P] changed | partly works | set by hand | /staff/shift — tests/e2e/staff-shift.spec.ts, tests/tier1/shifts.test.ts — F168: the note, on the same page. Nothing is claimed by one moderator today, so nothing is released; an offline note is not queued |
| N59 | Moderators' room (private peer space) | [D] changed | partly works | set by hand | /moderate/huddle — tests/e2e/staff-huddle.spec.ts, tests/tier1/staff-huddle.test.ts — F203: the thread and the monthly question; pinned guidance and supervision times are not built; words written with no signal stay in the box and are not queued (keeping them on the phone needs its own yes) |
| MD-19 | Policy library and runbook | [P] keep | partly works | set by hand | /staff/guide — tests/e2e/staff-shift.spec.ts, tests/unit/moderator-guide.test.ts — F170: house rules, what a man reads, the draft guidance, search. Needs signal; safe-messaging guidance waits for the clinician |
| MD-20 | Practice shift | [P] keep | partly works | set by hand | /staff/practice — tests/e2e/staff-shift.spec.ts, tests/unit/moderator-guide.test.ts — F170: six made-up reports, never stored. The spec asks for a practice log of its own: not built |
| MD-21 | What the system watches you for | [P] changed | partly works | set by hand | /staff/watch — tests/e2e/staff-record.spec.ts, tests/unit/staff-watch.test.ts — F165: every check in words, with the numbers in use; needs signal (no saved copy), and grootmen have their own page (GM-31) |
| MD-22 | My record | [P] changed | partly works | set by hand | /staff/record — tests/e2e/staff-record.spec.ts, tests/tier1/staff-record.test.ts — F164, F165: his own entries in plain words, the reason he gave, when his reading was stopped, and a link to what the system watches; no notice acknowledgements, no Flexes |
| MD-23 | Moderation log (audit trail view) | [P] keep | partly works | set by hand | /moderate/decisions — tests/tier1/notices.test.ts, tests/e2e/moderate-decisions.spec.ts, tests/tier1/gh-harvest-adversarial.test.ts — F179: every decided report by room: what, who, when, the note, the pause and the second look. Read from the reports themselves, not the hash-chained log the spec names, because that log never holds a note. Rally words have their own page |
| MD-24 | Moderator alert settings | [P] changed | not found in code | text search |  |
| MD-25 | Access paused or removed | [P] keep | partly works | set by hand | /staff/ended — tests/e2e/role-removal.spec.ts, tests/tier1/role-removal.test.ts — F183: the role ended, and why. A pause of a moderator's access is not built, and he can't open his old staff record (open) |
| N106 | Goodbye (moderator) | [P] changed | partly works | set by hand | /staff/goodbye — tests/e2e/staff-goodbye.spec.ts, tests/tier1/staff-step-back.test.ts — F190: one tap, an undo window, then thanks and his own numbers, for him only. Supervision for 30 days and the outside support line need a decision and a number checked by a person |

## §10 Admin, partners, sponsors and research

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N62 | Admin cockpit | [D] changed | partly works | set by hand | /admin — tests/tier1/admin-cockpit.test.ts, tests/e2e/admin-cockpit.spec.ts — F234: what waits comes first with its count, then every tool that works, and today's status line. Incidents (F237) and planned shifts somebody can't do (F238) are counted. Data requests are counted (F239). Not built: published response hours, partners and the research console; no separate admin app; the 15-minute idle limit is the sign-in builder's |
| N72 | Staff and roles | [P] keep | partly works | set by hand | /admin/access — tests/e2e/role-removal.spec.ts, tests/tier1/role-removal.test.ts — F183: the staff list and taking a role away. A role is given on /admin/approvals by two admins (F188). F219: a moderator is invited by link; other roles are not |
| AD-01 | Role permissions matrix | [P] changed | partly works | set by hand | /admin/roles — tests/e2e/admin-roles.spec.ts, tests/tier1/staff-doors.test.ts — F187: what each role can see, held to the app by a test that opens every staff page as every role. Read only: changing who may open what is a change to the app. No cached copy with no signal |
| AD-02 | Two-person approvals | [P] keep | partly works | set by hand | /admin/approvals — tests/tier1/approvals.test.ts, tests/e2e/admin-approvals.spec.ts — F188: a moderator or admin role, and the name behind a mark in the log, need a yes from a different admin; the database refuses the asker's own yes. Bulk exports and key operations still need one admin |
| AD-03 | Access review (join, move, leave) | [P] keep | partly works | set by hand | /admin/access — tests/e2e/admin-access.spec.ts, tests/tier1/staff-access.test.ts — F171: every staff role, last use, second step, and a line when a role is not used. F183: one admin can take a role away, with a reason |
| AD-04 | Break-glass record | [P] changed | partly works | set by hand | /admin/break-glass — tests/tier1/break-glass.test.ts, tests/e2e/break-glass.spec.ts — F192: an admin's visits to the distress queue with his typed reason, reads during a lockdown, told to the other admins, looked at by a different one. No sealed emergency account (not designed), and there is no clinical lead account to tell |
| /verify | Verify professionals | [B] changed | named in code, no test (unchecked) | route exists | src/routes/verify/+page.svelte |
| AD-05 | Credential re-check queue | [P] keep | partly works | set by hand | /admin/access — tests/e2e/admin-access.spec.ts, tests/tier1/staff-access.test.ts — F171: due every six months, the number shown with a logged reason, the result kept. What follows a bad result is the operator's to decide |
| N112 | Professional ratings oversight | [D] changed | partly works | set by hand | /admin/sessions — tests/tier1/booking-followups.test.ts — F21: ratings and thanks per professional, in full groups of ten, admins only. No alert: the line below which he cannot go on is not decided |
| AD-06 | Grootman coordination | [-] MERGED into GM-36 | removed or merged | list disposition | MERGED into GM-36 |
| AD-07 | Audit log viewer | [P] keep | partly works | set by hand | /admin/log — tests/e2e/admin-log.spec.ts, tests/tier1/log-viewer.test.ts — F177: staff and system entries, by kind, role and day, with a reason to open it. Men's own entries are left out. The name behind a mark needs two admins (AD-02, F188) |
| N73 | Audit chain verify [B tool; P screen] | [-] keep | works (checked) | set by hand | /admin/chain — tests/e2e/admin-chain.spec.ts, tests/tier1/chain-check.test.ts — an admin presses Check the chain: intact or broken, how many entries, when; anyone else is refused by the server |
| AD-18 | Decryption monitor | [P] NEW | named in code and tests (unchecked) | text search | src/lib/server/decrypt-guard.ts, src/routes/admin/decrypt/+page.server.ts, tests/e2e/admin-decrypt.spec.ts |
| N63 | Incident doc | [D] keep | works (checked) | set by hand | /admin/incidents — tests/tier1/incidents.test.ts, tests/e2e/incidents.spec.ts — F237: open, steps with times, who leads and who mends, men's data touched or not, closed only with what stops it now. Opened by a person; the monitor does not open one by itself. If men's data may be touched it can not close before the breach steps are done (F240) |
| N64 | Breach flow | [D] keep | partly works | set by hand | /admin/incidents/breach — tests/tier1/breach.test.ts, tests/e2e/incidents.spec.ts — F240: the time since we knew, what the monitor put aside, what was touched, a person's decision, two drafts to copy, when the Regulator and the men were told, or why not yet. It sends nothing. The procedure and every word wait for the lawyer, the men's words for a clinician too. Not built: closing the monitor's own pack from here |
| N65 | Rights requests | [D] changed | partly works | set by hand | /admin/rights — tests/tier1/rights-requests.test.ts, tests/e2e/rights-requests.spec.ts — F239: written down with the day it reached us, days left, steps, how it ended, counts by year. It never deletes or hands out data: the man does that himself, signed in. The deadline and what to do for a man who can't sign in wait for the lawyer. Not built: the progress of a deletion across the stores, and the second step and undo window (Δ199) |
| N69 | Transparency report builder | [D] changed | partly works | set by hand | /admin/transparency — tests/tier1/transparency.test.ts, tests/e2e/transparency.spec.ts — F230: build, check, send, a second admin agrees. Publishing (N78) waits for the operator: the public, or funders only? Sending and agreeing are proved against the database, not yet by pressing the buttons in a browser |
| AD-08 | Verified numbers list [P screen; D rule] | [-] changed | not found in code | text search |  |
| AD-09 | Record a dial check | [P] changed | not found in code | text search |  |
| AD-19 | Dial-check audit sample | [P] NEW | not found in code | text search |  |
| N71 | Clinical rules status [B banner; P screen] | [-] keep | works (checked) | set by hand | /admin/clinical — tests/unit/clinical-status.test.ts, tests/e2e/clinical-status.spec.ts — F229: 22 sets, none signed. Admins only: there is no clinical lead role yet. Stopping real use while rules are unsigned is a proposal, not built |
| N70 | Content management | [P] changed | partly works | set by hand | /admin/lessons, /admin/talks, /admin/events — tests/e2e/pro-lessons.spec.ts, tests/e2e/pro-talks.spec.ts — Lessons, live talks and events each have their own page. Not built: men's own stories (a consent record and a clinician's look are needed first), directory entries (a person must verify them), one page for all |
| AD-10 | Content and course sign-off [D rule; P screen] | [-] changed | partly works | set by hand | /admin/lessons — tests/tier1/pro-lessons.test.ts, tests/e2e/pro-lessons.spec.ts — F245, F251: an admin publishes or sends back after the second look, partners' lessons too. Not built: N70's other content, and the review of award names |
| AD-11 | Man Power catalogue | [-] REMOVED | removed or merged | list disposition | REMOVED |
| AD-12 | Man Power code issuance | [-] REMOVED | removed or merged | list disposition | REMOVED |
| AD-13 | Man Power earn rules [D rules] | [-] changed | works (checked) | set by hand | /admin/man-power — tests/e2e/admin-settings.spec.ts, tests/unit/app-settings.test.ts — F213: to read only, from the settings the app pays out by |
| AD-14 | Config | [P] changed | partly works | set by hand | /admin/settings — tests/e2e/admin-settings.spec.ts, tests/unit/app-settings.test.ts — F213: every number, and whether it is decided, a stand-in or open. Changing one here is not built |
| N67 | System health [B monitors; D views] | [-] keep | partly works | set by hand | /admin/health — tests/tier1/system-health.test.ts, tests/e2e/admin-health.spec.ts — F225: what the checks found, the help card on phones for 7 days, the log, and what was left out when busy. Not built: outage by province (men would have to opt in) and what waits on phones (the server cannot see it). A problem cannot be closed from the page |
| N66 | Roster and staffing | [D] changed | partly works | set by hand | /admin/rota, /staff/rota — tests/tier1/rota.test.ts, tests/e2e/rota.spec.ts — F238: plan shifts, the hours nobody covers, his own yes or no. How many each hour needs is a stand-in (one on call, one backup). Not built: a forecast, the cap on open cases and the limit for moderators (clinical lead), and a planned shift does not put anybody on call by itself. Power cuts: AD-15 (F243) |
| AD-15 | Load-shedding plan [D design; R build] | [-] keep | partly works | set by hand | /admin/power-cuts — tests/tier1/power-cuts.test.ts, tests/e2e/power-cuts.spec.ts — F243: an admin types in the cuts, sees who is on duty then and where a backup is short; staff see it on their own shift. No schedule source (it may cost money: the operator decides). Not built: saving things ahead on phones, and the note to men (X-10), which needs the area a man picks |
| AD-16 | Demo and hallway-test controls | [D] changed | partly works | set by hand | /admin/demo — tests/tier1/demo-controls.test.ts, tests/unit/demo-paths.test.ts, tests/e2e/demo-controls.spec.ts — F244: demo state, made-up accounts by role, seven paths (a proposal: the operator has not chosen the screens) and how each walk went. Not built: a demo label on a help request (Crisis builder, needs-crisis.md). Fresh data is made on the demo computer, never from the web |
| CP-01 | Partner verification review [D role; R screen] | [-] keep | not found in code | text search |  |
| CP-02 | Partner listing editor | [P] changed | not found in code | text search |  |
| N123 | Partner onboarding and verification | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research |
| CP-03 | Partner agreement | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research |
| CP-04 | Partner webinar submission | [D] keep | partly works | set by hand | /admin/lessons/partner — tests/tier1/pro-lessons.test.ts, tests/e2e/pro-lessons.spec.ts — F251: an admin types it in for the partner, a professional says yes, an admin publishes; men see "Not a health professional". Not built: the partner's own sign-in (CP-05), and a file or link to a recording |
| CP-05 | Partner dashboard | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research |
| SP-01 | Sponsor sign-in | [P] keep | not found in code | text search |  |
| SP-02 | Sponsor contract and pool setup | [P] keep | not found in code | text search |  |
| N75 | Sponsor dashboard (Tier 1) | [D] changed | not found in code | text search |  |
| SP-03 | Sponsor codes [D codes; P screen] | [-] keep | partly works | set by hand | /admin/sponsors, /settings/sponsor-code — tests/tier1/sponsor-codes.test.ts, tests/e2e/sponsor-code.spec.ts — F65: an admin issues codes and takes them back; how many men joined shows from ten, in tens. Bookings do not use a sponsor's sessions yet, and a sponsor has no sign-in |
| SP-04 | Session pool counts | [D] changed | not found in code | text search |  |
| SP-05 | Group-total report download | [P] changed | not found in code | text search |  |
| SP-06 | General pool (CSR and grants) [D pool; P screen] | [-] keep | blocked on a decision | set by hand | No booking uses a pool yet, and the size of a man's set of sessions is open (clinical lead). A count nothing feeds would only look finished |
| AD-17 | Brother's fund requests | [D] NEW | works (checked) | set by hand | /admin/fund — tests/e2e/brothers-fund.spec.ts, tests/tier1/brothers-fund.test.ts (22 Dec 2026) — F15: balance typed in by staff, one answer per request. Criteria for choosing are an open operator decision |
| RS-01 | Research console home | [D] changed | not found in code | text search |  |
| RS-02 | Study register and ethics gate | [D] changed | not found in code | text search |  |
| RS-03 | Synthetic twin workspace | [D] changed | not found in code | text search |  |
| RS-08 | Coding workspace (codebook suggestions) | [R] NEW | roadmap, not in scope now | list tag [R] |  |
| RS-04 | Run on real data and disclosure check [D design; R real data] | [-] changed | not found in code | text search |  |
| N68 | Data releases | [D] changed | not found in code | text search |  |
| N78 | Public release register and transparency report | [D] changed | blocked on a decision | set by hand | The report is built up to ready (N69). Whether everybody or only funders may read it is an open operator question |
| N74 | Open indicators (Tier 0) | [D] changed | not found in code | text search |  |
| N77 | Methodology and disclosure policy | [D] keep | works (checked) | set by hand | /numbers — tests/tier1/numbers-page.test.ts, tests/e2e/numbers.spec.ts — F242: open to anyone, signed in or not. Every number is read from what the app works with. The page that should lead to it (N74) is not built, so About MCSA links it. The rules wait for a lawyer and a clinician |
| RS-05 | Consent tiers overview | [P] keep | not found in code | text search |  |
| RS-06 | Research ID custodian [D separation; P screen] | [-] keep | not found in code | text search |  |
| RS-07 | R9 sub-study governance | [D] changed | not found in code | text search |  |
| N76 | Research request (Tier 2) | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): admin, partners, research; never an export of rows |

## §11 Screens and states that cut across every journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| X-01 | Help route on every screen | [B] keep | works (checked) | set by hand | every screen — tests/e2e/crisis-path.spec.ts, tests/e2e/help-first.spec.ts (chromium, 22 Dec 2026) — the help route is first in focus order and within three taps |
| X-02 | Back control | [B] keep | partly works | set by hand | the phone app, /wins/new, /shoutouts/new, /posts/[id] — tests/e2e/kept-words.spec.ts, tests/e2e/post-offline.spec.ts (chromium, 25 Dec 2026) — F124, F126: an unfinished post, journal words, a win, a shoutout line, a reply and a report note are kept on his phone and put back. Not kept, on purpose: a question to a professional (health information) and an edit (its time window closes). A rally request and a crew charter have no free text |
| X-03 | Status line | [D] keep | partly works | set by hand | the line above the tabs — tests/e2e/waiting.spec.ts (chromium, 22 Dec 2026) — says what waits and links to it; no "up to date" claim |
| N79 | Offline, queued, not sent | [D] changed | works (checked) | set by hand | /settings/waiting — tests/e2e/waiting.spec.ts (chromium, 22 Dec 2026) — F43: what waits on this phone, Send now, Take it back |
| X-04 | Encrypted offline queue and sync | [D] changed | partly works | set by hand | tests/e2e/offline-queue.spec.ts, tests/e2e/post-offline.spec.ts, tests/tier1/offline-queue.test.ts — Check-ins, consent and posts wait on the phone, encrypted, and go once; log-out wipes them. Private messages, reactions and reports are not kept to send later |
| N80 | Needs signal | [D] keep | partly works | set by hand | every form but the Crisis builder's nine pages — tests/e2e/needs-signal.spec.ts, tests/unit/form-sends.test.ts — F215: he stays on the page, his words stay, and he is told. Left: sign-in, the second step, recovery, the distress queue and a professional's help desk |
| X-05 | Connected but nothing gets through ("lie-fi") | [P] keep | partly works | set by hand | the shared waiting state — tests/e2e/stuck-connection.spec.ts, tests/e2e/firesides.spec.ts — F211: said after five seconds, the page gives up by itself, one press tries again. Pages with their own waiting line do not have it yet |
| X-06 | Cold open with no signal [D fix] | [-] changed | partly works | set by hand | tests/e2e/offline-cold-open.spec.ts — Every member screen opens as the app with no signal, and the help card stays the fallback. His last-seen rooms and profile are not kept on the phone |
| X-07 | Phone mode indicator | [D] keep | works (checked) | set by hand | the line above the tabs — tests/e2e/phone-mode.spec.ts, tests/e2e/look-modes.spec.ts (chromium, 22 Dec 2026) — his mode, or "Your mix" |
| X-08 | Low-battery offer | [D] keep | works (checked) | set by hand | the low-battery bar — tests/e2e/phone-mode.spec.ts (chromium, 22 Dec 2026) — the same offer as ST-03 |
| X-09 | Dead-zone forecast and "get ready" [D forecast; P prefetch] | [-] keep | partly works | set by hand | /settings/dead-zone — tests/e2e/dead-zone.spec.ts, tests/unit/dead-zone.test.ts — F66: the forecast works and he can switch it off. Nothing is saved ahead, by the operator's decision of 23 Dec (Forecast only) |
| X-10 | Power cut (load-shedding) state [D design; R build] | [-] changed | partly works | set by hand | /settings/area, /better-man, /api/power-cuts — tests/tier1/power-cuts.test.ts, tests/e2e/power-cut-note.spec.ts — F248: a man who picked his province reads about a cut there in the next two days, with where we heard it. An admin types the cuts in: no schedule source is chosen. Not on Home yet, and nothing is saved ahead (operator, 23 Dec: Forecast only) |
| N81 | Busy page (server under strain) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N82 | Update available | [P] keep | works (checked) | set by hand | every page, /system/update-available — tests/e2e/app-notice.spec.ts (22 Dec 2026) — F24: the bar shows only on a page older than the version the phone holds. No separate refresh-failed message: with no signal the kept copy opens |
| N83 | Storage cleared by the phone | [P] keep | works (checked) | set by hand | every page, /system/storage-cleared — tests/e2e/app-notice.spec.ts (22 Dec 2026) — F24: help is saved again first. Lost unsent items are described, not listed one by one; a phone that clears everything at once cannot be told |
| X-11 | Edited on two phones | [R] keep | not started (set by hand) | set by hand | back in the build by the operator, 23 Dec 2026 (was roadmap): shared state; no new library |
| X-32 | Install to home screen | [-] MERGED into ON-01 | removed or merged | list disposition | MERGED into ON-01 |
| N6 | Session expired or signed out elsewhere | [P] changed | works (checked) | set by hand | /session-expired — tests/e2e/signed-out.spec.ts (chromium, 25 Dec 2026), tests/e2e/onboarding-batch-04-part3.spec.ts — F123, F154: every page that finds nobody signed in links here with the same words for everybody, and this page says "if you were signed in", so another man on the phone learns nothing. It cannot tell a time-out from a sign-out elsewhere, so it names both. Sign-in does not take him back to the page he was on yet (needs-crisis); the home screen shows its usual sign-in, without these words |
| X-12 | Staff idle sign-out | [D] keep | not found in code | text search |  |
| +error | Something went wrong | [B] keep | named in code, no test (unchecked) | route exists | src/routes/+error.svelte |
| X-13 | Notification permission prompt | [P] keep | not found in code | text search |  |
| X-14 | Lock-screen notification text | [D] changed | not found in code | text search |  |
| X-15 | Page not found (404) | [P] keep | works (checked) | set by hand | any address that is not there — tests/e2e/not-found.spec.ts (22 Dec 2026) — F39: says so in plain words and leads home or to help, with scripts off too |
| N84 | Maintenance | [P] keep | partly works | set by hand | /system/update-available, storage-cleared, maintenance — tests/e2e/system-batch-20-part1.spec.ts (chromium pass 19 Dec 2026, production build) — pages work; nothing detects the condition yet |
| N85 | Empty states for every list [B some; D all] | [-] keep | works (checked) | set by hand | 27 lists a man has — tests/e2e/empty-states.spec.ts — F214: each says in words that it is empty and gives him somewhere to go. Staff lists have tests of their own |
| X-16 | Language switcher and its effects [B/D] | [-] changed | works (checked) | set by hand | the first page and Settings — tests/e2e/languages.spec.ts, tests/e2e/settings-batch-11-part1.spec.ts — five languages, the unfinished ones marked "· EN"; what is missing shows in English. Only five strings exist in another language, none signed by a native speaker |
| X-17 | Read-aloud control | [D] keep | partly works | set by hand | src/lib/look/ReadAloud.svelte — tests/e2e/read-aloud.spec.ts, tests/unit/read-aloud.test.ts — F146: play, pause, carry on, stop and speed on eight pages, with the phone's own voice only; the voice itself was stood in for, no real phone heard yet. English only. The journal and the spare keys have read and stop, no pause |
| X-18 | Voice input and first-use notice [D voice; P notice] | [-] changed | not found in code | text search |  |
| X-19 | Accessibility baseline [B/D] | [-] changed | not found in code | text search |  |
| X-33 | Offline placeholder art | [D] keep | works (checked) | set by hand | every face, in the service worker — tests/e2e/offline-cold-open.spec.ts — a plain circle stands in for a face that is not saved, and is never kept in its place, so the real one still comes. Photographs keep their plain tone |
| X-20 | Notification badge (batched) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-21 | Toasts and confirmations | [D] changed | partly works | set by hand | src/lib/look/kit/Toaster.svelte — tests/e2e/toast-undo.spec.ts, tests/e2e/challenges.spec.ts — F217, F221: Undo on a post (saved, replies, counts), on where a shoutout shows and on the side he picks in a challenge. Muting keeps its own button on the same screen. Not checked against every action in the app |
| X-22 | "Did that help?" sheet | [D] changed | partly works | set by hand | after a tool, a course, a Fireside and a crew huddle — tests/e2e/tools.spec.ts, tests/e2e/courses.spec.ts, tests/e2e/fireside-weekly.spec.ts, tests/e2e/crew-huddles.spec.ts — one answer set everywhere. The answers after a tool and a course are kept, on his phone only; nothing is counted together yet (the research switch), and the day-after question for a Net call is not built |
| X-25 | Consent receipt | [P] keep | not found in code | text search |  |
| X-36 | Role consents (staff) | [D] NEW | partly works | set by hand | /staff/choices, /admin/pilot — tests/tier1/staff-choices.test.ts, tests/unit/staff-choices.test.ts, tests/e2e/staff-choices.spec.ts — F223: the same page for professionals, moderators and admins. Not for grootmen yet, and not forced as a step after screening |
| X-37 | Make it work for me (staff customisation) | [D] NEW | partly works | set by hand | /staff/comfort — tests/e2e/access-no-code.spec.ts — F224: reading and hearing settings, phone alerts, his desk. Language: staff pages are in English only. Not for grootmen yet |
| X-38 | Applicant waiting room | [D] NEW | partly works | set by hand | /expert/check — tests/e2e/expert-check.spec.ts, tests/e2e/applicant-wall.spec.ts — F235: glad to have him, which check, what happens next, the tour, about MCSA. Not built: the wall read-only (X-40), a last known status with no signal, and "refer a pro" (the list does not say which screen) |
| X-39 | Demo tour (applicants) | [D] NEW | works (checked) | set by hand | /expert/tour — tests/e2e/expert-check.spec.ts, tests/unit/applicant-tour.test.ts — F235: five stops, made-up posts under DEMO DATA, leave at any stop |
| X-40 | Public Majita wall (read-only, applicants) | [D] NEW | not found in code | text search |  |
| X-41 | Flexes (team board, opt-in) | [D] NEW | not found in code | text search |  |
| X-42 | Cross-role huddle | [D] NEW | partly works | set by hand | /staff/huddle — tests/e2e/staff-huddle.spec.ts, tests/tier1/staff-huddle.test.ts — F203: one huddle for all three; the outside line is not set up and it says so; words written with no signal stay in the box and are not queued (keeping them on the phone needs its own yes) |
| X-26 | "Not an emergency service" notice [P app; D website] | [-] changed | not found in code | text search |  |
| X-27 | Who runs this app [D fix] | [-] keep | works (checked) | set by hand | /settings/about — tests/e2e/who-runs-it.spec.ts — F210: a (Pty) Ltd, name and number left out until known, "NPC" nowhere |
| X-28 | DEMO DATA badge and synthetic-data banner | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-29 | Demo crisis ticket label | [D] keep | not found in code | text search |  |
| X-30 | Practice marker (staff) | [P] keep | works (checked) | set by hand | /staff/practice, /expert/practice — tests/e2e/pro-practice.spec.ts, tests/unit/moderator-guide.test.ts — F170, F250: both practice pages say PRACTICE, not a real person, on every step, as text a screen reader reads |
| X-23 | Unsigned clinical rules banner (staff) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-24 | Staff status strip | [P] keep | partly works | set by hand | src/lib/StatusLine.svelte — tests/e2e/staff-status.spec.ts — F220: on the shift page and the admin page; not on every staff page |
| X-31 | PIN lock and quick exit | [D] keep | not found in code | text search |  |
| X-34 | No-JavaScript route to help | [B] keep | works (checked) | set by hand | /help — tests/e2e/crisis-path.spec.ts (chromium, 22 Dec 2026) — both JavaScript-off tests |
| X-35 | Known defect: the false "numbers re-checked" notification [B · defect, to remove] | [-] changed | works (checked) | set by hand | the notifications list — tests/e2e/honest-copy.spec.ts — The false line is taken out in wire.js before a man can see it; the generated file still holds it, and nothing shows it |

## §12 Channels outside the app: WhatsApp and USSD

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| CH-W1 | WhatsApp menu (front door) [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-W2 | WhatsApp: what is MCSA + install link [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-W3 | WhatsApp: distress message in → fixed help block only [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-W4 | WhatsApp: event notice and opt-out [D surface; P screen] | [-] NEW | not found in code | text search |  |
| CH-U00 | USSD start [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U01 | USSD 1 Help now [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U02 | USSD 1.1 Show help numbers [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U03 | USSD 1.2 A counsellor calls me (+ done) [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U04 | USSD 1.3 Someone else is in danger [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U05 | USSD 1.4 Things are hard at home [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U06 | USSD 2 Meet-ups: pick province [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U07 | USSD 2 Meet-ups: town and events + SMS reminder [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U08 | USSD 3 A small step today [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U09 | USSD 4 Talk to a grootman [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U10 | USSD 4.1 Ask a grootman to call me [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U11 | USSD 4.2 Crews that meet near me [D draft; R build] | [-] NEW | not found in code | text search |  |
| CH-U12 | USSD 5 Language [D draft; R build] | [-] NEW | not found in code | text search |  |
