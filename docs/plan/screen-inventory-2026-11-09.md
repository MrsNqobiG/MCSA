# Screen inventory: the 40 mock-up screens, 9 Nov 2026 (session 2, MODE C)

Branch `build/ui-refresh` at `5afba9d` (after merging `build/v2-refresh`). Read from the code, not from earlier reports:
`src/lib/mockup/Phone.svelte` (generated; controls listed by a script that walks each `data-screen-label` block),
`src/lib/mockup/logic.js` (generated; the design's own behaviour), `src/lib/mockup-runtime/wire.js` (what is real),
`src/lib/MockupApp.svelte` (the host: every server call), `src/routes/api/**`, `src/lib/server/*.ts` (tables).

## Limits of this inventory

- It says what the code **does when called**. It was not clicked through in a browser for this file. Earlier runs (L149, L150) passed Chromium 207/207 on this branch before the merge; nothing has run since the merge.
- "Real" means the control calls a server route that writes or reads the database **when he is signed in**. Signed out, most screens fall back to the design's demo data. No real man's data exists anywhere: the databases hold synthetic data only.
- "New look" means the colours: every screen reads the website palette through `--t-*` variables (`src/lib/generated/tokens.css`; 2 leftover hex values in `Phone.svelte` are mood colours, an allowed exception). **The website's fonts are not added on any screen**; every screen still uses the phone's own fonts. The 7 Nov details pass has not been done on any screen. A light-theme control does not exist (the CSS for it does).
- Class: the class a change to that screen takes under `config/ultracode-classes.v0.json`. Look changes go through the generator (`tools/convert-mockup.mjs`, `tools/gen-tokens.mjs`: class B). Wiring a control goes through `wire.js` or `MockupApp.svelte`, which are **class A** and are off limits to session 2 until session 1's step 6 is committed. Any words about help, crisis support or consent are class A wherever they sit.

## Session C updates (10 Nov 2026, `build/screens`, L600–L604)

Counts after session C's loops (unit-tested; browser specs run in the end regression):

| | Before (9 Nov) | After L604 |
|---|---|---|
| WORKS | 18 | **21** (+A12 real rally, +A14, +S1) |
| PARTLY | 11 | **11** (−A12, −S1, +A15, +A16) |
| DEMO ONLY | 11 | **8** (−A14, −A15, −A16) |

- **A16 Search** → PARTLY: the box filters on the phone (rooms, verified experts, tracks, his loaded real posts and their authors); sensitive and private-Fireside posts never searched; "nothing matches" said in words. Still design copy: the "Recent searches" chips (nothing is saved). L600.
- **A14 Profile** → WORKS: "Your rooms" are his (private Firesides never listed); counts from `/api/me` `stats`. L601.
- **A15 Member** → PARTLY: a real man shows his handle and open-room posts only; Report sends his handle; demo people show the demo notice. L602.
- **A12 Rally** → WORKS on a real rally: Solidarity saved; a rally outside the feed shows its own post (was another post's words). L603.
- **S1 Settings** → WORKS: language kept on this phone, wiped at log-out. L604.
- The "N" list below loses A12 Solidarity; A16's box now has a handler.

### After L607–L616 (10 Nov, evening)

| | Before (9 Nov) | After L604 | After L616 |
|---|---|---|---|
| WORKS | 18 | 21 | **29** |
| PARTLY | 11 | 11 | **8** |
| DEMO ONLY | 11 | 8 | **3** |

- **To WORKS (8):** A6 Stickers (saved on real posts, L608; art placeholder, not yet drawn on the post card: seam requested) · A10 Room (Resources tab: rules, pins, weekly Fireside, L613; Members tab still the design's) · A11 Rooms (approved community rooms, START ONE request, L613) · A18 Room settings (L607, L614) · A22, A23, A24 for real experts (L611; demo experts show only when none is verified) · E4 Expert dashboard (queue → /expert, Session → real thread, L612).
- **To PARTLY (4):** D1, D2, D3 (their controls open the real /moderate and /review for staff; the in-phone figures stay the design's; L612) · E5 (reached through E4's real "Session"; its own screen is the design's sample; L612).
- **Still PARTLY:** A4 (demo posts below real ones), A5 (visibility real, L609; the feeling pick waits for the operator), A15 (WORKS since U11, 8 Dec), A16.
- **Still DEMO ONLY (3):** A13 map (design in `roles-walkthrough-2026-11-10.md`), A17 Saved (W8: a proposal for the operator), A25 grootman (§12.6).
  - Later: A17 Saved works since U9, and A25 My grootman since F96 (24 Dec 2026).
- Check: WORKS 21 + 8 = 29; PARTLY 11 − 7 + 4 = 8; DEMO ONLY 8 − 5 = 3; 29 + 8 + 3 = 40.

## Summary counts (9 Nov, before session C)

| | Screens |
|---|---|
| Renders in the new look (dark website colours) | **38** of 40 |
| Plain by design (help and crisis: A7, A8) | **2** of 40 |
| Website fonts in use | **0** of 40 |
| WORKS: every control does its real job or is navigation; data is real or fixed design copy | **18** |
| PARTLY: real for real items, demo or unsaved for the rest | **11** |
| DEMO ONLY: invented people or data; no control saves anything | **11** |
| Carries the "DEMO DATA" chip (all but A0, A1, A2, A2b, A3, A7, A8) | 33 |

Controls: **142** = 139 distinct handlers across the 40 screen blocks of `Phone.svelte` (counted by script, one per handler per screen) + 3 host buttons (A3 "Find my avatar", A3 "That's me", A10 JOIN pill).
- Calls a server route when signed in: **32**
- Local only (navigation, a filter, a choice held on the phone, or a screen that then reads data): **105**
- Shown as an action but saves or sends nothing: **5** (A6 Send; A12 Solidarity on a real rally; A18's switches; D2 approve; D2 decline). Not counted above: A16's search box, which has no handler at all.

Server routes behind the screens' controls and data: listed per screen below. Not used by any of the 40 screens: `health`, `telemetry/net` (used by the runtime, not a control), the passkey routes, `auth/recover`, `verify/credentials/[id]`, `expert/bookings`, `expert/credentials` GET (staff and sign-in pages use them).

## The 40 screens

Legend for each control: **S** = server call (route → table), **L** = local only, **N** = nothing happens that he would expect.

### Onboarding

**A0 Landing** · new look · WORKS · class A (names help)
- Get started → A1 (L). I need help → A8 (L; help stays data-free by design). Language pills (L: held on the phone for this visit, never saved).
- Route/table: none.

**A1 Role fork** · new look · WORKS · class B
- I'm here for the brotherhood → A2 (L). I'm a professional → A2 (L).
- Route/table: none.

**A2 Informed consent (POPIA)** · new look · WORKS · class A (consent)
- Four acknowledgement ticks (L; sent with the sign-up at A2b). Continue (L). Help → A8 (L).
- Route/table: sent later through `POST /api/auth/signup`.

**A2b Your data, your call** · new look · WORKS · class A (consent)
- Four consent switches: before sign-up (L, sent with sign-up); signed in (S: `POST /api/consent` → `operational.consent_records`, queued offline).
- Continue → host "Create my handle" panel (S: `POST /api/auth/signup` → `operational.accounts`, `profiles`, `consent_records`, `recovery_codes`, `sessions`), then recovery codes, then A3.
- **Open race (session 1 is fixing):** the switch's save checks `signedIn()` before the start-up session check answers (`wire.js:402`).

**A3 Avatar builder ("Describe your avatar")** · new look · WORKS · class A (host panel is in `MockupApp.svelte`)
- Find my avatar (L: words matched on the phone, never sent). That's me (L). Skip → A4 (L).
- The design's part pickers (L). Leaving to Home (S: `POST /api/profile/avatar` → `operational.profiles`).
- **Open (operator ask):** all ten pictures show a similar kind of man.

### Community

**A4 Home feed** · new look · PARTLY · class A (check-in, wire.js)
- Search, Notifications, Composer, Learn, open member, open room, open post (L).
- Check-in → A9 overlay (L).
- Respect, Solidarity: real post (S: `POST /api/posts/:id/react` → `operational.reactions`); demo post (L).
- Report: real post (S: `POST /api/reports` → `operational.reports`); demo post ("This is demo content").
- Ask for a rally: real post (S: `POST /api/rally/:id` → `operational.rally_requests`); demo post (L).
- Sticker → A6 (L).
- Data: `GET /api/feed` (real posts above the design's seeded demo posts).

**A5 Composer + routing** · new look · PARTLY · class A (routing card wording)
- Share (S when signed in and a room is picked: `POST /api/posts` → `operational.posts`, `clinical.review_items` through the pre-sort).
- Room pick, rally request toggle (L; both sent with Share).
- **Feeling and visibility picks (L, never sent).**
- Talk to someone now → A7 (L). Back (L). Text box (L).

**A6 Sticker picker** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B
- Category tabs (L). Close (L). Send: on a real post the sticker is saved, one per man per post (L608); on a demo post nothing is sent. Art is a placeholder. (Bullet corrected 29 Nov, J6; it described 9 Nov.)

**A9 Daily check-in** · new look · WORKS · class A (crisis path)
- Mood (S when signed in: `POST /api/checkin` → `clinical.checkins`, field-encrypted, consent-gated, queued offline; the heaviest mood can raise a ticket server-side). Close (L).
- **Open (worklist rows found 8–9 Nov):** a refused tap still shows "Checked in". The start-up race (L159) is fixed on `build/v2-next`, not here yet.

**A10 Room** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class A (wire.js)
- Back, Room settings (L). Feed / Members / Resources tabs (L; **Members and Resources are demo**).
- Message box + Send (S: `POST /api/posts` → `operational.posts`). Report on a message: real (S `/api/reports`), demo (notice).
- JOIN pill (S: `POST /api/rooms/join` → `operational.room_members`).
- Data: `GET /api/rooms/:id/posts` after the design's demo thread.

**A11 Room discovery** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B
- Open a room (L, then A10 loads its real posts).
- Data: the design's fixed room list plus the Better Man Journey room; member faces are demo. Rows in `operational.rooms` are created by the server from the same list (`src/lib/server/posts.ts:43`).

**A12 Rally moment** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class A (wire.js)
- Real rally: comment + Send (S: `POST /api/posts` with a parent → `operational.posts`); data `GET /api/rally/:id`.
- **Solidarity on the rally post (N on a real rally: the design's local toggle only; `wire.js` does not wrap `rallyPost.solidarity`).**
- Demo rally (opened from E4 or a demo post): everything local.

**A13 Brotherhood map** · new look · DEMO ONLY · class B
- Back (L). Map pins are demo. Route/table: none.

**A14 Profile** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B
- Eight navigation rows (L). His avatar is his choice from A3.
- "Your rooms" are the rooms he joined, never a private Fireside; the counts are his own from `/api/me` (L601). (Bullet corrected 29 Nov, J6; it described 9 Nov.)

**A15 Member profile** · new look · WORKS (U11, 8 Dec) · class A (report and block paths in wire.js)
- Back (L). Message: a real man → his thread (S: `POST /api/dm`, earned-unlock rules); a demo person → demo DM (L).
- Report (S: `POST /api/reports` by his handle; a demo person files nothing). Block (S: `POST /api/dm { block }`, the same block as A20; label from the server's `blockedByMe`; a failed block says so; a demo person: says there is no one to block).
- Rooms he shows (S: `GET /api/members/:handle`), with loading / failed + Try again / not available / none shown / sign in, in words. Give Respect says respect goes on a post (respect exists only on posts). Recent: his posts already in the viewer's feed, or a line saying none yet. *(Line above corrected 8 Dec, U11: the Report ref is his handle since L602.)*

**A16 Search** · new look · PARTLY (after L616; this heading corrected 29 Nov, J4) · class B
- Back, tab filter, open a result (L).
- The box filters on the phone: rooms, verified experts, tracks, his loaded real posts (L600). Still design copy: the "Recent searches" chips. (Bullet corrected 29 Nov, J6; it described 9 Nov.)

**A17 Saved** · new look · WORKS (U9, 8 Dec) · class A (signed out it still lists the design's help-number row)
- Back (L). Signed in: his saved posts (S: `GET /api/saved` → `operational.saved_posts`, migration 0047), only posts he may still see; Remove (S: `POST /api/saved`); loading, error + Try again, empty said in words. Saved from A4's Save on real posts (S). Signed out: the four design rows behind the DEMO DATA chip (withdrawn numbers dropped).

**A18 Room settings** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B (membership via wire.js: A)
- Leave / Join this room (S: `POST /api/rooms/join|leave` → `operational.room_members`).
- **Four switches (Notify me, check-in colour, who may message me, show on profile): N, held on the phone only.**

**A19 DM list / A21 DM locked** · new look · WORKS (signed in) · class A (wire.js)
- Filter (L). Open a thread (L, then the thread loads). Find a room → A11 (L).
- Data: `GET /api/dm` → `operational.dm_threads`, the five unlock marks from the server. Signed out: demo threads.

**A20 DM conversation** · new look · WORKS (real thread) · class A (links to crisis)
- Send (S: `POST /api/dm/:id` → `operational.dm_messages`). Block (S: `POST /api/dm` → `operational.dm_blocks`). Report (S: `/api/reports`).
- Talk to someone now → A7 (L). Back (L). Demo thread: Block and Report show the demo notice.

**A25 My grootman** · new look · WORKS (signed in) · class A (the operator approved the grootman design on three terms; F96, 24 Dec 2026)
- Back (L). Signed in: his own grootman and the day they were paired, or "No grootman yet" (S: `GET /api/cosign` → `operational.mentorship`, `operational.goal_shares`). Message him → `/messages/ask`. Goals you share → `/cosign`. Get help now (L). Signed out: the design's sample mentor, labelled demo data.

**A26 Notifications** · new look · WORKS (signed in) · class B (A if a line names help)
- Mark all read (S: `POST /api/notifications` → `operational.notifications`). Filter (L). Back (L).
- Data: `GET /api/notifications`. Signed out: the design's demo list.

### Experts and booking

**A22 Find an expert** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B
- Filter (L). Open (L). Data: `GET /api/experts` (verified experts: handle, profession, languages). **When no expert is verified, the design's demo experts show.**

**A23 Expert profile** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B
- Book → A24 (L). Message: real expert (S: `POST /api/dm`), demo expert (notice).

**A24 Book a session** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class B
- Mode, day, time (L). Confirm: real expert (S: `POST /api/bookings` → `operational.bookings`), demo expert (notice).
- **The five days are fixed design dates ("Mon 15" … "Fri 19").**

**E1 Professional onboarding** · new look · WORKS · class A (sign-up)
- Profession, years, languages, registration (L). Continue (S: `POST /api/auth/signup` as an expert, then `POST /api/expert/profile` → `operational.expert_profiles`).

**E2 Verify credentials** · new look · WORKS · class A (uploads)
- Three document rows (S: file picker → `POST /api/expert/credentials` → `operational.expert_credentials`). Submit (S: `POST /api/expert/status`). Back (L).

**E3 Verification status** · new look · WORKS · class B
- Data: `GET /api/expert/status`. Expert view: verified → the real `/expert` claim view; otherwise stays. Home (L).

**E4 Expert dashboard** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class A (crisis queue)
- On-call switch (S: `POST /api/expert/oncall` → `operational.on_call`).
- **Queue items and Session: demo** (they open a demo rally and E5). The real claim queue is the `/expert` page, outside the 40.

**E5 Session thread** · new look · PARTLY · ON THE FIRE (its controls open the real staff pages; the screen itself is the design's sample; corrected 29 Nov, J4) · class B
- Back (L). Route/table: none. (Bookings are real; there is no session thread behind them.)

### Moderator (in-phone views; the real moderator pages are `/moderate` and `/review`, outside the 40)

**D1 Room health** · new look · WORKS (U10, 8 Dec) · class B
- Moderators and admins (second factor on): each open or sensitive room (private Firesides left out) from `GET /api/staff/summary` → `moderate.rooms`: 14 days of posts as bars, posts this week and the change, open abuse reports (never the distress queue), the last moderator decision; the state word by config/room-health.v0.json (OPS-UNSIGNED). Refresh (S). Loading and failure said in words. Room moderators per room are not tracked, so that line is not shown. Signed out or not staff: the design's sample behind the DEMO DATA chip.

**D2 Moderator queue** · new look · PARTLY (after L616; this heading corrected 29 Nov, J4) · class A (it mixes rally requests near distress; the two-queue rule)
- Tabs, filter, Escalation (L). **Approve / decline a rally request (N: local only).**

**D3 Escalation** · new look · PARTLY · ON THE FIRE (its controls open the real staff pages; the screen itself is the design's sample; corrected 29 Nov, J4) · class A (escalation wording)
- Back (L). Escalation path pick (L, nothing sent).

### Settings and learning

**S1 Settings** · new look · WORKS (after L616; this heading corrected 29 Nov, J4) · class A (links to help)
- Privacy, Help (L). Log out (S: `POST /api/auth/signout`). **Language (L, never saved; lost on reload).**

**S2 Privacy centre** · new look · WORKS · class A (consent)
- Four switches (S: `POST /api/consent` → `operational.consent_records`; same race as A2b).
- Download my data (S: `GET /api/me/export`). Delete my data (S: confirm, then `POST /api/me/delete`, cascade in `src/lib/server/rights.ts`). Back (L).

**L1 Learn** · new look · WORKS · class B
- Open a track (L). Data: the design's tracks (fixed copy) and his progress from `GET /api/learn/progress`.

**L2 Lesson** · new look · WORKS · class B
- Next (S: `POST /api/learn/progress` → `operational.lesson_progress`). Previous, tabs, back (L).

### Help and crisis (plain by design, CLAUDE.md §2)

**A7 Crisis routing** · plain · WORKS · class A
- Show me the numbers → A8 (L, data-free). "I'm not safe right now" → A8 at once, and (signed in, Crisis-features on) S: `POST /api/crisis/tickets` → `clinical.crisis_tickets`, `clinical.alert_outbox`. Back (L).

**A8 Help** · plain · WORKS · class A
- Each number: a `tel:` link (the phone's dialer; no server by design). Ask-in-the-moment Yes (S: `POST /api/crisis/tickets`, single-use consent) / No (L). Back (L).
- **Open blockers (session 1's area):** `MockupApp.svelte:109` deletes a kept help request on a proxy 429/404/413; `src/service-worker.ts:133-141` passes HTTP errors through.

## What this means for "full operation"

- **Every remaining gap is in a class A file** (`wire.js` or `MockupApp.svelte`) or needs a migration (class A), except A6 sticker art, A13, A16 and A17, which also need new tables.
- New tables needed: saved items (A17), room settings per man (A18), stickers on posts (A6), search (A16, can read existing tables), a session thread (E5), map data (A13; needs a privacy design first), grootman (A25; §12.6 stop).
- Defects found while reading, not yet fixed: A14's rooms, A15's report ref, A12's rally Solidarity, A16's dead search box, S1's language not kept.

## Update, 10 Nov 2026 (session B, L422), read against the code on `build/showcase` (`52b7dd9`)

**The 40 screens' WORKS / PARTLY / DEMO ONLY statuses are unchanged by 10 Nov's work**, with these changes inside them:
- **Website fonts in use: now 38 of 40** (L182), not 0; A7 and A8 keep the phone's own fonts.
- **Light mode:** the light palette is now the website's own (L421); there is no on-screen switch yet (website-look step 2, next).
- **A0:** a "Make it easier to read or hear" chip to `/access` (L411). **S1:** an "Accessibility and read-aloud" row to `/access` (L411); Language is still not kept (W5).
- **A2, A2b, S2, A18:** tick boxes and switches are announced as checkboxes and switches with their state (L416).
- **A7, A8:** "I'm not safe right now" also under the numbers on HELP (session A, L305); the help card says what each organisation does (L304); kept with no signal at start-up (L309).
- **A24:** the two unavailable times are disabled and named (L405).
- **A9:** every mood stored at one size (session A, L303).
- **E4 / `/expert`:** paging, and the expert reads a man's words from his claimed tickets (session A, L301, L306).

**Pages outside the 40, new on 10 Nov** (statuses as the showcase hub shows them, each with its test in `config/showcase.v0.json`):

| Page | What | Status | Test |
|---|---|---|---|
| `/access` | Accessibility settings (N31) | WORKS | `access-settings.spec.ts` |
| `/tools`, `/tools/box`, `/tools/sigh` | Calm tools | WORKS | `tools.spec.ts` |
| `/firesides` | Private Firesides: LGBTQ+ open; blind, Deaf, wheelchair closed until the accessibility sign-off | WORKS (LGBTQ+); ON THE FIRE (the three) | `firesides.spec.ts`, `tier1/firesides.test.ts` |
| `/works-offline.html` | What works with no signal | WORKS | `offline-what-works.spec.ts` |
| `/privacy/access` | Who has seen my record (N33) | WORKS | `access-log.spec.ts` |
| `/admin/chain` | Audit-chain check (N73) | WORKS | `admin-chain.spec.ts` |
| `/admin/decrypt` | Decryption monitor (AD-18) | WORKS | `admin-decrypt.spec.ts` |
| `/admin/security` | Security console S1–S6 (synthetic) | PARTLY | `lockdown.spec.ts` |
| `/showcase` | The showcase hub, demo builds only | n/a | `tests/unit/showcase.test.ts` |
