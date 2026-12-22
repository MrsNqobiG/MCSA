# MCSA — Complete Screen and Feature Inventory v1 (for the UI redesign) — 17 Oct 2026

## How to read this
- **Status tags on each feature:**
  - **[B]** in the current app or the mock-up today (from `docs/extracted/screens/*.html` and `src/routes/*`, read 17 Oct);
  - **[D]** decided by the operator (Sep–17 Oct);
  - **[P]** proposed by me for completeness, not decided;
  - **[R]** roadmap / behind a legal gate or stop point.
- **Screen codes:**
  - existing ones keep their mock-up code (A0–A26, L1–L2, S1–S2, E1–E5, D1–D3);
  - **new screens get N-codes**;
  - native pages are named by their route.
- **Locked rules every redesign must keep** (CLAUDE.md §2 + decisions):
  - help reachable in 3 taps or fewer from everywhere, first in focus order;
  - the crisis card is under 50 KB, works with JS off and offline, and needs no account;
  - no AI or model on the crisis path;
  - consent gates data, never help;
  - pseudonymous;
  - stickers only for members and moderators;
  - no ranking or leaderboards, no streak guilt (reaction counts are public by default and the author can make his private: 19 Oct update);
  - demo data labelled;
  - white + brown, no shadows, gradients or blur in app UI (§2 Visual LOCKED). **A redesign that changes the visual system is a §12.5 stop: your written decision.**


> **19 Oct 2026 update: read first.** Where this inventory disagrees with `claude/MCSA_CANONICAL_DECISIONS.md`, the canonical doc wins. Main changes:
> - **Main menu:** Majita · Better Man · Help · Settings · Profile (old names kept; replaces the mock-up tab bar; Indaba sits inside Better Man; Inbox under Majita and Profile).
> - **A3:** "Describe your avatar" replaces the builder (decided 4 Oct; pre-made images in the demo). The A3 builder items below are superseded.
> - **Rooms are Firesides; crews meet in a crew huddle.**
> - **D2 moderators:** Reddit-style powers per Fireside (room rules, pins, remove/approve, one-room timeouts, rule-based auto-filters), with two tiers (staff and volunteer room mods).
> - **A12 rally:** a public rally needs the author's yes; no-moderator states (stickers at once, grootman can open words, timed auto-open never in the sensitive room).
> - **New screens:**
>   - Worried sheet; Room rules; Timeout notice; Edit history (staff); "Can we talk?" request;
>   - N110–N112 (refer/rate a pro, ratings oversight); N113 Phone mode;
>   - N114–N120 (Better Man dashboard, SMART goal, co-signer, reflection, journal, pro template editor);
>   - N121–N123 (community partners).

## Limits, stated first
- **Exhaustive means everything I could find or derive.** Every [B] item comes from the files. [D] items come from today's and earlier decisions. [P] items are suggestions to consider; delete freely.
- **Copy shown in quotes is the current copy**, not final. All crisis copy is clinician-UNSIGNED.
- **"States"** lists the conditions each screen must design for: empty, loading, offline, error, demo and so on.

---

## 0. Global layer (present on every member screen)
| Feature | Tag |
|---|---|
| Help route as the first focusable element ("help-first", hidden until focused) | [B] |
| HELP badge / Help tab in the bottom bar; ≤3 taps to numbers measured per screen | [B] |
| Bottom tab bar: mock-up shows Home, Rooms, Learn/Help, Inbox, Profile [B]; **operator decision 29 Sep: Majita · Better Man · Indaba · You · Help**, Inbox from a Majita header icon and You; rooms are named "Firesides" [D]. The redesign follows the decision | [B]/[D] |
| Back control on every non-root screen | [B] |
| DEMO DATA badge wherever seeded content shows | [B] |
| **Status line**: "No signal — N saved on this phone, not sent yet" / "Sending…" / "All sent" | [D] |
| **Quick exit** button: one tap to a neutral screen; clears the screen from the recents preview where possible | [D] |
| **PIN lock** on open/return (never on the help card) | [D] |
| Read-aloud control on any text block | [D] |
| Language switcher reachable from any screen (5 locales; incomplete marked "· EN") | [B]/[D remembered] |
| Notification badge (batched) | [B] |
| Toast/notice pattern: what happened + is it safe + what next (Hospitality H2) | [D] |
| "Did that help?" one-tap sheet after lessons, firesides, bookings, Net calls (never in crisis) | [D] |
| Install-to-home-screen prompt (icon from operator logo) | [D] |
| "Update available — tap to refresh" banner (new release) | [P] |
| Storage-evicted notice ("Your saved items were cleared by the phone") | [P] |
| Large-text and reduced-motion respect; 24 px+ targets | [B]/[D] |
| Offline placeholder art when pictures aren't saved | [D] |

---

## 1. Arrival and identity (men)

### A0 · Landing — [B]
**Features:**
- Brand mark (→ operator logo [D]).
- Avatar wall of majita (art).
- Headline "Majita. Real talk. Real backup." and tag line.
- "Take me to majita" (enter).
- "I need help now" (straight to help, no account).
- Language chips: EN, isiZulu, isiXhosa, Setswana·EN, Afrikaans·EN.
- Footer: "Help is always one tap away — no account needed."
- [D] Free webinars entry, no account.
- [P] "I already have an account — sign in" link.
- [P] "What is MCSA?" 30-second explainer (audio/video, SASL [D]).
- [D] A signed-in man is auto-routed to Home (fix).
- [P] Install prompt.

**States:** first visit, returning signed-out, returning signed-in, offline (placeholder art [D]), JS-off route to /help [B].

### N1 · Splash / app start — [P]
- Logo.
- Offline-ready indicator.
- PIN prompt if set [D].

### A1 · Role fork — [B]
- "Hola, mfethu."
- "I'm here for the majita".
- "I'm a professional".
- "You can change this later."
- [P] Third option: "I'm here for someone else" (a partner or family member → help directory + guidance; no account).
- [R] "I'm a grootman / want to mentor".

### A2 · Informed consent (POPIA) — [B]
- Plain-language cards (title + body each).
- Responsible party + Information Officer + right to complain to the Information Regulator.
- Link to the full notice.
- Acknowledgement tick-boxes (`pc.label`).
- CTA.
- "Not now — just show me the help numbers".

**Redesign items:**
- [D] Remove the "12 months" and "hosting in SA" promises until true.
- [D] Fix "all three languages" (we offer 5; SA has 12 official languages incl. SASL).
- [P] Read-aloud per card.
- [P] SASL clip [D partner].
- [P] "Explain like I'm on the bus" short version.
- [B] Age attestation 18+.

### A2b · Your data, your call (4 switches) — [B]
- Four switches (app experience, crisis features, research, messages), each with glyph, title and subtitle.
- "Turning everything off never closes the help pathway."
- "What each one means".
- CTA "Sharp. Let's set you up".

**Redesign items:**
- [D] Research switch also covers content-free offline data.
- [P] Label the A/C/R/M badges.
- [P] Per-switch "what changes if off" example.

### N2 · Create your handle and passphrase — [B in host flow]
- Handle (3–24 letters/numbers/underscore).
- Passphrase (8+).
- Reasons on error (taken, weak, rate-limited, unavailable).
- [D] Lost-reply recovery: the same codes are re-shown for 10 min.
- [P] Live availability check of the handle.
- [P] Show/hide passphrase.
- [P] Passphrase strength hint without blocking.
- [R] Passkeys for members (U26 decision open).

### N3 · Your recovery codes — [B]
- Five one-time codes.
- "Screenshot or write these down".
- Confirm saved.

**Proposed:**
- [P] "Copy all".
- [P] Read-aloud of the codes.
- [P] "Send to my grootman? (no)" — rejected (privacy); keep off.
- [R] Optional recovery e-mail (designed, not built).

### A3 · Avatar builder — [B]
**Features:**
- Tabs: age, skin, hair, beard, eyes, hat, eyewear, clothing, extras (part art).
- "Today's colour changes every time you check in" (mood ring).
- Skip.
- "Sharp, that's me".

**Redesign items:**
- [P] Group the age faces and skin tones under subheadings.
- [P] One art style throughout.
- [P] "Randomise".
- [P] Undo.
- [P] Preview at three sizes.
- [P] Accessibility: describe the avatar in text for screen readers.
- [B] Recipe saved.
- Mood-ring visibility to others is OPEN (operator).

### N4 · PIN set / PIN unlock — [D]
**PIN set:**
- 4–6 digits.
- Optional.
- Explain "the help card never needs your PIN".
- Forgotten PIN → recovery code path.

**PIN unlock:**
- Keypad.
- "I need help now" visible without a PIN.
- Quick exit.

### N5 · Free webinars (no account) — [D]
**List:**
- Title, speaker, length.
- Audio or video toggle (audio default; data warning on video).
- Download for offline.
- Transcript.
- Read-aloud.
- Captions; SASL where available [D].

**Player:**
- Play/pause, speed, 15 s skip.
- Download progress, data used.
- "Join MCSA to go deeper" invitation (no pressure).
- [P] "Did that help?" [D].

### /signin — [B]
- Handle.
- Passphrase.
- Error message.
- "Forgot your passphrase? Use a recovery code".

**Redesign items:**
- [P] Brand header.
- [P] "New here? Join" link.
- [P] "I need help now".
- [D] Offline: "Sign-in needs signal" + help.

### /signin/next — [B] (routing after sign-in)

### /mfa (staff second factor) — [B]
- Passkey button.
- 6-digit code.
- "Start again".
- JS-off note.

### /mfa/enrol — [B]
- Add passkey.
- Authenticator key + URI.
- Confirm code.
- Explanation of why the role needs it.

### /recover · Get back in — [B]
- Recovery code + new passphrase.
- Codes left counter.
- "Give me five new codes".
- "You're back in" (other devices signed out).
- [D] Lost-reply safe regeneration (F18).

### N6 · Session expired / signed out elsewhere — [P]
- Plain explanation.
- Sign in again.
- Unsent items kept and shown.

---

## 2. Home and community

### A4 · Home (Majita feed) — [B]
**Features:**
- Header: "Majita" + subtitle, search, notifications, + (compose).
- Check-in card: "Howzit today, mfethu?", streak bar, mood.
- Learn card: "3 minutes", next lesson.
- Posts: avatar, name, Verified badge, room, time, text.
- Rally label and status ("Words open here ›").
- Reactions: Respect (count), Solidarity (count), emoji, Sticker.
- Request rally (`reqLabel`/status).
- "Your rooms first, newest first. Nothing here is ranked."

**Redesign items:**
- [D] Streak → "days you showed up" (no loss).
- [D] Status line.
- [D] Report out of the scrolling reaction row (screenshot flaw).
- [D, superseded 17 Oct later by Interaction Audit Q4/Q4b] ~~Reactions show faces, no numbers.~~ Now: counts public by default, author can make his private. The build currently returns and shows counts (`feed.ts`); to change.
- [P] "Your rooms" filter chip.
- [P] Pull-to-refresh, with offline "last updated 14:02".
- [D] Last-seen posts kept encrypted for offline.
- [P] "Caught up" end-of-feed marker (no infinite scroll).
- [P] Upcoming fireside/event card.
- [P] Net shortcut.
- [B] Long-press to report.

### A9 · Daily check-in (overlay) — [B]
- Five faces (moods).
- "Miss one, nothing breaks."
- "Not today".

**Redesign items:**
- [D] One-time ID per tap.
- [D] Offline: "saved on this phone".
- [P] Optional one-word note (on-device).
- [D] "Days you showed up" history link.
- [D] Struggling → nothing auto-sent. The Net is only via his own button [D]; the help route is visible.
- [P] Trend view link (M10).

### A5 · Composer + routing — [B]
**Features:**
- Cancel; "Post & route".
- Lexicon routing card: "Heavy day? Your post is going up either way… Talk to someone / Not now", "This stays on your phone. Nobody was notified."
- Room picker grid.
- Feeling chips.
- Visibility ("Who can see this?") + hint.
- "Ask for a rally on this".
- "Add a photo (optional)" (conflicts with the no-photos rule — decide).
- Sticker hint.

**Redesign items:**
- [D] Drafts never lost; queued offline with "not sent yet".
- [D] Misspelling-proof matcher behind the same card (human queue only).
- [D] On-device room suggestion while typing.
- [P] Character guidance, not a limit.
- [P] Read-back (read-aloud) before posting.
- [P] Keyboard dictation hint.
- Fix: monospace placeholder font.

### A6 · Sticker picker — [B]
- Categories (I hear you, I'm with you, Respect, Stay standing, Light…).
- Recently used.
- Grid.
- "No search. Closed bank… A sticker is a full stop."

**Redesign items:**
- [D] Hidden in the demo until the commissioned art arrives.
- [D] Alt text per sticker for screen readers (decided 23 Sep: AI-drafted alt text + label check, built before submission; was wrongly tagged [P]).
- [D] Read-aloud of the sticker phrase (follows the global read-aloud decision).

### A10 · Room — [B]
**Features:**
- Room name and description.
- Tabs (`rt.label`).
- Members list "by how recently they spoke… no counts".
- Pinned resources (moderator / verified expert only).
- Messages.
- "Report any message with a long press…".
- Room message box (real send [B]).
- JOIN pill / "Join this room".

**Redesign items:**
- [D] Per-message Report → long-press or a small icon (screenshot flaw).
- [D] Queued sends offline.
- [P] Weekly fireside banner (M11: same time, three opening questions).
- [P] "Jump to new messages".
- [P] Mute room.
- [B] Leave room (in A18).
- [D] Sensitive-room marking follows every copy.

### A11 · Room discovery — [B]
- "Find your room".
- Room cards with faces ("Busier rooms carry more faces. No counts.").
- "Start a room" ("open once a moderator has agreed to hold them").

**Redesign items:**
- Fix: the Better Man Journey card is cut off.
- [P] Language filter.
- [P] "Rooms for tonight" (live firesides).

### N7 · Start a room (request) — [B as a button; flow P]
- Name, purpose, language.
- "Who would hold it?" (moderator agreement).
- Request status.

### A18 · Room settings — [B]
- Settings rows (title/sub).
- "Held by James · Moderator · supervised weekly".
- "Leave this room".

**Redesign items:**
- Fix: settings shown with "Join".
- [D] Per-room notification type under quiet hours.
- [P] "Show on my profile" toggle.
- [P] Room rules.

### A12 · Rally moment — [B]
- Timing label (tiered).
- Origin.
- The post.
- "N majita have his back".
- Solidarity.
- Words (peer comments, "In review" badge).
- Comment box.

**Redesign items:**
- [D] Words kept on failure (F9).
- [P] Expert/grootman answers first (designed copy).
- [P] Rally closing summary for the author ("12 majita stood with you").

### A13 · Majita map — [B]
- Province map.
- Dot size (Many/Some/A few/You).
- "Province-level only. Never closer."
- Lesotho note.

**Redesign items:**
- Fix: label collisions.
- [P] Data-table alternative for screen readers.
- [D] k ≥ 10 rule on what the dots show publicly.

### A16 · Search — [B]
- Search tabs (`st.label`).
- Recent searches.
- Results (title, sub, kind).
- "Search never reaches private rooms or messages, and men who blocked you never appear."

**Redesign items:**
- [D] BM25 keyword search over public lessons, webinars and directory.
- [P] Clear recent searches.
- [P] Offline search of saved/cached content.

### A17 · Saved — [B]
- "Only you can see this. Nobody is told you saved it."
- Saved items (name, room, kind, text).

**Redesign items:**
- Fix: the SADAG item shows a doctor's face.
- [P] Remove from saved.
- [D] Available offline (encrypted).

### A26 · Notifications — [B]
- "Mark all read".
- Filters.
- Items (text, time).
- "Batched once a day. Twelve majita, one ping."

**Redesign items:**
- [D] Quiet hours per type.
- [P] "Why am I seeing this?".
- [P] Neutral lock-screen text.

### N8 · Post detail / thread — [P] (implied by feed and rooms)
- Full post.
- Reactions.
- Rally words if open.
- Report, Save, Share (protective share card [D H13]).

### N9 · Report sheet — [B (text); flow P]
- Reasons.
- Optional note.
- "A room moderator reads this, not the room".
- [D] Confirmation + what happens next + appeal right (D8).

### N10 · Block confirm — [B in A15]
- What blocking does (they never see you; search hides them).
- Undo in the Blocked list (S2).

### N11 · Fireside (weekly ritual) — [P from M11]
- Time.
- Three opening questions.
- Join.
- Moderator present.
- Ends with a short close.

### N12 · Events: braais, watch-togethers, play-togethers — [P from website copy decisions]
- List by province.
- Detail (where/when, host).
- "I'm coming" (private).
- QR code to join MCSA (no account to view).
- Safety notes (no alcohol pressure, privacy at the event).

### N13 · Share card — [D H13]
- Webinar/lesson/MCSA invite.
- Preview text neutral.
- No sender data, no tracking.

---

## 3. People and connection

### A14 · My profile — [B]
- Name, handle, "here since", province.
- Streak label ("Miss one, nothing breaks.").
- Stats (`st.n`).
- My rooms.
- My grootman (next call).
- Majita across SA.
- Find an expert.
- Saved.
- Learn.
- Your data.
- Settings.

**Redesign items:**
- Fix: display name vs handle.
- [D] "Days you showed up".
- [D] His Net entry.
- [D] Safety plan entry.
- [P] Edit profile.

### N14 · Edit profile — [P]
- Display name (pseudonym rules).
- Bio (short).
- Province.
- Languages.
- Avatar (→ A3).
- Show rooms on profile.

### A15 · Member profile — [B]
- Block.
- Report.
- Name, meta, bio.
- Message button (if unlocked).
- Give Respect.
- Rooms you share.
- Recent posts.
- "No follower counts, no reputation score."

**Redesign items:**
- [D] Invite to my Net.
- [P] Mute.

### A19 · Inbox (DM list) — [B]
- Filters.
- Conversations (name, time, last).
- Locked state.
- Footnote "Only majita you've talked with in a room, or an expert who reached out first. The colour ring is how he's doing today."

**Redesign items:**
- [D] Queued messages marked "not sent yet".
- [D, superseded by Interaction Audit Q12] ~~Mood ring on by default.~~ Now: **hidden unless he shares** (Net, crew or nobody). The check-in screen tells him at the moment he checks in that men he messages see this colour, with the switch right there.
- Fix: footnote says "or an expert who reached out first", but the build says an expert never starts a thread (`dm.ts`; OPEN in the MDR). Copy follows the build until the operator decides.

### A21 · Inbox locked — [B]
- "Inbox opens once you've been in the rooms a bit…".
- "Find a room".

### A20 · Conversation — [B]
- Person + "Met in…".
- Report.
- Messages.
- Safety nudge "If tonight is heavy… Talk to someone".
- Composer.

**Redesign items:**
- [D] Text kept on failure (F9).
- [D] Offline queue.
- [P] Block from the thread.
- [P] Delete for me.
- [D] Delivery states: sent / delivered / **seen** (read receipts on by default, two-way; he can switch them off: Interaction Audit Q13).

### N15 · His Net — manage — [D]
- Members (up to 5 + grootman if both consent).
- Invite by handle.
- Pending invites.
- Remove (silent).
- "What they'll get" preview.
- Leave someone's Net.
- Explain what the Net is and is not.

### N16 · Net invite (received) — [D]
- Who invites.
- What being in a Net means (load, what you'll receive, how to respond).
- Accept / Decline (silent).
- Alert limits.

### N17 · Call my net — [D]
- One big button.
- Optional line he writes.
- Preview of exactly what they'll see.
- Send (queues offline with "not sent yet").
- **The numbers are always visible on this screen.**

### N18 · Incoming Net call (member side) — [D]
- "<handle> asked for support" + his line.
- "How to respond" card: listen, don't judge, numbers, "if he's in danger, call…".
- Message him.
- "I can't right now" (private, no penalty).
- Pointer to the member's own support.

### A25 · My grootman — [B mock-up; §12.6 stop]
- Grootman's story ("not a counsellor").
- Last message.
- Reply.
- "Thursday works".
- Together since.
- Calls.
- "supervised by the mentor team… ask for someone else — no explanation needed."

**Redesign items:**
- Fix: unlabelled calls dots.
- [P] Request a grootman / change grootman (N19).
- [R] Grootman-assisted account recovery.

### N19 · Request / change grootman — [P; §12.6]
- Preferences (language, area, life stage).
- Request.
- Status.
- Change without explanation.

---

## 4. Help and safety

### /help · Crisis card (static, JS-off) — [B]
- Title "Talk to someone now".
- Lines (name, what, number, tap to call).
- Freshness rings.
- Works without account, data, signal or JS.
- ≤50 KB.

**Redesign items:**
- [P] Replace the spinner-like rings with a clear "checked on <date>".
- [D] Dial and verify all numbers (§12.4).
- [D] Youth line once sourced and dialled.
- [P] Read-aloud is not possible with JS off → native `tel:` only.
- [P] "Back to MCSA" link.

### A7 · Crisis routing — [B]
- "What do you need right now?"
- Talk to a human now.
- Text instead of calling.
- I'm not safe right now (raises a Tier-1 ticket if consented).
- Someone else is in danger.
- Go back.

**Redesign items:**
- Fix: put at least one tappable number on this screen (flaw).
- [D] Ticket status line (below the numbers).

### A8 · Help (in-app) — [B]
- Help title.
- "Free. 24 hours."
- Language chips.
- Lines (name, what, number).
- Freshness note.
- Back.

**Redesign items:**
- Fix: the title squeezed by the chips.
- [D] "Not yet checked by phone" copy decision.
- [P] Read-aloud.

### N20 · "Is this you?" — [D]
- After the numbers show: "Is this you, <handle>?"
- Yes → ticket under his account.
- No → anonymous.

### N21 · Ticket status — [D/F-009]
- "Letting a counsellor know. The numbers above work right now."
- "A counsellor has been told."
- "No counsellor is free — use a number above."
- Offline: "Saved on this phone — sends when you have signal."
- All copy UNSIGNED.

### N22 · Someone else is in danger — [B as option; flow P]
- Immediate numbers (police/ambulance).
- What to say.
- Can't stay on the line? Guidance.
- GBV row.
- No account needed.

### N23 · Text instead of calling — [B as option]
- SMS/WhatsApp lines from the verified list.
- [D] Pre-filled SMS that he sends himself (signal-aware delivery).

### N24 · My safety plan — [D, our own design]
Steps:
1. My warning signs.
2. Things I can do on my own.
3. People and places that take my mind off it.
4. People I can ask (→ His Net).
5. Professionals and lines (→ the verified list).
6. Making my space safer.

Features:
- Edit any time.
- Kept encrypted on his phone.
- Read-aloud.
- Quick access from Help.
- Clinician-reviewed wording (UNSIGNED).

### /directory · Help directory — [B]
- Province filter.
- Language filter.
- Records (organisation, service type, verified numbers with dialled date; undialled numbers hidden).
- Empty state.

**Redesign items:**
- [P] Map/list toggle (province-level).
- [D] Offline copy.
- [P] Search.
- [R] FHIR mCSD alignment.

### N25 · Quick-exit target — [D]
- A neutral screen (e.g. a plain note or weather-like page).
- Long-press or back to return (needs the PIN).

---

## 5. Growth and learning

### L1 · Learn — [B]
- "Written by verified experts. Three minutes. No tests, no scores."
- Tracks (title, by, blurb, progress, CTA).
- "Each track is reviewed by a second expert… Finishing one unlocks nothing."

**Redesign items:**
- [D] Spaced-repetition "come back to this".
- [D] Webinars section.
- [P] Download a track for offline.
- [D] Read-aloud.

### L2 · Lesson — [B]
- Title, by, counter, kicker, step title, body.
- "Try tonight".
- Back / Next.

**Redesign items:**
- [D] "Did that help?".
- [D] Read-aloud.
- [P] Save to Saved.
- [P] Share card.

### N26 · Webinars (signed-in) — [D]
- Same as N5, plus save progress.
- Live session schedule [P].
- Q&A submission, moderated [P].

### N27 · My history — "days you showed up" + my trend — [D]
- A calendar of days he came (no reset, no loss).
- A check-in trend he can read, with options ("3 rough weeks — here's what might help").
- Never shared without consent.

---

## 6. Experts (member side)

### A22 · Find an expert — [B]
- "Verified by hand. Free sessions, funded by MCSA."
- Filters.
- Expert cards (name, VERIFIED, role, languages, next slot).
- "No ratings and no reviews…" **(copy to change: men can rate pros; ratings are staff-only for now, 17 Oct; men can't DM experts, they use "Ask an expert" or a booking, 17 Oct)**.

**Redesign items:**
- Fix: test accounts shown; each expert needs their own avatar.
- [D] Rules-based matching (language, province, cost, availability).
- [P] Filter for in-person available (hybrid [D]).

### A23 · Expert profile — [B]
- Name, VERIFIED, role, bio.
- Facts (label/value).
- "How he works".
- Book a session.
- Message.
- "What you say to an expert stays between you…".

**Redesign items:**
- Fix: "name stays off profile" vs "Dr Mokoena · HPCSA".
- [P] Languages, session types, in-person location (area-level).

### A24 · Book a session — [B]
- "45 minutes · free".
- Mode (how would you like to talk).
- Day.
- Time.
- "Miss it and nothing happens…".
- Book.

**Redesign items:**
- Fix: selected vs unavailable look alike; hard-coded dates.
- [D] In-person option.
- [D] SMS reminder (consented).
- [P] Add to calendar.

### N28 · Share my details with this professional — [D]
- Explain why (emergencies, care).
- Fields: real name, location (area), emergency contact.
- Shared with this one professional only.
- Revoke later.
- Consent receipt.

### N29 · My bookings — [P]
- Upcoming/past.
- Reschedule.
- Cancel (no penalty).
- Join session.
- Directions (in-person).

### N30 · Session (member side) — [D hybrid; R in-app]
- Join audio/video.
- Audio-first on a weak signal [D P8].
- Captions [D].
- SASL interpreter option [D].
- End.
- "Did that help?".

---

## 7. Settings, privacy and rights

### S1 · Settings — [B]
- Account (handle, avatar, grootman).
- Privacy & data.
- Notifications ("Once a day, batched").
- Help & safety.
- Language ("Help page always shows all three" → fix to five).
- Appearance ("Light only").
- About (version).
- Log out.

**Redesign items:**
- [D] PIN.
- [D] Quick exit.
- [D] Quiet hours per type.
- [D] Accessibility (N31).
- [D] His Net.
- [D] Safety plan.

### N31 · Accessibility — [D/P]
- Text size.
- Read-aloud voice/speed.
- Reduced motion.
- Captions default.
- SASL clips on/off.
- High-contrast (within the brown system).
- Simplified mode (fewer options per screen) [P].

### N32 · Notifications and quiet hours — [D]
- Per-type switches (rooms, DMs, Net calls, grootman, bookings, lessons, system).
- Quiet hours window per type.
- Lock-screen privacy (neutral text).
- Batching frequency.

### S2 · Privacy centre — [B]
- Four switches ("Same four switches as day one").
- Download your data.
- Blocked.
- Delete your data ("Gone in 30 days. Help page still works after." — fix: deletion wipes the card [F12]).
- "Every access to your data is logged and you can read that log."
- Map sees province only.

**Redesign items:**
- [D] Research switch covers offline telemetry.
- [P] Consent history/receipts.

### N33 · Access log ("who saw what, when") — [B promised; P screen]
- Entries (role, purpose, time — never other men's identities).
- Explanation.

### N34 · Consent receipts / history — [P]
- Each switch change with date and wording version.
- Pending offline changes.

### N35 · Download my data — [B flow; D warning]
- Warning: "This file stays on this phone after you log out. Anyone using the phone can open it."
- Format.
- Limit notice (5 per hour).

### N36 · Delete my account — [B flow]
- What goes and what stays (30-day grace — retention UNSIGNED).
- Confirm by typing.
- [D] Lost-reply re-check, then wipe.
- Done screen (honest about the help card).

### N37 · Blocked list — [B]
- Unblock.

### N38 · Log out — [B; D offline]
- Confirm.
- Offline: "Signing you out fully when you have signal".
- Wipes queue, keys and prefs; keeps the card.

### N39 · Devices and sessions — [P]
- Signed-in devices (coarse).
- Sign out everywhere.

### N40 · Change passphrase / regenerate recovery codes — [B via /recover; P in-settings]

### N41 · About, terms, privacy notice, contact the Information Officer, complaints — [B partial; P full]

---

## 8. Professionals
- **E1 · Professional onboarding [B].** Profession, years, registration number, languages, Continue. "A person reads this, not a model." [P] in-person practice area (hybrid).
- **E2 · Verify credentials [B].** Three documents, upload states, "reviewed by hand within five days, then deleted" (wording vs retention OPEN), Submit. [D] OCR pre-fill of the registration number (new dependency stop). [D] ID + live selfie + reference. Fix the visible internal note.
- **E3 · Verification status [B].** Under review, timeline items, "Preview the expert view", "Read the rooms for now".
- **N42 · Professional agreement and ethics [P]:** crisis protocol, duty of care, records, consent rules; signed in-app.
- **E4 · Expert dashboard [B].** Name, VERIFIED, role, languages; on-call label; rally moments waiting; next session; answered this week; response target; supervision; "No triage colours". [D] on-call toggle + alert settings.
- **/expert · On-call queue [B]:** claimed tickets, tier, lease "Renew by…", "First contact made", "Still with him", returned tickets, check for new tickets, bookings. [D] auto-refresh while on call; [D] push + SMS fallback; [D] never shed under load; [P] "as of" timestamp; [D] double-tap protection.
- **N43 · Ticket detail [B partial; D]:** tier, time since tap, his chosen contact route (F-011 to design), claim, renew lease, first contact, outcome/close (with 30-day hold cap) [D], handover note [D].
- **N44 · Alert settings [D]:** push, SMS fallback, quiet hours (never while on call), test alert.
- **N45 · Availability and roster [P]:** weekly availability, shift caps [D], swap requests.
- **N46 · Bookings management [P]:** requests, accept/decline, reschedule, no-show handling (no penalty to him), SMS reminders [D].
- **E5 · Session thread [B]:** client, session N of M, Start, private note (only you), messages, "flag this thread for supervision". [D] note templates; [D] optional PHQ-9/GAD-7 trend (item 9 → human only); [D] identity details shared by consent (N28).
- **N47 · Session room [R]:** audio/video, audio-first fallback, captions, SASL interpreter, timer, end, notes side-panel.
- **N48 · Supervision [B link; P screen]:** flagged threads, schedule.
- **N49 · Professional profile editor [P]:** bio, how I work, languages, session types, in-person area.
- **N50 · CPD course (after the competition; intention only now) [D]:** modules, completion certificate.
- **N51 · Payments / stipends [R].**

## 9. Grootmen (mentors) — §12.6 design stop
- **N52 · Grootman dashboard [P]:** mentees, next calls, notes (private), escalate to A7 (NODE A14), supervision, Net invitations.
- **N53 · Mentee view (limited) [P]:** what the mentee chose to share, call schedule, "ask for help from the team".
- **N54 · Grootman onboarding and training [P]:** QPR, boundaries, safeguarding, background check (policy, lawyer).

## 10. Moderators
- **D1 · Room health [B].** Rooms, mods, state, signals ("never about one man"), "Quiet rooms get a mentor visit, not a warning." Fix the stat-row wrapping.
- **D2 · Moderator queue (mock-up) [B]:** "Reactive only", stats, filters, items (kind/time/where/text), Remove/Keep/Escalate, rally requests (Open words / Keep to stickers), shift note "You've been on for 1h 40m… Step away any time — the queue holds." Fix the clipped filter chips.
- **/moderate · Reports queue [B]:** "why" gate, rally requests, rally words in review, report items, decisions, AI suggestion on synthetic posts (labelled) [B]. [D] reason presets + auto member notice; [D] claim locks; [D] thread-only context pane; [D] SLA timers; [D] keyboard flow (WCAG 2.1.4).
- **/review · Distress queue [B]:** "why" gate, items (time, handle, post, categories "a word-list match, not a judgement"), "Mark reviewed" only. [D] collapsed by default + reveal; [D] F-008 outcomes; [D] tier-then-age order; [D] 1 h re-surface.
- **D3 · Escalation [B]:** case, what was reported, context, where it goes (Room moderator / Safety team / Outside help), trail, Record decision. Fix the squashed button. [D] statutory-report route (N55).
- **N55 · Statutory report [D, UNSIGNED]:** type (child / disabled or older person / sexual offence / child abuse material), facts, staff decision, logged; lawyer-approved wording.
- **N56 · Appeals queue [D]:** structured appeal answers, decide, member told.
- **N57 · QA second review [D]:** blind re-review sample, agreement log.
- **N58 · Shift: exposure counter, break prompt, end-of-shift check-in [D].**
- **N59 · Moderators' room (private peer space) [D].**
- **N60 · Room requests approval [P].**
- **N61 · Moderator onboarding and training (QPR, runbook sign-off) [D/P].**

## 11. Administrators
- **N62 · Admin cockpit [D]:** three queues: incidents, rights requests, audit review; published response hours.
- **N63 · Incident doc [D]:** roles (command+comms / ops), timeline, status.
- **N64 · Breach flow [D]:** suspected-at clock, eServices pre-fill, member notice, delay reasons.
- **N65 · Rights requests [D]:** Form 1/2 intake, 30-day timers, cross-store deletion progress, PAIA annual counts.
- **/verify · Verify experts [B]:** "why" gate, items, documents, registration ("phone the council"), decision + note. [D] OCR pre-fill.
- **N66 · Roster and staffing [D]:** Erlang C target, rota solver, forecast (Holt-Winters), simulator.
- **N67 · System health [B monitors; D views]:** Block M detectors, anomalies (CUSUM), telemetry clusters, sync-failure charts.
- **N68 · Data releases [D]:** two-person approval, disclosure checks (k ≥ 10, rounding, secondary suppression), release register.
- **N69 · Transparency report builder [D].**
- **N70 · Content management [P]:** lessons, webinars, events, directory verification CSV, crisis-number dial log [B CSV].
- **N71 · Clinical rules status [B banner; P screen]:** signed/unsigned, by whom, when.
- **N72 · Staff and roles [P]:** invite moderators, grootmen and professionals; role changes (with session rotation [B]).
- **N73 · Audit chain verify [B tool; P screen].**

## 12. Institutions
- **N74 · Open indicators (Tier 0) [D]:** public, accessible tables, methodology link.
- **N75 · Sponsor dashboard (Tier 1) [D]:** own cohort only, suppressed cells shown as "*" with the reason.
- **N76 · Research request (Tier 2, later) [R]:** ethics approval upload, code submission, output checking.
- **N77 · Methodology and disclosure policy [D].**
- **N78 · Public release register and transparency report [D].**

## 13. System states (every screen inherits these)
- **N79 · Offline / queued / not sent [D].**
- **N80 · Needs signal** (sign-in, booking, upload) **[D].**
- **N81 · Busy (load-shed) page** with the help link **[B].**
- **+error · "Something went wrong"** [B] → redesign to H2: what happened, is it safe, what next, plus help.
- **N82 · Update available [P].**
- **N83 · Storage cleared by the phone [P].**
- **N84 · Maintenance [P]** — help card unaffected.
- **N85 · Empty states** for every list (feed, rooms, inbox, saved, notifications, experts, bookings, Net, queues) **[B some; D all].**

---

## Counts (for planning)
- Mock-up screens: **40** (A0–A26, L1–L2, S1–S2, E1–E5, D1–D3, plus overlays A6/A9 and A21).
- Native pages: **11** (/help, /signin, /signin/next, /mfa, /mfa/enrol, /recover, /directory, /expert, /review, /moderate, /verify, + error).
- New screens listed here: **N1–N85**, of which about 60 are decided [D] and the rest proposed [P] or roadmap [R].
