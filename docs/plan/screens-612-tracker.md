# Screens-612 tracker (generated — do not edit; set statuses in config/screens-612.v0.json)

Source: `handoff/docs/claude/MCSA_Screens_List_v1.md` (612 entries). Generator: `tools/screens-612.mjs`. Operator, 12 Dec 2026: "set up the 612 tracker".

**Honest limit:** rows marked "unchecked" were found by a text search for the screen's code in `src/` and `tests/`. A code in a comment is not proof the screen works, and a screen built without naming its code shows as "not found". Only rows "works (checked)" have been checked by a person, a test or the mock-up inventory. To move a row, add it to `config/screens-612.v0.json` with evidence.

## Totals

| Status | Entries |
|---|---|
| works (checked) | 32 |
| partly works | 5 |
| demo only | 2 |
| built per the list on 1 Nov (unchecked since) | 20 |
| named in code and tests (unchecked) | 6 |
| named in code, no test (unchecked) | 13 |
| named in a test only | 3 |
| not found in code | 493 |
| roadmap, not in scope now | 11 |
| removed or merged | 27 |
| **all** | **612** |

## By journey

| Journey | works (checked) | partly works | demo only | built per the list on 1 Nov (unchecked since) | named in code and tests (unchecked) | named in code, no test (unchecked) | named in a test only | not found in code | roadmap, not in scope now | removed or merged |
|---|---|---|---|---|---|---|---|---|---|---|
| §1 A man's first visit: install, welcome and onboarding | 4 | 0 | 0 | 2 | 1 | 2 | 1 | 34 | 0 | 5 |
| §2 Majita: the brotherhood | 7 | 3 | 1 | 1 | 3 | 0 | 1 | 43 | 0 | 1 |
| §3 Better Man: growth, learning and Man Power | 2 | 0 | 0 | 0 | 1 | 1 | 0 | 48 | 0 | 6 |
| §4 Help: the human safety net | 5 | 0 | 0 | 0 | 0 | 2 | 1 | 45 | 0 | 2 |
| §5 Messages and safety tools | 4 | 0 | 0 | 3 | 0 | 0 | 0 | 26 | 0 | 2 |
| §6 Profile and Settings | 5 | 0 | 1 | 5 | 0 | 1 | 0 | 43 | 2 | 2 |
| §7 Grootman (mentor) journey | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 53 | 1 | 0 |
| §8 Professional (pro) journey | 4 | 1 | 0 | 2 | 0 | 4 | 0 | 61 | 2 | 2 |
| §9 Moderators | 1 | 1 | 0 | 0 | 0 | 1 | 0 | 34 | 0 | 3 |
| §10 Admin, partners, sponsors and research | 0 | 0 | 0 | 0 | 1 | 1 | 0 | 48 | 5 | 3 |
| §11 Screens and states that cut across every journey | 0 | 0 | 0 | 7 | 0 | 1 | 0 | 41 | 1 | 1 |
| §12 Channels outside the app: WhatsApp and USSD | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 17 | 0 | 0 |

## §1 A man's first visit: install, welcome and onboarding

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| ON-01 | Install prompt | [D] changed | not found in code | text search |  |
| ON-02 | Add to home screen on iPhone | [P] changed | not found in code | text search |  |
| ON-03 | Getting your phone ready | [P] keep | not found in code | text search |  |
| N1 | Splash / app start | [P] changed | not found in code | text search |  |
| A0 | Landing | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-27 | 18+ confirmation | [D] NEW | not found in code | text search |  |
| ON-28 | Welcome story (skippable) | [D] NEW | not found in code | text search |  |
| ON-31 | Invite code entry (founding cohort) | [P] NEW | not found in code | text search |  |
| ON-04 | Choose your language | [-] MERGED into ST-04 | removed or merged | list disposition | MERGED into ST-04 |
| ON-05 | What is MCSA? | [P] keep | named in a test only | text search | tests/unit/screen-stubs.test.ts |
| N5 | Free webinars, no account | [D] changed | not found in code | text search |  |
| A1 | Staff paths (from "Joining as a grootman, pro or moderator?") | [B] renamed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-06 | Here for someone else | [P] changed | not found in code | text search |  |
| ON-32 | For the people who love him (public page) | [D] NEW | not found in code | text search |  |
| A2 | The deal (consent) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-29 | Make it work better for me | [D] NEW | not found in code | text search |  |
| ON-30 | Show me around (offer and stops) | [D] NEW | not found in code | text search |  |
| ON-07 | Under 18: help for you | [D] changed | not found in code | text search |  |
| A2b | Your data, your call | [-] MERGED into A2 | removed or merged | list disposition | MERGED into A2 |
| ON-08 | Make it easier to read and hear | [D] changed | named in code and tests (unchecked) | text search | src/lib/access-prefs.js, src/lib/AccessSettings.svelte, tests/unit/access-prefs.test.ts |
| ON-09 | Privacy and safety on this phone | [D] changed | not found in code | text search |  |
| A3 | Describe your avatar | [D] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ON-10 | Making your avatar | [P] keep | not found in code | text search |  |
| ON-11 | Pick your avatar | [D] keep | not found in code | text search |  |
| ON-12 | Ready-made avatars | [D] keep | not found in code | text search |  |
| ON-13 | Pick your scene | [D] keep | not found in code | text search |  |
| N2 | Pick your handle and passphrase | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N3 | Your spare keys (recovery codes) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| ON-14 | Pick your phone mode | [-] REMOVED | removed or merged | list disposition | REMOVED |
| N98 | What are you working towards? | [D] changed | not found in code | text search |  |
| ON-15 | Your first crew | [D] changed | not found in code | text search |  |
| N99 | The walk-out | [D] changed | not found in code | text search |  |
| N100 | Welcome card ("New Bruuuuu!!") | [D] renamed | not found in code | text search |  |
| ON-16 | Quick tour | [-] REMOVED | removed or merged | list disposition | REMOVED |
| ON-17 | Your first check-in: how it works | [-] MERGED into MJ-01 | removed or merged | list disposition | MERGED into MJ-01 |
| ON-18 | You're one of N majita (first map reveal) | [D] changed | not found in code | text search |  |
| ON-19 | Can we let you know? | [P] changed | not found in code | text search |  |
| ON-20 | Lock MCSA with a PIN? | [P] changed | not found in code | text search |  |
| N4 | PIN set / PIN unlock | [D] changed | not found in code | text search |  |
| N101 | First milestone | [D] changed | not found in code | text search |  |
| ON-21 | Ask the brothers for a new avatar | [D] changed | not found in code | text search |  |
| ON-22 | Do-over vote card | [D] changed | not found in code | text search |  |
| ON-23 | Do-over result | [P] keep | not found in code | text search |  |
| ON-24 | Welcome back | [D] keep | not found in code | text search |  |
| /signin | Sign in | [B] keep | named in code, no test (unchecked) | route exists | src/routes/signin/+page.svelte |
| /recover | Get back in | [B] changed | named in code, no test (unchecked) | route exists | src/routes/recover/+page.svelte |
| ON-25 | Can't get back in | [P] keep | not found in code | text search |  |
| N6 | Signed out (session expired or elsewhere) | [P] changed | not found in code | text search |  |
| ON-26 | First visit, no signal | [P] changed | not found in code | text search |  |

## §2 Majita: the brotherhood

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A4 | Majita home (feed) | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N100 | New majita strip / welcome card | [D] changed | not found in code | text search |  |
| A16 | Search | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A26 | Notifications | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A9 | Daily check-in (overlay) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-01 | First check-in: what happens to your face | [D] changed | not found in code | text search |  |
| MJ-02 | Checked in | [D] changed | not found in code | text search |  |
| MJ-22 | Want to talk about it? (after a check-in) | [D] NEW | not found in code | text search |  |
| MJ-23 | Your week | [D] NEW | not found in code | text search |  |
| MJ-24 | Your week in check-ins (opt-in) | [D] NEW | not found in code | text search |  |
| MJ-03 | Heavy-day help card (heaviest face) | [D] changed | not found in code | text search |  |
| A13 | Majita map | [B] changed | demo only | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A11 | Find a Fireside | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N7 | Start a Fireside (request) [B as a button; flow P] | [-] changed | named in a test only | text search | tests/tier1/firesides-community.test.ts |
| A10 | Fireside (room view) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-04 | Fireside rules and pins | [D] keep | named in code and tests (unchecked) | text search | src/lib/mockup-runtime/wire.js, src/lib/MockupApp.svelte, tests/tier1/firesides-community.test.ts |
| MJ-05 | Better Man Journey (the sensitive Fireside) | [D] changed | not found in code | text search |  |
| A18 | Fireside settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-25 | Fireside challenge: pick a rival | [D] NEW | not found in code | text search |  |
| MJ-26 | Challenge invite (rival Fireside) | [D] NEW | not found in code | text search |  |
| MJ-27 | Play or cheer | [D] NEW | not found in code | text search |  |
| MJ-28 | Challenge in progress | [D] NEW | not found in code | text search |  |
| MJ-29 | How scoring works | [D] NEW | not found in code | text search |  |
| MJ-30 | Challenge result card | [D] NEW | not found in code | text search |  |
| MJ-31 | Fireside leaderboard | [D] NEW | not found in code | text search |  |
| MJ-32 | Challenge walkthrough | [D] NEW | not found in code | text search |  |
| N11 | Weekly Fireside ritual | [P] keep | named in code and tests (unchecked) | text search | src/lib/server/fireside-community.ts, tests/tier1/firesides-community.test.ts |
| MJ-06 | Timeout notice | [D] keep | not found in code | text search |  |
| A5 | Post composer | [B] changed | partly works | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-07 | Heavy-words card (on-phone pre-sort) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| A6 | Sticker picker | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MJ-08 | Voice input: first-use notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| MJ-09 | Post held for a moderator | [D] changed | not found in code | text search |  |
| N8 | Post view and replies [P screen; replies D] | [-] changed | not found in code | text search |  |
| MJ-10 | Post actions (someone else's post) | [D] keep | not found in code | text search |  |
| MJ-11 | Your post: options | [D] changed | not found in code | text search |  |
| MJ-12 | Edit post | [D] keep | not found in code | text search |  |
| MJ-13 | Delete post | [D] keep | not found in code | text search |  |
| N9 | Report a post [B text; flow P] | [-] keep | not found in code | text search |  |
| MJ-14 | "I'm worried about him" | [D] keep | not found in code | text search |  |
| MJ-15 | Ask for a rally | [D] changed | not found in code | text search |  |
| MJ-16 | "Brothers want to back you | [-] open a rally?" [D] — keep | not found in code | text search |  |
| A12 | Rally moment | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N96 | Wins wall | [D] changed | not found in code | text search |  |
| MJ-17 | Post a win | [D] changed | named in code and tests (unchecked) | text search | src/lib/mockup-runtime/wire.js, tests/unit/wire-screens.test.ts |
| N97 | Pass it down (ask / answer) | [D] changed | not found in code | text search |  |
| N102 | Shoutout compose | [D] changed | not found in code | text search |  |
| N103 | Shoutouts received | [D] keep | not found in code | text search |  |
| N86 | Crews home | [D] changed | not found in code | text search |  |
| N87 | Join a crew: theme → language → time | [D] changed | not found in code | text search |  |
| MJ-18 | Browse open crews / join by code | [D] changed | not found in code | text search |  |
| MJ-19 | Crew charter and small-group privacy [D charter; P privacy note] | [-] changed | not found in code | text search |  |
| N88 | Start a crew | [D] changed | not found in code | text search |  |
| N89 | Crew page | [D] changed | not found in code | text search |  |
| MJ-33 | Crew goal | [D] NEW | not found in code | text search |  |
| N90 | Crew huddle | [D] changed | not found in code | text search |  |
| MJ-34 | Huddle awards | [D] NEW | not found in code | text search |  |
| MJ-35 | Suggest an award (private) | [D] NEW | not found in code | text search |  |
| MJ-20 | Crew merge offer | [D] keep | not found in code | text search |  |
| MJ-21 | Leave or move crew | [D] keep | not found in code | text search |  |

## §3 Better Man: growth, learning and Man Power

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| N114 | Better Man home (five parts) | [D] renamed | not found in code | text search |  |
| BM-01 | First visit: what Better Man is | [P] changed | not found in code | text search |  |
| L1 | Courses (Learn) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| BM-02 | Course page (lessons list) | [P] changed | not found in code | text search |  |
| L2 | Lesson player (read-aloud) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| BM-03 | Lesson complete | [D] changed | not found in code | text search |  |
| BM-04 | Course finished | [P] changed | not found in code | text search |  |
| BM-05 | Optional extra (premium course or ebook) | [D] changed | not found in code | text search |  |
| BM-06 | Downloads for offline | [P] keep | not found in code | text search |  |
| N115 | Start a Plan from a lesson | [D] renamed | not found in code | text search |  |
| N116 | Choose a co-signer | [D] changed | not found in code | text search |  |
| BM-07 | Co-sign request sent (his waiting view) | [P] changed | not found in code | text search |  |
| N117 | Co-sign request (co-signer's view) | [D] changed | not found in code | text search |  |
| BM-08 | Co-sign answer (his view) | [P] keep | not found in code | text search |  |
| N91 | My plans | [D] renamed | named in code and tests (unchecked) | text search | src/lib/goals.js, src/routes/goals/+page.svelte, tests/e2e/goals.spec.ts |
| N92 | Start a Plan (goal + if-then step) | [D] renamed | named in code, no test (unchecked) | text search | src/routes/goals/+page.svelte |
| BM-09 | Plan detail and progress | [D] renamed | not found in code | text search |  |
| BM-30 | Guided goal journal (WOOP + if-then) | [D] NEW | not found in code | text search |  |
| BM-31 | Task offer (accept or decline) | [D] NEW | not found in code | text search |  |
| BM-32 | Confirm a finished task (setter or co-signer) | [D] NEW | not found in code | text search |  |
| BM-35 | Tools home | [D] NEW | not found in code | text search |  |
| BM-36 | Tool player (calm shell) | [D] NEW | not found in code | text search |  |
| BM-37 | Tool evidence and source | [D] NEW | not found in code | text search |  |
| BM-38 | After a tool (three short questions) | [D] NEW | not found in code | text search |  |
| BM-39 | "Is this normal?" cards | [D] NEW | not found in code | text search |  |
| BM-41 | My patterns (on his phone) | [D] NEW | not found in code | text search |  |
| N118 | Goal reflection | [-] MERGED into BM-30 | removed or merged | list disposition | MERGED into BM-30 |
| BM-10 | Plan done | [P] changed | not found in code | text search |  |
| N93 | Weekly look-back | [D] changed | not found in code | text search |  |
| N94 | Challenge library | [D] changed | not found in code | text search |  |
| N95 | Challenge in progress (solo) | [D] changed | not found in code | text search |  |
| N119 | Journal list | [D] changed | not found in code | text search |  |
| BM-11 | Journal entry (write and read) | [D] changed | not found in code | text search |  |
| BM-12 | Quiet help card (journal) | [D] changed | not found in code | text search |  |
| BM-13 | Journal privacy (first-use notice and privacy page) | [D] changed | not found in code | text search |  |
| BM-14 | Export or delete journal | [D] keep | not found in code | text search |  |
| BM-15 | Backup choice (journal and goals) | [D] keep | not found in code | text search |  |
| BM-33 | Journal request received | [D] NEW | not found in code | text search |  |
| BM-34 | Choose entries to send | [D] NEW | not found in code | text search |  |
| BM-42 | Share into my journal (from another app) | [D] NEW | not found in code | text search |  |
| BM-43 | Share my story (lived-experience consent) | [D] NEW | not found in code | text search |  |
| N26 | Indaba: live talks and webinars | [D] changed | not found in code | text search |  |
| BM-16 | Talk detail and sign-up | [P] changed | not found in code | text search |  |
| BM-17 | Live talk | [D] changed | not found in code | text search |  |
| BM-18 | Recorded talk player | [D] keep | not found in code | text search |  |
| BM-40 | Better Man: Pros | [D] NEW | not found in code | text search |  |
| N12 | Events and conferences | [P] changed | not found in code | text search |  |
| BM-45 | Ask the brother's fund (private) | [D] NEW | not found in code | text search |  |
| BM-46 | Nominate a brother (private) | [D] NEW | not found in code | text search |  |
| BM-19 | Event check-in (Man Power) | [P] changed | not found in code | text search |  |
| BM-20 | Man Power wallet | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-21 | How Man Power works | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-22 | Rewards catalogue | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-23 | Redeem: your one-time code | [-] REMOVED | removed or merged | list disposition | REMOVED |
| BM-24 | Man Power terms | [P] changed | not found in code | text search |  |
| BM-25 | Man Power earned notice | [P] changed | not found in code | text search |  |
| N101 | Milestone card + share | [D] changed | not found in code | text search |  |
| BM-29 | My milestones | [-] MERGED into PF-06 | removed or merged | list disposition | MERGED into PF-06 |

## §4 Help: the human safety net

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A8 | Help tab (home of Help) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| /help | Offline crisis card | [B] changed | named in code, no test (unchecked) | route exists | src/routes/help/+page.svelte |
| HP-01 | All numbers (the verified numbers list) | [P] changed | not found in code | text search |  |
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
| N22 | Someone else is in danger [B as option; flow P] | [-] changed | not found in code | text search |  |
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
| N24 | My safety plan (view) | [D] keep | not found in code | text search |  |
| HP-19 | Safety plan: create or edit a step | [D] keep | not found in code | text search |  |
| HP-20 | Ask an expert: write a question | [D] changed | not found in code | text search |  |
| HP-21 | Question sent | [D] keep | not found in code | text search |  |
| HP-22 | The expert's answer | [D] changed | not found in code | text search |  |
| HP-23 | My questions | [P] changed | not found in code | text search |  |
| A22 | Find an expert (directory) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A23 | Expert profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| HP-24 | Your free sessions and sponsor code | [D] changed | not found in code | text search |  |
| HP-25 | No sessions left: waitlist | [D] changed | not found in code | text search |  |
| A24 | Book a session (slots) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N28 | Share my details with this professional | [D] keep | not found in code | text search |  |
| HP-26 | Booking confirmation | [P] changed | not found in code | text search |  |
| HP-31 | Two quick questions (after the first booking) | [D] NEW | not found in code | text search |  |
| HP-27 | Reminders: push and SMS opt-in | [D] changed | not found in code | text search |  |
| N29 | My bookings | [P] changed | not found in code | text search |  |
| HP-28 | Reschedule or cancel | [P] keep | not found in code | text search |  |
| N30 | Session (member side) [D hybrid; R in-app] | [-] changed | not found in code | text search |  |
| HP-29 | After the session ("How was it?") | [P] changed | not found in code | text search |  |
| HP-30 | Share how it went | [D] NEW | not found in code | text search |  |
| N111 | Rate a professional | [-] MERGED into HP-29 | removed or merged | list disposition | MERGED into HP-29 |
| N110 | Refer a brother to this professional | [D] keep | not found in code | text search |  |
| /directory | Free services directory | [B] changed | named in code, no test (unchecked) | route exists | src/routes/directory/+page.svelte |
| HP-32 | Directory entry detail | [P] NEW | not found in code | text search |  |
| N121 | Community partners directory | [D] moved | not found in code | text search |  |
| N122 | Partner profile | [D] moved | not found in code | text search |  |

## §5 Messages and safety tools

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A19 | Inbox | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A21 | Inbox locked | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) | src/routes/api/dm/+server.ts, tests/evidence/screens.spec.ts |
| MS-01 | "Can we talk?" request: send | [D] changed | not found in code | text search |  |
| MS-02 | Request sent | [D] keep | not found in code | text search |  |
| MS-03 | "Can we talk?" received | [D] changed | not found in code | text search |  |
| MS-04 | Request outcome (sender's view) [D accepted; P otherwise] | [-] keep | not found in code | text search |  |
| A20 | DM thread (conversation) | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-05 | Conversation info | [P] changed | not found in code | text search |  |
| MS-06 | Message actions sheet | [D] keep | not found in code | text search |  |
| MS-07 | Edit a message | [D] keep | not found in code | text search |  |
| MS-08 | Delete a message | [D] keep | not found in code | text search |  |
| MS-09 | Read receipts switch | [D] keep | not found in code | text search |  |
| A6 | Sticker picker in a DM [B picker; D in DMs] | [-] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-10 | Voice input: first-use notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| MS-11 | Heavy-words nudge (writer's side) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| MS-12 | Mute | [D] keep | not found in code | text search |  |
| N10 | Block confirm [B in A15] | [-] changed | not found in code | text search |  |
| MS-13 | Blocked a crew mate | [D] keep | not found in code | text search |  |
| N37 | Blocked list | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| MS-14 | Unblock confirm | [P] changed | not found in code | text search |  |
| N9 | Report sheet [B text; flow P] | [-] keep | not found in code | text search |  |
| MS-15 | Report sent | [D] keep | not found in code | text search |  |
| MS-16 | "I'm worried about him" | [D] keep | not found in code | text search |  |
| MS-17 | Worried: sent | [D] keep | not found in code | text search |  |
| MS-18 | Staff notices | [D] keep | not found in code | text search |  |
| MS-19 | Decision notice (removal or timeout) | [D] keep | not found in code | text search |  |
| MS-20 | "Ask for a second look" | [D] keep | not found in code | text search |  |
| MS-21 | Appeal outcome | [D] keep | not found in code | text search |  |
| MS-22 | Ask-an-expert thread | [-] MERGED into HP-22 | removed or merged | list disposition | MERGED into HP-22 |
| MS-23 | Booking thread (member side) | [P] keep | not found in code | text search |  |
| MS-24 | "Why am I seeing this?" | [P] changed | not found in code | text search |  |
| MS-25 | Delete a conversation | [P] keep | not found in code | text search |  |
| A26 | Notification centre | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| MS-26 | Notification permission ask | [P] keep | not found in code | text search |  |
| MS-27 | Neutral lock-screen preview | [D] changed | not found in code | text search |  |

## §6 Profile and Settings

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| A14 | My profile | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N27 | Days you showed up (history) | [D] NEW | not found in code | text search |  |
| PF-01 | How others see me | [P] keep | not found in code | text search |  |
| A15 | Member profile | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N14 | Edit profile | [P] keep | not found in code | text search |  |
| PF-02 | My avatar | [D] keep | not found in code | text search |  |
| PF-03 | My Man Power | [D] changed | not found in code | text search |  |
| PF-04 | Use my Man Power | [-] REMOVED | removed or merged | list disposition | REMOVED |
| PF-05 | How Man Power works | [D] changed | not found in code | text search |  |
| PF-06 | My milestones | [D] changed | not found in code | text search |  |
| N103 | Shoutouts received | [D] keep | not found in code | text search |  |
| PF-07 | My pros and bookings | [D] keep | not found in code | text search |  |
| A17 | Saved | [B] NEW (in the mock-up; no Inventory v2 entry) | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| A25 | My grootman | [B] NEW (in the mock-up; no Inventory v2 entry) | demo only | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| S1 | Settings | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| N113 | Phone mode | [D] changed | not found in code | text search |  |
| ST-01 | Switch mode: what changes | [D] keep | not found in code | text search |  |
| ST-02 | Fine-tune my mode | [P] keep | not found in code | text search |  |
| ST-03 | Low battery: switch to saver? | [P] keep | not found in code | text search |  |
| ST-04 | Language | [D] changed | not found in code | text search |  |
| ST-25 | Pick your area ("Near you") | [D] NEW | not found in code | text search |  |
| N31 | Accessibility and read-aloud | [D] changed | named in code, no test (unchecked) | text search | src/lib/access-prefs.js |
| ST-05 | Voice input: first-time notice | [-] MERGED into X-18 | removed or merged | list disposition | MERGED into X-18 |
| ST-06 | Messages and privacy | [D] changed | not found in code | text search |  |
| ST-07 | Turn off read receipts? | [D] keep | not found in code | text search |  |
| ST-08 | Who sees my mood ring | [D] changed | not found in code | text search |  |
| N32 | Notifications and quiet hours | [D] changed | not found in code | text search |  |
| ST-09 | SMS reminders | [D] keep | not found in code | text search |  |
| S2 | Privacy centre | [B] changed | works (checked) | mock-up inventory | docs/plan/screen-inventory-2026-11-09.md |
| ST-10 | Research: your say | [D] changed | not found in code | text search |  |
| ST-11 | Join a study (Tier B) | [R] changed | roadmap, not in scope now | list tag [R] |  |
| ST-12 | Interview or group consent (Tier C) | [R] keep | roadmap, not in scope now | list tag [R] |  |
| ST-13 | Leave a study | [D] changed | not found in code | text search |  |
| ST-26 | Research prompt (micro-survey) | [D] NEW | not found in code | text search |  |
| ST-14 | Your data helped | [P] keep | not found in code | text search |  |
| ST-15 | Today's mood on the map | [D] changed | not found in code | text search |  |
| ST-16 | Back up my journal and goals | [D] keep | not found in code | text search |  |
| ST-17 | Dead-zone forecast | [D] keep | not found in code | text search |  |
| ST-18 | Who can see my details | [P] keep | not found in code | text search |  |
| N33 | Access log | [P] changed | not found in code | text search |  |
| N34 | Consent receipts | [P] keep | not found in code | text search |  |
| ST-19 | Receipt detail | [P] keep | not found in code | text search |  |
| N37 | Blocked list | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N35 | Download my data | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| ST-20 | Sponsor code | [D] changed | not found in code | text search |  |
| ST-21 | PIN and quick exit | [D] changed | not found in code | text search |  |
| ST-22 | Shared phone check-up | [P] changed | not found in code | text search |  |
| ST-24 | Choose an app icon | [D] NEW | not found in code | text search |  |
| N39 | Devices and sessions | [P] keep | not found in code | text search |  |
| N40 | Change passphrase / new recovery codes | [P] changed | not found in code | text search |  |
| N41 | About and legal | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| ST-27 | Contact us | [P] NEW | not found in code | text search |  |
| N38 | Log out | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N36 | Delete my account | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| ST-23 | Deletion pending | [D] changed | not found in code | text search |  |
| N104 | Goodbye | [D] changed | not found in code | text search |  |
| BM-26 | Awards (in Profile) | [D] moved from §3; renamed | not found in code | text search |  |
| BM-27 | Cast a vote | [P] moved from §3 | not found in code | text search |  |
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
| N117 | Co-sign request (co-signer's view) | [D] changed | not found in code | text search |  |
| GM-20 | Suggest a tweak | [D] keep | not found in code | text search |  |
| GM-21 | I can't co-sign this one | [P] keep | not found in code | text search |  |
| GM-22 | Co-signed goal progress | [P] keep | not found in code | text search |  |
| GM-23 | "I'm worried about him" (grootman) | [D] keep | not found in code | text search |  |
| GM-24 | Worried flag sent | [D] keep | not found in code | text search |  |
| GM-25 | If he's in danger: hand-off card | [P] changed | not found in code | text search |  |
| GM-26 | After a hand-off: support offer | [P] changed | not found in code | text search |  |
| GM-27 | Grootman rules | [P] changed | not found in code | text search |  |
| GM-28 | Grootman awards ("most likely to") | [P] changed | not found in code | text search |  |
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
| PR-19 | Practice shift | [D] keep | not found in code | text search |  |
| PR-20 | Ask an expert inbox | [D] changed | not found in code | text search |  |
| PR-21 | Answer a question | [D] keep | not found in code | text search |  |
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
| MD-14 | Worried-flag marker (staff view) | [D] keep | not found in code | text search |  |
| MD-15 | Edit history (staff only) | [D] keep | not found in code | text search |  |
| MD-16 | Send edit history to a professional | [D] changed | not found in code | text search |  |
| N56 | Appeals queue ("Ask for a second look") | [D] changed | not found in code | text search |  |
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
| AD-07 | Audit log viewer | [P] keep | not found in code | text search |  |
| N73 | Audit chain verify [B tool; P screen] | [-] keep | not found in code | text search |  |
| AD-18 | Decryption monitor | [P] NEW | named in code and tests (unchecked) | text search | src/lib/server/decrypt-guard.ts, src/routes/admin/decrypt/+page.server.ts, tests/e2e/admin-decrypt.spec.ts |
| N63 | Incident doc | [D] keep | not found in code | text search |  |
| N64 | Breach flow | [D] keep | not found in code | text search |  |
| N65 | Rights requests | [D] changed | not found in code | text search |  |
| N69 | Transparency report builder | [D] changed | not found in code | text search |  |
| AD-08 | Verified numbers list [P screen; D rule] | [-] changed | not found in code | text search |  |
| AD-09 | Record a dial check | [P] changed | not found in code | text search |  |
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
| N123 | Partner onboarding and verification | [R] keep | roadmap, not in scope now | list tag [R] |  |
| CP-03 | Partner agreement | [R] keep | roadmap, not in scope now | list tag [R] |  |
| CP-04 | Partner webinar submission | [D] keep | not found in code | text search |  |
| CP-05 | Partner dashboard | [R] keep | roadmap, not in scope now | list tag [R] |  |
| SP-01 | Sponsor sign-in | [P] keep | not found in code | text search |  |
| SP-02 | Sponsor contract and pool setup | [P] keep | not found in code | text search |  |
| N75 | Sponsor dashboard (Tier 1) | [D] changed | not found in code | text search |  |
| SP-03 | Sponsor codes [D codes; P screen] | [-] keep | not found in code | text search |  |
| SP-04 | Session pool counts | [D] changed | not found in code | text search |  |
| SP-05 | Group-total report download | [P] changed | not found in code | text search |  |
| SP-06 | General pool (CSR and grants) [D pool; P screen] | [-] keep | not found in code | text search |  |
| AD-17 | Brother's fund requests | [D] NEW | not found in code | text search |  |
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
| N76 | Research request (Tier 2) | [R] keep | roadmap, not in scope now | list tag [R] |  |

## §11 Screens and states that cut across every journey

| Code | Screen | List tag | Status | How decided | Evidence / note |
|---|---|---|---|---|---|
| X-01 | Help route on every screen | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-02 | Back control | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-03 | Status line | [D] keep | not found in code | text search |  |
| N79 | Offline, queued, not sent | [D] changed | not found in code | text search |  |
| X-04 | Encrypted offline queue and sync | [D] changed | not found in code | text search |  |
| N80 | Needs signal | [D] keep | not found in code | text search |  |
| X-05 | Connected but nothing gets through ("lie-fi") | [P] keep | not found in code | text search |  |
| X-06 | Cold open with no signal [D fix] | [-] changed | not found in code | text search |  |
| X-07 | Phone mode indicator | [D] keep | not found in code | text search |  |
| X-08 | Low-battery offer | [D] keep | not found in code | text search |  |
| X-09 | Dead-zone forecast and "get ready" [D forecast; P prefetch] | [-] keep | not found in code | text search |  |
| X-10 | Power cut (load-shedding) state [D design; R build] | [-] changed | not found in code | text search |  |
| N81 | Busy page (server under strain) | [B] changed | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| N82 | Update available | [P] keep | not found in code | text search |  |
| N83 | Storage cleared by the phone | [P] keep | not found in code | text search |  |
| X-11 | Edited on two phones | [R] keep | roadmap, not in scope now | list tag [R] |  |
| X-32 | Install to home screen | [-] MERGED into ON-01 | removed or merged | list disposition | MERGED into ON-01 |
| N6 | Session expired or signed out elsewhere | [P] changed | not found in code | text search |  |
| X-12 | Staff idle sign-out | [D] keep | not found in code | text search |  |
| +error | Something went wrong | [B] keep | named in code, no test (unchecked) | route exists | src/routes/+error.svelte |
| X-13 | Notification permission prompt | [P] keep | not found in code | text search |  |
| X-14 | Lock-screen notification text | [D] changed | not found in code | text search |  |
| X-15 | Page not found (404) | [P] keep | not found in code | text search |  |
| N84 | Maintenance | [P] keep | not found in code | text search |  |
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
| X-29 | Demo crisis ticket label | [D] keep | not found in code | text search |  |
| X-30 | Practice marker (staff) | [P] keep | not found in code | text search |  |
| X-23 | Unsigned clinical rules banner (staff) | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-24 | Staff status strip | [P] keep | not found in code | text search |  |
| X-31 | PIN lock and quick exit | [D] keep | not found in code | text search |  |
| X-34 | No-JavaScript route to help | [B] keep | built per the list on 1 Nov (unchecked since) | list tag [B] (1 Nov) |  |
| X-35 | Known defect: the false "numbers re-checked" notification [B · defect, to remove] | [-] changed | not found in code | text search |  |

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
