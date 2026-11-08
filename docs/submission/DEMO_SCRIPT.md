# MCSA — demo script (about 6 minutes)

> **v2, 8 Nov 2026, for the 10 Nov demo.** The order follows `DEMO_PATHS.md` (one path per role, plus help and failure handling). `tests/demo/spoken-path.spec.ts` (L145) walks sections 1, 1b, 1c, 2, 3 and 5c on the real start command, with the real server stopped where the script says so, on a phone-sized desktop browser and synthetic data. It has never been run on the operator's phone or at a presenter's pace. Sections 4, 5 and 5d are not rehearsed end to end — show them only if asked. What changed since v1: section 1b (a signed-in man's "I'm not safe" now reaches the on-call team, and the expert claims it), section 1c (no signal at all), and the claims table at the end — every number said aloud is listed with where it was measured. Sections 2–6 are as in v1 except where L122 changed the words on screen (section 3, the check-in line).

## Running order — about 6 minutes (v2.1, 8 Nov)

The sections below add up to 11 min 15 s when all are shown. On the day, run this order:

| # | Section | Time |
|---|---|---|
| 1 | The help path | 60 s |
| 2 | 1b · When a signed-in man is not safe | 60 s |
| 3 | 1c · No signal at all | 30 s |
| 4 | 2 · Joining, shortened (skip the avatar; say "five recovery codes, shown once") | 60 s |
| 5 | 3 · A check-in, and taking consent back | 60 s |
| 6 | 5c · Report, and the two queues | 45 s |
| 7 | 6 · Close | 30 s |
| | **Total** | **5 min 45 s** |

**If asked** (not in the 6 minutes): 4 (two men, one feed), 5 (Better Man Journey), 5b (the showcase), 5d (experts, sessions, rally, messages).

**3-minute version:** 1 (45 s: the Landing tap, `/help`, and step 4's honest lines; prove the server-off claim once, in 1c) → 1b (60 s) → 1c (30 s) → 6 (30 s) = 2 min 45 s. Do not cut step 4 of section 1.

Shows only what is REAL. The dashed **DEMO DATA** label sits on the whole screen, including above real rows. Say once: *"The label is on the whole screen; the ticket and my post are real rows, on synthetic accounts."*

## Before you start

Follow `docs/runbooks/demo-usb-rehearsal.md`, in full: it sets up the database, the server, the phone and who is signed in where. Any screen can be opened directly with `/?screen=<id>`.

## 1 · The help path — 60 seconds. *Open with this; it is the point.*

Phone, Incognito.

1. Landing → **I need help now**. One tap: the numbers.
1b. *(On the laptop, or skip: the phone has no keyboard.)* Press **Tab** once, on any design screen, then Enter. *"The help route is the first thing a switch or keyboard user reaches, on every design screen. A thumb never sees it."*
2. Open `/help` directly. Say: *"This page is 5.6 KB, has no JavaScript at all, and is cached the first time a man opens the app."*
3. **Stop the server** (Ctrl-C). Reload `/help`. It still loads, every number tappable. *"No account, no data, no server."* Restart the server.
4. Say the honest part: *"None of these seven numbers has been dialled by a person yet. That happens before any man sees this. The card says 'checked 4 September': that is the design's line, and we cannot evidence it."* Point at the GBV row's empty ring and "Not yet checked by phone". The rings look full; that is the same unevidenced date.

## 1b · When a signed-in man is not safe — 60 seconds. *New in v2.*

Phone, normal Chrome: man A, signed in, Crisis features on. The expert window is open on the laptop.

1. Open the bookmark, `/?screen=crisis`. *"This is the screen he reaches from 'Talk to someone' in the composer or a message. The HELP tab goes straight to the numbers, and from there nobody is told."* Tap **I'm not safe right now**.
2. The numbers come first, at once. Then one plain line under them: **"Sent to the on-call team"** — it appears only after the server confirms. *"It never says a counsellor will call. It says what is true."*
3. *(If asked.)* If the connection drops **while he is in the app**, the line says it is **saved on this phone, not sent yet**, and it goes first when the connection returns. Show it by stopping the server, not with airplane mode: USB is not a radio. Restart the server; it then arrives on the next retry (about 6 seconds in three rehearsal runs on a desktop; the retries widen the longer the outage, so allow up to a few minutes). *(With no signal at all at start-up, the app cannot confirm he is signed in, so it shows the numbers and keeps no request. Say that if asked; an offline session hint is later work.)*
4. Switch to the expert window, **Dr_Mokoena_demo**: *"A demo account, marked verified by the seed; the real verification path is in 5d. He signed in with an authenticator code, and he is on call."* Tap **Check for new tickets**: the screen does not update by itself. The Tier-1 ticket is there → **Claim** → **First contact made**. *"First to claim wins. If he goes quiet, the claim lapses and the ticket goes back to everyone on call, and to the backup."* If you waited more than two minutes, the row says "fallback": *"the backup step started, which is the system working."*
5. Say the honest part: *"No phone is alerted today. The ticket is here, and the alert waits as pending until a real push and SMS provider is approved."*

## 1c · The server is off — 30 seconds. *New in v2.*

1. Phone, normal Chrome. **Stop the server** and say so: airplane mode would not prove it, because the phone reaches this laptop over USB. Swipe the tab away and open `localhost:3000` cold. It opens, from the phone's own cache, and the numbers are one tap away. *"No account, no data, no server — and now the whole app shell, not just the help card."* Restart the server.

## 2 · Joining, and consent that means something — 90 seconds

Phone, Incognito.

1. Landing → **Take me to majita** → *I'm here for the majita*.
2. The POPIA notice: the button stays grey until all three boxes are ticked — 18 or older; read it; and the explicit yes to processing how he's feeling. Note **"Not now — just show me the help numbers"**: consent gates data, never help.
3. *Your data, your call*: four switches. Turn **Research** on. Tap **Sharp. Let's set you up**. If a judge reads the switches: *"'your streak' is an old line, streaks are gone, and the Crisis switch does more than it says: it also lets his 'I'm not safe' tap reach the team under his name. Both are on our list, and a lawyer sets the final wording."*
4. **Pick your handle** (the one screen the design didn't have): a handle and a passphrase — no name, no phone, no e-mail.
5. **Five recovery codes**, shown once. Tap **HELP** mid-way, come back: the codes are still there. *"Asking for help never costs him anything."*
6. Avatar → home.

## 3 · A check-in, and taking consent back — 60 seconds

1. Home → the *Howzit today* card → tap a mood. It closes; the card now says *Checked in. See you tomorrow.* (the same words whatever mood he picked: since L122 the card never comments on his mood)
2. **You** tab → Settings → **Privacy & data**. The four switches are his real choices, from the server, and each one takes back with one tap.
3. **Download your data** — a file arrives: his handle, his posts, every consent with the exact words he agreed to, his check-in, and the log of who has touched his data.
4. Say: *"The server refuses a check-in once the health consent is withdrawn, and a test proves that; it last passed locally on 8 November. In the app there is no switch for that one consent yet: he can't yet take it back from this screen. That is on our list."*

## 4 · Two men, one feed — 60 seconds

1. As man A: **+** → write something ordinary → pick **Fatherhood** → **Post & route**. It appears at once.
2. In the second window, join as man B. His feed shows A's post under A's handle, above the design's DEMO DATA posts.
3. B taps **Respect**. Reload: it says 1, and it's still his. *"Two named reactions, counted. No downvote exists — the database refuses any other kind. Nothing about what he taps decides what he sees: the feed is joined rooms first, then newest. That's the whole algorithm."*

## 5 · Better Man Journey — 90 seconds. *The part to handle with care.*

1. As A: **Rooms** → **Better Man Journey**. The thread you see is labelled DEMO DATA — synthetic, written to show peer support: believing him, staying with him, pointing to the Help tab. No advice.
2. A taps **JOIN**, then writes in the message box.
3. As B: that post is **not** on his home feed. He opens the room — still not there. He taps **JOIN** — now it is. *"What a man says in that room reaches only men who chose to be in it."* (Room settings → **Leave this room** puts the wall back up.)
4. As A, in the composer, type *"I think he hits my sister and I don't know what to do"*. A plain card appears: *your post is going up either way; if things are hard at home you can talk to someone now.* No "flagged", no tier, no alarm — and the post is never blocked. Tap **Post & route**, or it never reaches the queue.
5. Sign in as **Mod_demo** → `/review`. It asks **why** before it opens (that reason is logged). The post is there, with the category it matched. *"A word list sorted it; a person decides. This queue cannot hide or remove anything — there is no such button on it."* The seed does not create an own-behaviour item. If one is present because a man posted one with Crisis features on, point at the **LEGAL-OPEN** banner: *"The law on reporting here isn't settled, so the reviewer is told to offer help only and escalate. We don't pretend to know."*

## 5b · The showcase — 60 seconds. *Only measured figures; say "synthetic" every time it applies.*

Open `docs/demo/monitoring-report.md`. *"We monitor our own infrastructure with rules and control charts — not machine learning — on a database credential that cannot read a single word a man wrote. In a fault-injection run on synthetic traffic, 6 of 6 injected faults were caught. Six is a count, not a rate."* Then `docs/demo/roster-optimisation.md`: *"A roster heuristic on invented experts and invented arrivals: about 23 seconds faster on average, and we print where it does worse — it is worse for English-speaking men in that synthetic mix, and it leaves more quiet hours bare. That trade-off is a human decision, so the output is a proposal nothing loads."* Then `/directory`: *"Empty, on purpose. A number appears here only after a person has dialled it. Nobody has yet."*

## 5c · Report, and the two queues — 45 seconds

Laptop, man B: on **man A's real post** (a design post answers "This is demo content"), tap **Report** — a button, not a long-press. *"He writes a line if he wants; he is told 'Room moderators see reports, not rooms', and he can say what's wrong if he wants to."* Laptop, Mod_demo: open `/moderate` (it asks why, and logs it). *"Keep or Remove, with a note. This queue lives in a different store from the distress queue and cannot see it — an audit script fails if that ever changes."* Remove → the post is gone from the feed.

## 5d · Experts, a session, a rally, a message — 90 seconds. *New on 23 Sep. Run only under automated tests: CI until 2 Oct, local Chromium since 7 Nov.*

Role screen → **I'm a professional** → the notice → E1 (profession, years, registration) → Continue → handle + passphrase → E2: attach three files through the phone's own picker (PDF/JPG/PNG; the server checks the bytes, not the name) → Submit → E3 wall. *"He can read the rooms and nothing else — the claim view is closed to him until a person verifies him."* Sign in as Mod_demo → `/verify` (asks why, logs it) → the file, the registration number the verifier phones the council about, the three documents → **Verify** with a note. *"His sessions were signed out; when he signs in again he sets up an authenticator app — MFA is required for the role — and then the claim view opens."*
A member: A22 lists him (handle, profession, languages — never a name or registration) → A23 → **Book a session** → A24 → Confirm. The expert confirms on the claim view and switches **On call**.
Composer with **Ask for a rally on this** → Mod_demo, `/moderate`, **Open words** → the feed card says "Words open here" → A12: a brother writes a word → "In review" until the moderator shows it; an expert's word shows at once with a badge.
Inbox: locked for a new man (A21); after two posts in a room it opens; he can message a man he talked with in a room, or an expert; **Block** sits beside **Report** on every thread. *"A man being able to open a thread with an expert contradicts a 19 October decision, and it is on our list to change. An expert never opens a thread — that decision is still open in the Decision Record. Nothing said in a thread reaches analytics, the audit log or the crisis layer; that is why Report and the help route are always in the thread."*

## 6 · Close — 30 seconds

Show `docs/submission/HONESTY_REPORT.md`, **section 0, then section 1** (section 0 corrects the older sections). *"Here is everything that is unsigned, unverified, faked for this demo or not built — starting with the fact that it isn't deployed and the numbers haven't been dialled. We would rather you hear it from us."*

## If something breaks

The help card is independent of everything else — go back to section 1. Accounts unavailable? The app says so and the help button still works; that is itself the design.

## Do not claim

- That records are protected by per-record keys. Say "designed to …" if it comes up: today every clinical field shares one server key (`src/lib/server/crypto.ts`, one `CLINICAL_FIELD_KEY`; per-record keys are later work).
- Any accuracy figure from a small sample as a rate. With n tests and no failures, the honest statement is "no failures in n" (and, at best, "fewer than about 3 in n" by the rule of three) — never a percentage.

- That an expert's phone is alerted. The alert outbox runs, and the expert view shows the ticket, but on the demo server no sender is set, so alerts wait as pending and are counted. The test sender (`ALERT_SENDER=fake`) runs only in the tests; do not set it for the demo, because it would mark alerts as sent when nobody was told. No phone is alerted until a real push/SMS provider is approved (CLAUDE.md §12.3).
- That one tap takes back the health consent. One tap takes back the four switches; the health consent has no switch yet.
- That a person checked the seeded experts. They are marked verified by the seed; A23's "a person checked this expert's registration with the council" is false for them, and no council has been called for anyone. If A23 is shown, say so.
- That any timing in `test-results/demo-rehearsal.json` is how long the demo takes: those are a machine's timings.

- That it is deployed, load-tested, penetration-tested or legally reviewed.
- That the word lists or triage thresholds are clinically approved.
- That reporting has been used by anyone real, or that a real moderator exists (one seeded demo account); the design's moderator screens are still demo.
- That the directory has records a person has dialled, or that the map, search, saved, mentorship (A25), the session thread (E5) or the design's moderator screens D1–D3 are functional — those are the design, faithfully rendered, on demo data. Experts, sessions, notifications, learn progress, the rally and DMs are real since 23 Sep but have run only under automated tests (CI until 2 Oct, local Chromium since 7 Nov), never with a real man or a real professional.
- That AI is on the crisis path, reads distress, or decides anything. It does none of these, by design: the crisis path, triage and the distress queue are AI-free (CLAUDE.md §2, enforced by the `ai-boundary` audit). The monitoring, roster and extraction blocks are rules, control charts, a heuristic search and a parser.
- That the moderator assistant (L75) works on real posts or has a measured accuracy. It is off by default, runs on synthetic demo posts only until the legal sign-off, and its accuracy run waits for the operator. If shown, show it as "AI suggests, the moderator decides".
- That the directory has content, that any accuracy figure exists for extraction, or that the roster figures say anything about a real service.
- That the colours match the design file to the digit — three tokens (MUTED, LINE, ACCENT) were darkened on 23 Sep for AA contrast, by operator decision. The layout is the design's.

## Claims said aloud, and where each was measured (v2)

| Said aloud | Measured where | Value on 8 Nov 2026 |
|---|---|---|
| "This page is 5.6 KB" | `static/help-card.html` (byte count; pinned by `tests/unit/crisis-card-pin.test.ts`) | 5,732 bytes |
| "no JavaScript at all" | the same file; `demo-rehearsal.spec.ts` checks `/help` for `<script` | 0 scripts |
| "seven numbers" | rows on the card (`crisis-lines.json` 6 + the approved GBV row) | 7 |
| "None of these numbers has been dialled by a person yet" | CLAUDE.md §12.4; no dial recorded (the 18 Sep operator check was a label check, not a dial) | true |
| "Sent to the on-call team" appears only after the server confirms | `tests/e2e/crisis-retry.spec.ts` (L93) | tested |
| "first to claim wins"; "the claim lapses and goes back" | `tests/tier1/crisis-spine.test.ts`, `claim-lease.test.ts`, `alert-outbox.test.ts` (L108) | tested |
| "the app opens with no signal" (after one visit with signal; signing in and staff pages wait for signal) | `tests/e2e/offline-cold-open.spec.ts` (L88, L131), `demo-rehearsal.spec.ts` | 29 of 29 member-screen addresses open on their own screen (L131), in Chromium, Firefox and the Android emulation; unproven on WebKit |
| "6 of 6 injected faults were caught" | `docs/demo/monitoring-report.md` | 6 of 6 in the 21 Sep run (synthetic traffic; a count, not a rate); not re-run on the current detector code |
| "about 23 seconds faster" (roster) | `docs/demo/roster-optimisation.md` | 22.7 s lower (computed objective); 23.4 s lower simulated mean (263.9 → 240.5 s), synthetic arrivals and experts only |
