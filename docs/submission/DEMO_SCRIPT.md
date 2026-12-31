# MCSA — demo script (about 7 minutes)

> **v2, 8 Nov 2026, for the 10 Nov demo.** The order follows `DEMO_PATHS.md` (one path per role, plus help and failure handling). `tests/demo/spoken-path.spec.ts` (L145) walks sections 1, 1b, 1c, 2, 3 and 5c on the real start command, with the real server stopped where the script says so (1c's new airplane-mode steps of 10 Nov are not in that spec), on a phone-sized desktop browser and synthetic data. It has never been run on the operator's phone or at a presenter's pace. Sections 4, 5 and 5d are not rehearsed end to end — show them only if asked. What changed since v1: section 1b (a signed-in man's "I'm not safe" now reaches the on-call team, and the expert claims it), section 1c (no signal at all), and the claims table at the end — every number said aloud is listed with where it was measured. Sections 2–6 are as in v1 except where L122 changed the words on screen (section 3, the check-in line).

## Running order — about 7 minutes (v2.2, 10 Nov)

The sections below add up to 12 min 45 s when all are shown. On the day, run this order:

| # | Section | Time |
|---|---|---|
| 1 | The help path | 60 s |
| 2 | 1b · When a signed-in man is not safe | 60 s |
| 3 | 1c · No signal (airplane mode) | 60 s |
| 4 | 2 · Joining, shortened (skip the avatar; say "five recovery codes, shown once") | 60 s |
| 5 | 3 · A check-in, and taking consent back | 60 s |
| 6 | 1d · Security (after section 3: it shows that check-in) | 60 s |
| 7 | 5c · Report, and the two queues | 45 s |
| 8 | 6 · Close | 30 s |
| | **Total** | **7 min 15 s** (10 Nov: 1c doubled, 1d added) |

**If asked** (not in the 7 minutes): 4 (two men, one feed), 5 (Better Man Journey), 5b (the showcase), 5d (experts, sessions, rally, messages).

**3-minute version:** 1 (45 s: the Landing tap, `/help`, and step 4's honest lines) → 1b (60 s) → 1c steps 1, 2, 4 and 5 (45 s) → 6 (30 s) = 3 min. Do not cut step 4 of section 1.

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
3. *(If asked.)* If the connection drops **while he is in the app**, the line depends on what the phone knows. **Airplane mode** (the phone itself says there is no connection): **saved on this phone, not sent yet**. **Server stopped, Wi-Fi or data still on**: "Saved on this phone. We can't tell yet if it was sent, so this phone tries again while the app is open, and when you next open it. Please use a number above now." Read out the line on the screen. Either way it goes first when the connection returns. Over the link, show it with airplane mode: that is section 1c, tested over the link on 10 Nov in a phone-sized Chrome with the network cut by software, not yet on a real phone in airplane mode. (On the USB backup, stop the server instead: USB is not a radio.) *(With no signal at start-up, a man who was signed in on this phone is asked first, and a Yes is kept and sent when signal returns. On a phone that knows nobody, with no signal, the numbers show, nothing is kept, and he reads that it was not sent.)*
4. Switch to the expert window, **Dr_Mokoena_demo**: *"A demo account, marked verified by the seed; the real verification path is in 5d. He signed in with an authenticator code, and he is on call."* Tap **Check for new tickets**: the screen does not update by itself. The Tier-1 ticket is there → **Claim** → **First contact made**. *"First to claim wins. If he goes quiet, the claim lapses and the ticket goes back to everyone on call, and to the backup."* If you waited more than two minutes, the row says "fallback": *"the backup step started, which is the system working."*
5. Say the honest part: *"No phone is alerted today. The ticket is here, and the alert waits as pending until a real push and SMS provider is approved."*

## 1c · No signal — 60 seconds. *Over the link, with airplane mode (10 Nov).*

Phone, normal Chrome, on the new-look link: man A, signed in, Crisis features on, the app opened at least once with signal. Everything below passed over the link on 10 Nov (`tests/demo/offline-link.spec.ts`, 4 of 4), on a phone-sized Chrome with its network cut by software. **Your phone in airplane mode has not been tested by anyone yet: rehearse this once before the show.**

1. **With signal, open the bookmark `/?screen=crisis` and let it finish loading** (a second or two after it appears). This matters: if the network goes before the app has confirmed he is signed in, he sees the numbers and is asked first, and only his Yes is kept. Now **airplane mode on**. *"No signal at all now."*
2. Tap **I'm not safe right now**. The numbers come first, at once. Under them: **"Saved on this phone, not sent yet. It goes to the on-call team when there's signal and you're signed in, while the app is open. Please use a number above now."** *"It is kept on his phone, encrypted with a key that never leaves the phone, and it never pretends it was sent."* **On the USB backup, where the server is stopped instead, the line is another one:** "Saved on this phone. We can't tell yet if it was sent, so this phone tries again while the app is open, and when you next open it. Please use a number above now." Read out the line that is on the screen.
3. *(Only if man A has not checked in today, so skip it if section 3 follows: one check-in a day.)* Back to Home, open the check-in, tap a mood: it says it is **not sent yet**. (On the USB backup: "We can't tell if it was sent yet.")
4. **Airplane mode off.** Keep talking until the line changes to **"Sent to the on-call team."** (it may take up to two minutes). **On the USB backup: start the server again instead. That can take up to four minutes; if the server was off for more than five, don't wait for the line, move on.** *"When the signal came back, it went, and only then does it say sent."* If the expert window is shown again, it has a second Tier-1 ticket from man A (1b raised the first): say so.
5. **Airplane mode on again.** Pull down to reload: the app opens anyway, from the phone. Tap **Help**: the numbers. Open the bookmark `/help`: the help card, all seven rows. *"After one visit with signal, the app and the card open with no signal at all."* Airplane mode off.

Do not reload or reopen the app with no signal and then tap "I'm not safe": he is asked first there, which is not what this step shows, and it has not been tried over the link or on a real phone (see "Do not claim").

## 1d · Security — 60 seconds. *Proved on the demo database and the link (10 Nov). Run it after section 3.*

Laptop: a private browser window, and a terminal in the `ui-refresh` folder.

1. In the private window, open the link's address: it **asks for the password** and shows nothing else. Open the address with `/help` at the end: **the help card opens without it.** *"Strangers get nothing but the help card."*
2. Right after section 3's check-in, in the terminal: `node --env-file=.env.demo-ui scripts/dev/security-proof.mjs --log scripts/dev/s2p-audits.log --handle ManA_demo`. Point at the line **"(1) check-in ciphertext … mood_enc = …"**: *"He tapped a mood a minute ago. This is all the database holds of it: encrypted. The key is on the server, not in the database."* Never read out or point at a length. If (1) says FAIL, skip this step and say nothing about encryption.
3. Point at the **(2)** lines: *"The monitoring login can count incidents. When it asks for a post or a check-in, the database itself refuses it: its own permissions, not a check in the app."*
4. Point at the **(4)** line: *"The last full run of our 23 automated audits: 23 passed."* Say "last night, just before midnight" (9 Nov 23:58 SAST; the line prints it in UTC, 21:58Z).
5. *(Say, do not show: showing it locks the demo man out.)* *"Five wrong passphrases and a member is refused for a while. A staff member with a second factor isn't locked out at the passphrase step; his waits grow, up to about four seconds."*

Never say "secure", "pen-tested", "load-tested", "encrypted end to end" or "nobody can read it".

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
3. **Download your data** — it asks for his passphrase again, then a file arrives: his handle, his posts, every consent with the exact words he agreed to, his check-in, and the log of who has touched his data.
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

Open `docs/demo/monitoring-report.md`. *"We monitor our own infrastructure with rules and control charts — not machine learning — on a database credential that cannot read a single word a man wrote. In a fault-injection run on synthetic traffic, 10 of 10 injected faults were caught. Ten is a count, not a rate."* Then `docs/demo/roster-optimisation.md`: *"A roster heuristic on invented experts and invented arrivals: about 23 seconds faster on average, and we print where it does worse — it is worse for English-speaking men in that synthetic mix, and it leaves more quiet hours bare. That trade-off is a human decision, so the output is a proposal nothing loads."* Then `/directory`: *"Empty, on purpose. A number appears here only after a person has dialled it. Nobody has yet."*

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

- That an expert's phone is alerted. The alert outbox runs, and the expert view shows the ticket, but on the demo server no sender is set, so alerts wait as pending and are counted. The test sender (`ALERT_SENDER=fake`) runs only in the tests; do not set it for the demo, because it would mark alerts as sent when nobody was told. Real push is built (SG4, `/expert/alerts`) but not switched on for the demo server, and not yet proven on a real phone. SMS is built and switched off.
- That one tap takes back the health consent. One tap takes back the four switches; the health consent has no switch yet.
- That a person checked the seeded experts. They are marked verified by the seed; A23's "a person checked this expert's registration with the council" is false for them, and no council has been called for anyone. If A23 is shown, say so.
- That any timing in `test-results/demo-rehearsal.json` is how long the demo takes: those are a machine's timings.

- That it is deployed, load-tested, penetration-tested or legally reviewed.
- (10 Nov, offline and security) That the offline steps were tested on a real phone, in airplane mode, on an iPhone or Safari, in the installed home-screen app, or after the browser was closed: they ran in a phone-sized Chrome with the network cut by software. A new tab is not a browser restart.
- That "I'm not safe" is always kept if the app was opened with no signal. A man who was signed in on this phone is asked, and his Yes is kept; on a phone that knows nobody only the numbers show and nothing is kept. Neither has been shown over the link or on a real phone. Nor that the on-call team received or claimed an offline request: the test saw only the server's answer.
- That a check-in is "secure", "encrypted end to end" or that "nobody can read it": the server holds one key for every clinical field. Never show its size: the length hints at the mood. Nor "safe on a lost phone": say "encrypted with a key that never leaves the phone".
- That the lockout is harmless (anyone who knows a member's handle can lock him out for 15 minutes) or "brute-force proof". Do not show it live: it locks the demo man out.
- "All audits pass" without the time of the run the line comes from.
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
| "10 of 10 injected faults were caught" | `docs/demo/monitoring-report.md` | 10 of 10 in a run on 31 Dec on a developer machine, not in CI (synthetic traffic; a count, not a rate); the detectors with no fault of their own are named there |
| "about 23 seconds faster" (roster) | `docs/demo/roster-optimisation.md` | 22.7 s lower (computed objective); 23.4 s lower simulated mean (263.9 → 240.5 s), synthetic arrivals and experts only |
| "After one visit with signal, the app opens with no signal" (1c step 5) | `tests/demo/offline-link.spec.ts` test 1, over the new-look link, 10 Nov 01:05 SAST | PASS: `/` and Home open from the phone, Help gives the numbers, nothing came from the network while cut. Phone-sized Chrome, network cut by software; not a real phone, not Safari |
| "the help card opens with no signal, all seven rows" (1c step 5) | same file, test 2, over the link | PASS: 6 phone links + the WhatsApp line, from the phone |
| "I'm not safe" with no signal: "numbers at once; kept on his phone, encrypted with a key that never leaves the phone; sent when the signal returns" (1c steps 2 and 4) | same file, test 3, over the link | PASS, **only when the page has finished loading with signal first** (the first run, which cut the network before the sign-in check answered, kept nothing; that was before the app asked him with no signal). One encrypted item while cut; "Sent to the on-call team" after the server answered 200 |
| "a check-in with no signal is kept, not sent, then sent" (1c step 3) | same file, test 4, over the link | PASS: one encrypted item while cut; the server said not checked in while cut, then checked in |
| "Strangers get nothing but the help card" (1d step 1) | `tests/demo/security-link.spec.ts` test 5, over the link, with no password, and curl | PASS: `/` 401 (Basic challenge), `/api/me` 401, `/help` 200 (5,732 bytes) |
| "This is all the database holds of it: encrypted" (1d step 2) | `scripts/dev/security-proof.mjs` (1), on `mcsa_demo_ui` | PASS on a synthetic member's check-in: AES-256-GCM bytes; **one server key for every clinical field** (`CLINICAL_FIELD_KEY`) |
| "the database itself refuses the monitoring login" (1d step 3) | `scripts/dev/security-proof.mjs` (2), on `mcsa_demo_ui` | PASS: connected as `mcsa_mon` (member of `mcsa_mon_role`); a post and a check-in refused with 42501; ticket status allowed |
| "Five wrong passphrases and a member is refused for a while; staff only wait longer, up to four seconds" (1d step 5) | `tests/demo/security-link.spec.ts` 3a and 3b, over the link | Member: 400 ×5, then 429, and the right passphrase also 429. Staff (Mod_demo, has a second factor): first run 550, 1,048, 834, 1,398, 2,598, 4,502 ms, never locked; a second run inside 15 minutes started at the cap (about 4.3 s each), as designed |
| "23 of our 23 automated audits passed in the last full run" (1d step 4) | `scripts/dev/s2p-audits.log`, regression s2p on the merged new-look build, 9 Nov 23:58 SAST (REGRESSION GREEN: Tier-1 + unit 588/588, Chromium 260/260) | 23 of 23 PASS, 0 SKIP. CI runs the audits without `--strict` |
