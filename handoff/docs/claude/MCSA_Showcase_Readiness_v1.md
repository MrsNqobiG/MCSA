# MCSA — Showcase Readiness v1 (17 Oct 2026)

Status: AUDIT + PLAN. Nothing in this document has been fixed yet, apart from L88 (cold open offline). Sources: four documents the operator supplied, a read-only audit of the client code, screenshots of every screen (76 PNGs in `outputs/screens/`), and a process × scenario gap matrix built from the repo's own documents.

## 0. Limits, stated first
- **Nothing in this audit has been run on a real phone or a real network.** All offline and flaky-network behaviour comes from reading the code or from test-browser emulation.
- **The code flaws (F1–F29) come from reading the code.** I checked F1, F4, F9 and the queue's item format myself. The rest come from an audit pass and carry file:line references, but **no test triggers them yet**.
- **Visual flaws come from screenshots** at 360×780 in Chromium headless. I opened the worst three myself: the escalation button, the stickers, and the offline first visit. A real phone may render differently.
- **The experts-list flaw is partly an artefact of this environment.** This cloud database also ran the e2e tests, which leave test accounts behind. The underlying risk is real: live data replaces the seeded list, so whatever database the demo uses will show up there.
- **Paper evidence is thin.** Two master's theses, one 7-person workshop paper and a Palantir brochure. Useful patterns, but no strong evidence base. Vanhala's browser-support claims date from 2017.
- **Competition dates and Stage 2/3 format are unknown.** Nothing here can promise "flawless". The bar is: every demo step passes an automated test under true no-signal, and the demo is rehearsed on the operator's phone.

---

## 1. The story: what we can truthfully say, and when

**One line:** *MCSA is built for the man with no data: help never waits, nothing he does is lost or pretended, and a human, never an algorithm, decides when he's in danger.*

| Pillar | Judging criterion it serves | True today? | True after |
|---|---|---|---|
| **Help never waits.** The crisis card is under 50 KB, works with JavaScript off and with no signal, and is three taps from every screen | Clinical Utility; Technical Robustness | **Yes** (CI-tested; L88 adds a cold open) | — |
| **The app works with no signal** | Technical Robustness; Usability | **Partly.** It opens offline (L88), but he counts as signed out, so nothing he does is saved (F1) | U3 offline session, U4 posts/DMs queued, U13 one-time IDs |
| **Nothing lost, nothing pretended.** Every action is either confirmed by the server or labelled "saved on this phone, not sent yet" | Usability; Robustness | **No.** Rally words and DMs are erased before sending (F9); posts and reactions fail silently (F25); 4xx refusals are silent (F5) | Fix F5, F9, F25 + status line |
| **A human decides.** No AI or classifier on the crisis path; a lexicon only pre-sorts | Innovation; Clinical Utility | **Yes, mechanically** (ai-boundary audit). Clinically unsigned | Clinician sign-off |
| **Privacy by design, not by promise.** Six walled-off data stores, encrypted clinical fields, a tamper-evident audit log | Security | **Yes** (audits + tests). Not externally tested | Pen-test (outside scope) |
| **Honest numbers.** The lexicon caught 44 of 91 synthetic distress posts (48%); 0% on misspelt and SMS-style posts | Innovation (credibility) | **Yes**, and it must be presented as lexicon, not AI | — |
| **Measured under bad signal.** How long queued items wait, how many actions completed offline, data saved | Scalability; Robustness | **No.** No field data exists | §4 below + a pilot |

**Must NOT be said:**
- "works fully offline" (until U3/U4/U13 land);
- "AI pre-sort";
- "accessible";
- "verified helplines" (until the §12.4 re-dial);
- "a counsellor will call you";
- "hosted in South Africa" (not deployed);
- "Palantir-grade".

---

## 2. Every flaw found, by priority

### 2a. Demo-blocking (a judge would see it)
| # | Flaw | Where | Evidence |
|---|---|---|---|
| V1 | Stickers are placeholder hatched boxes with monospace "I hear you · 1…8" | sticker overlay | screenshot (checked) |
| V2 | "Record decision" button squashed; the text overflows the pill | escalation (D2) | screenshot (checked) |
| V3 | Experts list shows test accounts as VERIFIED, all with one face; one badge spills out of its card | experts | screenshot + code: live list replaces seeded list |
| V4 | Better Man Journey room description runs out of its card and is cut off | rooms | screenshot |
| V5 | First visit, then no signal: asking for Home shows Landing with **24 broken-image avatars**. Works after a second online visit | offline | screenshot (checked) |
| F1 | Opened with no signal, he's treated as signed out. A mood tap says "Sharp. See you tomorrow." but **nothing is saved or queued** | `wire.js:399` `if (host.signedIn()) host.saveCheckin(m.id)` | code (checked) |
| F2 | After signal returns, the app never re-checks the session; he stays "signed out" until a reload | `MockupApp.svelte` `/api/me` once; `online` listener only on the signed-in branch | code |
| C1 | The landing logo is a shield with a cross, not the MCSA logo the operator supplied (a cross may also read as religious) | landing | screenshot |

### 2b. Serious (safety, privacy, or truthfulness)
| # | Flaw | Where |
|---|---|---|
| F3 | **A queued write can land in the wrong account.** Queue items carry no account id; on a shared phone, his queued mood or consent can be sent under the next man's session | `offline-queue.js` item `{path, body, queuedAt}` (checked) |
| F4 | **Log-out with no signal leaves him signed in.** The sign-out error is swallowed, the phone is wiped locally, and the cookie and server session survive | `MockupApp.svelte:238` (checked) |
| F5 | Saves refused with 401/403/400 fail silently, so a withdrawn consent looks withdrawn but isn't recorded (POPIA s11(2)(b)) | `saveOrQueue` |
| F6 | Sign-up on a line that drops the reply: the account exists, the recovery codes were never seen, and a retry says "handle taken" | `submitJoin` |
| F7 | Form posts (sign-in, recovery, MFA, every staff decision) with no signal hit the browser's error page, with no help link | `service-worker.ts` ignores non-GET |
| F8 | Staff pages slower than 6 s show the member crisis card instead, and the logged "why" may be logged twice | SW navigate fallback |
| F9 | Rally words and DMs are erased before sending; a failed DM shows the booking-failed line | `wire.js:257`, `:286` (rally checked) |
| F10 | A DM thread or rally that fails to load stays stuck until a reload | `pendingDm`/`pendingRally` never reset |
| F11 | A queued consent withdrawal can arrive after an "I'm not safe" tap that read the old switch, so a ticket is raised against his latest choice | flush vs `/api/me` ordering |
| F12 | After account deletion, the copy says "The help page keeps working", but the wipe deletes the crisis card cache | `MockupApp.svelte:525` vs `wipeDevice` |
| F13 | No `navigator.storage.persist()`. The browser can evict the crisis card, the queue and the worker; Safari after 7 days unused in a tab (platform claim, medium confidence) | grep: none |
| F14 | Worker install is all-or-nothing: one failed asset on a flaky first visit means no offline mode at all, and every retry downloads about 0.9 MB again | `shell.addAll` |
| F15 | Staff forms can double-submit. A second Claim tells the expert "Another expert claimed this ticket first" about his own claim | plain forms; `triage.ts:82` |
| F16 | Under load-shedding, `/api/me` is shed, so a consenting man counts as signed out and no ticket is raised, although the ticket API is never shed | `load-shed.v0.json` |
| G1 | Nobody is paged for a Tier-1 ticket. The expert must press "Check for new tickets"; alerts are log lines | `expert/+page.svelte:58`; HONESTY_REPORT M1 |
| G2 | Nothing ever closes a ticket, and an open ticket holds account deletion, so s24 deletion can be blocked forever | `crisis-ticket-lifecycle.v0.json` knownGap; `retention.v0.json` |
| G3 | A resent "heavy" check-in raises a second ticket; `/api/checkin` has no rate limit | `checkin.ts` (no idempotency) |
| G4 | Language choice resets on every open, the crisis moment included | `wire.js:172` (memory only) |
| T1 | **Tests passing for the wrong reason:** `slow-network.spec.ts:195` (drop mid-request) passes whether or not the drop happens. WebKit/iOS has **no offline proof** at all (worker blocked in those projects) | test review |

### 2c. Visual, serious
- **home:** "Report" chip clipped; rally request on an expert's own post; "Your rooms first" shows a room he isn't in.
- **composer:** placeholder text in a monospace font.
- **crisis:** no tappable number on the screen itself.
- **help:** the freshness rings look like loading spinners and don't line up; "Not yet checked by phone" is shown to a man in crisis.
- **room:** a big "Report" button on every message, contradicting "long press to report"; shows JOIN although his profile lists the room.
- **map:** labels collide with the coastline and dots.
- **saved:** SADAG shown with a doctor's face.
- **roomSettings:** settings toggled on next to "Join this room".
- **book:** "selected" and "unavailable" look alike; dates are hard-coded ("Mon 15 – Fri 19" — wrong for Oct 2026).
- **learn:** Nomsa (a woman) shown with a male avatar.
- **pro2:** internal note visible: "how long is pending sign-off".
- **directory:** "No organisations have been checked yet".

### 2d. Minor (visual + code)
- **Visual:** two illustration styles mixed on landing; "Eyewe…" tab cut off; "all three languages" copy vs 5 chips; unlabelled A/C/R/M badges; display name vs handle mismatch; missing HELP on pro1/pro2/session; mod filter chips clipped; health stats wrap; no "create account" link on /signin and /recover; inconsistent side padding.
- **Code (F17–F29):**
  - bookings and reports can duplicate; deletion says "failed" when it worked;
  - lost recovery-code regeneration;
  - uploads capped at 30 s (a 1 MB file can't finish on harsh 2G);
  - worker fetches with no timeout (`/help` with no cached copy, avatars, stalled page bodies);
  - every `/?…` address adds a cached page;
  - a release mid-session replays a fixed CSP nonce in the cached page;
  - IndexedDB has no `onblocked`;
  - Safari private mode makes "goes through next time" false;
  - passkey network failures are reported as "cancelled";
  - offline panels cover the Help tab;
  - a first visit straight to `/help` never registers the worker;
  - no retry on a connected-but-hanging line.

### 2e. What looks strong (keep for the demo)
- Coherent warm palette and type.
- Plain-language POPIA screen.
- The check-in sheet.
- Member, expert and grootman profiles.
- Lesson and privacy centre.
- Moderator and escalation content.
- The "Inbox locked" empty state.
- Tappable, dated help numbers.
- DEMO DATA badge everywhere seeded content appears.

---

## 3. What the four documents add (quotes in the source report)
- **Test emulation must reach the service worker too** (Wasinger p.45). We confirmed this independently on 17 Oct (L88).
- **Client-generated UUIDs + server dedupe** (Vanhala pp.29, 39). This is our idempotency unit U13.
- **Delete a queue item only after server confirmation; resume after a mid-sync drop** (Wasinger p.49). We do the first. Mid-sync loss is untested here, as it was in the thesis (p.52).
- **Per-item "not synced" indicator + a global status bar** (Wasinger pp.8, 48). Both theses list the missing indicator as a failure (Vanhala p.38).
- **Request persistent storage; data may be evicted** (Wasinger p.5; Vanhala p.12). This is F13.
- **Tag records synced late so they don't distort metrics** (Wasinger p.38). This is §4 below.
- **Record the time of the action on the phone, not the time of arrival** (Vanhala p.19).
- **Multi-tab overwrite of pending changes** (Vanhala p.39). Not tested in MCSA.
- **Background Sync is Chrome-only** (Vanhala p.9, 2017). Supports flushing on app open; at most an Android-only extra.
- **Don't copy:** Wasinger's "simulated success response" for offline writes (p.8) — it would mean pretending something was sent. Also his rule that the app doesn't work offline until login (p.7) — the help card must never need an account.
- **Palantir:** a brochure. It describes no mechanisms, so it has no engineering weight. Its ideas worth borrowing are the always-visible status banner and markings that follow every copy.

---

## 4. Data collected while offline or on a flaky line (proposal; needs the decisions in §6)
**Purpose:** prove resilience with field numbers (Robustness, Scalability) and find where men get stuck. **Rule: content-free.** No message, mood, room or identity is ever logged.

**Events on the phone, each with a phone-side timestamp** (bucketed to the hour):
- app opened (online / offline / no session);
- request timed out (route class only: feed, post, check-in…);
- item saved for later (type only);
- item delivered (+ how long it waited, bucketed);
- item dropped (why);
- offline spell length (bucketed);
- worker install failed;
- storage evicted (detected on open);
- connection type where the browser exposes it (Chromium only), else unknown;
- device class (android / ios / desktop).

**Storage:** in the encrypted queue, as one more item type. Sent with the next flush and **tagged "arrived late"**. The server writes to the de-identified analytics store **only**, with no account id and a coarse time.

**Reporting rule:** never show a number from fewer than k men (k is an operator decision; 5 is common practice — a judgement, not a sourced value).

**Builds on:** the existing content-free beacon (`/api/telemetry/net`) and Block M monitors.

**Demo payoff:** a live "resilience panel" for judges:
- actions completed with no signal;
- median wait before delivery;
- zero items shown as sent before the server said so.

---

## 5. Non-LLM AI and algorithms that could help (none on the crisis decision)
Rule kept: no AI or ML makes any crisis or safety decision (CLAUDE.md §2 LOCKED). Everything below is either deterministic or sits off the crisis path, and anything touching his content runs **on his phone** and is never stored.

| # | Technique (type) | What it does for MCSA | Crisis path? | Risk / decision |
|---|---|---|---|---|
| 1 | **Spelling-tolerant matching** (edit distance, phonetic keys, SMS normalisation; deterministic) | Lifts the lexicon pre-sort's 0% on misspelt and SMS-style posts; G1 proposal exists | Pre-sort only (raises a human queue item, never decides) | Clinician must sign; measure false matches |
| 2 | **Network-quality estimation** (moving averages of response time and success rate; a simple filter) | Switches to "text-only / no avatars" on bad links; spaces retries | No | Low |
| 3 | **Backoff with jitter** (algorithm) | Retries without hammering the server on reconnect | Used by the ticket retry schedule (F-009) | Schedule is an operator item |
| 4 | **Statistical anomaly detection** (EWMA / CUSUM control charts; extends Block M's 10 detectors) | Spots a sync-failure spike, a backlog, an unclaimed-ticket trend | Monitors it, never decides | Thresholds are operator values |
| 5 | **Queueing theory** (Erlang C) + **rota optimisation** (integer programming) | How many on-call experts per hour to answer within N seconds; builds the roster; `roster-sim` exists | Staffing, not decisions | Needs real demand data |
| 6 | **Demand forecasting** (seasonal time series, e.g. Holt-Winters) on de-identified counts | Predicts busy hours (month-end, holidays) for staffing | No | Needs data + k-thresholds |
| 7 | **Near-duplicate detection** (MinHash / SimHash) | Catches copy-paste spam floods and fake-distress floods; dedupes the directory | No; flags for humans | Low |
| 8 | **Bot and abuse heuristics** (velocity rules, rate statistics) | Slows fake accounts without blocking help | Never on the help route | Low |
| 9 | **Privacy maths** (k-anonymity thresholds; optionally differential privacy for published stats) | Lets us publish impact numbers without exposing anyone | No | Strong for judges |
| 10 | **Spaced repetition** (SM-2 algorithm) | Brings back Learn lessons at the right time | No | Low |
| 11 | **Rules-based matching** (language, province, cost, availability) | Expert and directory matching; already designed as "no profiling" | No | — |
| 12 | **On-device read-aloud** (the phone's built-in text-to-speech, via the browser) | Low-literacy and visually impaired access to help and lessons | Read-aloud of the card is access, not a decision | Whether voices work offline varies by phone (unverified); never sends text to a server |
| 13 | **On-device room suggestion** (keyword match against room descriptions while he types, deterministic) | "This might fit Fatherhood" in the composer | No | Ephemeral only, never stored (no profiling) |

**Not recommended:**
- machine translation of men's words (it reads his content; UI translation by machine is banned by CLAUDE.md §9);
- sentiment or emotion classifiers on posts (ML on crisis-adjacent content);
- on-device speech-to-text models (too heavy for low-end phones; the keyboard's own dictation already exists);
- recommendation engines trained on behaviour (profiling).

---

## 6. Decisions needed: the full question bank
Owner in brackets. The four demo-critical ones are asked in chat first.

**Demo**
1. [Op] When a judge taps "I'm not safe", who receives the ticket? (a) a demo expert signed in on a second phone/laptop; (b) no ticket in demo mode; (c) your own phone.
2. [Op] How does an on-call expert learn of a ticket? (a) auto-refresh while on call; (b) Web Push (new dependency); (c) SMS/WhatsApp (cost, s72); (d) manual, said on stage.
3. [Op] Stickers: (a) commission art; (b) hide the sticker button for the demo; (c) I draw simple original stickers now (placeholder-grade).
4. [Op] Landing logo: your MCSA logo instead of the shield-and-cross?
5. [Op] After the backup roster also times out, what does he see? (a) nothing (today); (b) "No counsellor is free — use a number above"; (c) say up front that a counsellor may not be free.
6. [Op] Clinical sign-off for the demo: (a) demo mode with a spoken caveat; (b) a named clinician signs via `tools/sign-clinical.mjs` first.

**Offline / flaky**
7. [Op] Offline data collection (§4): which consent covers it? (a) "app experience" (on by default); (b) "research" (opt-in); (c) a new switch.
8. [Op] The k threshold for publishing numbers (e.g. 5).
9. [Op] Log-out with no signal: (a) block and say so; (b) finish when signal returns and say "not fully signed out yet"; (c) shorter server sessions.
10. [Op] Shared phone: should "I'm not safe" attach the signed-in account? (a) always anonymous; (b) "Is this you, <handle>?" after the numbers; (c) as is.
11. [Op] First visit on a flaky line: (a) cache the landing avatars on install (about 0.5 MB; data cost); (b) show initials/placeholder art offline; (c) keep as is.
12. [Op] Check-ins: (a) one per day per account on the server; (b) one-time ID per tap; (c) many, with tickets merged.
13. [Op] Staff pages under load: exempt `/expert` from shedding?
14. [Op] Language choice: remember on the phone (allowed by Gate 0.5)?

**Lifecycle / legal**
15. [Clinician] What closes a ticket? [Lawyer] Maximum hold on deletion?
16. [Op] Lost deletion reply: wipe anyway once he confirms, or re-check on retry?
17. [Op] Lost sign-up reply: re-show the same codes for N minutes, or on first sign-in?
18. [Op/Lawyer] Under-18 disclosure: what do moderators do? Is a youth line to be sourced and dialled?
19. [Op] The export file on a shared phone: warn, or omit clinical fields by default?
20. [Op] How long may a distress item or booking wait before re-surfacing or paging?

**Already-open items** (full list in the gap report, grouped by operator / clinician / lawyer / GBV reviewer / native speaker):
- F-008 outcomes;
- mentorship (A25);
- the expert-may-message-first question;
- the ASVS items (recovery vs second factor, idle timeout, flood design);
- retention durations;
- the §12.4 dial of 7 numbers;
- the Fly deploy;
- language strings;
- lexicon sign-off.

---

## 7. Build order proposed (each a ledger loop, test first)
1. **Demo visuals:** V2, V4, V3, C1, then the serious visual list (one fix per loop).
2. **F1 + F2:** offline session snapshot + re-check on reconnect (approved).
3. **U13:** one-time IDs on every queued write (precondition for 4).
4. **F9/F25 + U4:** queue posts, DMs, rally words, reactions; never clear text before it's saved.
5. **F3:** account-bound queue items; wipe on account change.
6. **F5:** surface 4xx refusals.
7. **F4:** log-out with no signal.
8. **Status line:** offline / "N saved, not sent".
9. **F13 + F14:** persistent storage request; resilient install.
10. **F-009 A+B:** the crisis ticket (clinician lines UNSIGNED).
11. **§4 data collection** (after decision 7).
12. **The installable icon** from the operator's logo.
13. **T1:** fix tests passing for the wrong reason; add mid-sync-loss and multi-tab tests; find a WebKit offline proof.
14. **The four-condition test set** (no signal / lie-fi / drop mid-request / slow 2G) across 5 browsers, then a rehearsal on the operator's phone.

---

## 8. Operator decisions, 17 Oct (all §6 questions answered)
- **Q1, demo ticket:** a seeded demo expert, signed in on a second device, claims it live, with the audit trail shown.
- **Q3, stickers:** the operator will commission art. Until it lands, the sticker button stays hidden in the demo build.
- **Q4, logo:** use the operator's MCSA logo. The figures-and-M mark goes on landing and the app icon; the full logo goes on the splash. It replaces the shield-and-cross.
- **Q7, offline data:** covered by the existing **"research" switch (opt-in)**. Content-free events only (§4).
- **Q2, expert alert:** the claim screen auto-refreshes while the expert is on call, with no new service.
- **Q5, nobody free:** when both rosters time out, he sees "No counsellor is free — use a number above". The app reads the ticket's state. Copy is clinician-UNSIGNED.
- **Q6, clinical sign-off:** the demo runs in demo mode (rules marked unsigned), and this is said on stage.
- **Q8, smallest group:** never show a number from fewer than **10** men.
- **Q9, log-out with no signal:** the phone is wiped now and the screen shows "Signing you out fully when you have signal". On the next connection, the server session is ended before anything else.
- **Q10, shared phone:** the numbers show first, then "Is this you, <handle>?". Yes sends the ticket under his account; no sends it anonymously.
- **Q11, first visit then offline:** simple placeholder art (coloured circles / initials) when a picture isn't saved. No extra data.
- **Q12, check-ins:** a one-time ID per tap, so repeats are ignored; he can still check in again later.
- **Q13, staff under load:** `/expert` is never shed, the same as the help card and the ticket API.
- **Q14, language:** remembered on the phone.
- **Q15, closing tickets:** the claiming expert records an outcome to close it. The deletion hold is capped at **30 days** (placeholder; clinician and lawyer to sign; UNSIGNED).
- **Q16, deletion reply lost:** on a retry or the next open, the app asks the server whether deletion is pending. If yes, it wipes the phone and says so.
- **Q17, sign-up reply lost:** a retry with the same handle and passphrase within **10 minutes** re-shows the same codes and signs him in.
- **Q18, under 18:** moderators pause the account, send a kind message and show youth resources. **A youth line must first be sourced from a primary source and dialled by a human (§12.4) — none is in the verified list.** Until then, the general help card is shown.
- **Q19, export file:** warn before downloading: "This file stays on this phone after you log out. Anyone using the phone can open it."
- **Q20, wait limits:** a flagged distress item re-surfaces after **1 h**, an unconfirmed booking after **48 h**, and the operator is alerted. Placeholders, UNSIGNED.
- **Every §6 question now has an answer.** The values marked UNSIGNED or placeholder still need a clinician or lawyer to sign (operator rule, 17 Oct: build now, mark unsigned, sign before real users).
