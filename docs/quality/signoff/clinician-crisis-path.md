# Clinician sign-off: the crisis path

**Status: NOT SIGNED.** Nothing in this file has been reviewed by a clinician. The build never marks any item signed; only the clinician does, in writing, item by item (CLAUDE.md §2, §13; Appendix #4).

Started 10 Nov 2026 by session A (post-demo prompt, workstream 1, item 7). Each item names: where it lives, what it says today, and the decision needed. Values are read from the files, never retyped here: open the file to see the value.

## 1. The help card: what each organisation does (L304, new 10 Nov)

Where: `docs/extracted/overrides/crisis-lines.override.json` (field `what`), rendered on `/help` and the app's help screen.

| Row | Words on the card | Source the words came from |
|---|---|---|
| SADAG Suicide Crisis Line | Talk to a trained counsellor. SADAG is a mental health NGO. | sadag.org, Suicide page and About |
| Cipla Mental Health Helpline (via SADAG) | Talk. Mental health support. A helpline listed by SADAG. | sadag.org home page (no description of this line given) |
| SADAG WhatsApp | Text instead of calling. From SADAG, a mental health NGO. | sadag.org home page, WhatsApp numbers |
| LifeLine | Talk to a trained professional: trauma, suicide, relationships and more. | lifelinesa.co.za, About and home page |
| GBV Command Centre | Violence or abuse at home. Social workers answer and can connect you to the police. | gbv.org.za/about-us |

Decide: are these words safe and accurate for a man in crisis? Should any line say less, or point a man to a different row first? (No hours or cost are shown until a person confirms them by phone: CLAUDE.md §12.4.)

Raised by the 10 Nov review, for the clinician (and the operator, who approved the drafts as written):
- GBV: "Social workers answer" is stronger than its source ("employs social workers"); it can read as if a social worker always picks up. A closer wording would be "Staffed by social workers."
- LifeLine: "Talk to a trained professional" matches its source, but in a crisis it can read as a promise of who will answer.
- "NGO" (SADAG rows) is not plain language for a man in crisis.
- The in-app help screen's "Free. 24 hours." under the heading was dropped on 10 Nov (same rule); a saved demo item still says "talk, 24 hours, free" (demo data on the Saved screen, `src/lib/mockup/logic.js`).

## 2. Values the crisis path runs on, all marked ⟦CLINICIAN-UNSIGNED⟧ today

| File | What it decides |
|---|---|
| `config/triage.v0.json` | The severity tier for each source (e.g. "I'm not safe", a heavy check-in, a lexicon match); which check-in faces escalate (`checkinEscalates`); the Tier-1 timeout before fallback |
| `config/lexicon.v2.json` | The words and idioms that pre-sort a post to the human queue (they never block a post or decide anything). The words about suicide and self-harm are signed on their own page: `clinician-suicide-words.md` |
| `config/crisis-retry.v0.json` | How often the phone retries "I'm not safe" while open; `lateTicketMaxAgeSeconds` (whether a very late request is still raised); `sayLateFromSeconds` (60): from how long a wait on his phone you are told that he pressed earlier; `earlyTapMinutes` (10): for how long he is still asked about a press made before the app had started; `samePressMinutes` (10): pressed again within this time, on a phone that keeps nothing and after a try that may have arrived, it is the same request and not a second one; `sameCheckinMinutes` (10): the same for a check-in: the same heavy face again within this time makes no second ticket, even if the first one is closed by then |
| `config/crisis-ticket-lifecycle.v0.json` | The claim lease (600 s), what "first contact made" and "still with him" mean, and when a lapsed claim returns to the queue |
| `config/copy-overrides.v0.json` | The plain lines a man sees on the crisis path ("Sent to the on-call team", "Saved on this phone, not sent yet", the heavy-day card) |

Decide each value, in writing, with the date.

### The word list, version 2 (25 Dec): 47 new English terms for suicide and self-harm, none read by a clinician yet

They are live and marked as not signed. The words, the ones left out, the mistakes they make and the questions for you are on one page: `clinician-suicide-words.md`.

## 3. Behaviour that needs a clinical judgement

1. A heavy check-in raises a ticket that is never Tier 1 on a tap alone. Is that right?
2. With no signal when the app opens (L309, the offline session hint, operator 10 Nov): if he was signed in on this phone, "I'm not safe" shows the numbers first, then asks him the in-the-moment question (the phone cannot know his Crisis-features switch offline). A Yes keeps the request, encrypted, and sends it when signal returns. If the server then says he is signed out, he sees: "Not sent: you're signed out on this phone. Please use a number above now." (`ticketSignedOut`, new, unsigned). Is asking him again offline right, even when his switch was on? Are the words right?
3. Unassessed tickets (no tier) sort after Tier 2 and 3 in the expert's queue and are not counted on its line (L301). Should they count, or sort higher?
4. Whether checking the queue by hand (no phone is alerted until a paid provider is approved) is acceptable beyond a synthetic demo.
5. **#44 the care thread (A1-13).** A man's own consented Tier-1 "I'm not safe" opens a thread; the claiming expert reads it (with a reason, logged) and answers. Loop 1 is server-only, with NO member-facing copy yet, and no AI or lexicon on any message. 'Seen by a counsellor' is NOT built. For you: is a one-to-one thread with the on-call expert the right shape for a man in a Tier-1 moment, what opening/holding/closing words should it carry, and should the expert see his earlier check-ins or ticket text in it? All of its wording, when written, is unsigned until you sign it.
6. **What you read about a request that waited on his phone (L948).** On the waiting list and beside a man you hold: "This waited on his phone before it reached us. It is from (the day and time he pressed).", or "This waited on his phone before it reached us. We can't tell for how long." Are these the right words, and is a minute the right point to start saying it? If he was asked about it later, one of these follows: "He said yes to sending it: (day and time)." or "He said yes to sending it after that." (when that time isn't known). So a man who is there now is not read as yesterday's.
7. **Every line he reads about his request, and every question he is asked first.** Each of these keys in `config/copy-overrides.v0.json` is marked not signed (a test fails when one is missing here): `ticketAlerted`, `ticketTaken`, `ticketNobodyYet`, `ticketClosed`, `ticketLinkTaken`, `ticketStillNamed`, `ticketDemo`, `askNowWho`, `askNowNotHim`, `askNowNotHimUnknown`, `ticketSending`, `ticketSentNoName`, `ticketSentNoReply`, `ticketLink`, `ticketQueued`, `ticketSignedOut`, `ticketNotSaved`, `ticketNotTaken`, `ticketNotSure`, `ticketQueuedOurs`, `ticketQueuedNotSure`, `ticketQueuedOther`, `ticketSentNamed`, `askNowKept`, `askNowAgain`, `askNowNoName`, `askNowGone`, `helpTrying`, `helpLeaving`, `ticketNameStays`, `ticketNotTried`, `askNowEarly`, `askNowQuestion`, `askNowYes`, `askNowNo`. New and the build's own words since 27 Dec (L946): `ticketQueuedOurs`, `ticketQueuedNotSure`, `ticketQueuedOther`, `ticketSentNamed`, `ticketNameStays`, `ticketNotTaken`, `ticketNotSure`, `ticketNotTried`, `askNowKept`, `askNowAgain`, `askNowNoName`, `askNowGone`, `helpTrying` (an older one he said yes to is on its way), `helpLeaving` (he logged out, asked for a person, and leaves the page before it went: said once, and the second time he leaves, the request stops). Do they send him to a number soon enough, and is "use a number above now" the right order to give?
8. **Lines outside that file, also the build's own words (28 Dec).** A kept request that is refused for good: `HELP_REFUSED_LINE` in `src/lib/MockupApp.svelte`. The page he gets when the app is too busy, now with the numbers on it: `busyPage` in `src/lib/offline-fallback.ts`. At log-out, when something still waits on his phone, or his request for a person may not have gone: `src/lib/LogOutPanel.svelte`. The page that lists what his phone still has to send: `src/routes/settings/waiting/+page.svelte`. Signed out with his request kept (`HELP_KEPT_LINE`), or with something kept that he is not told the name of (`WAITING_LINE`, `REMOVED_LINE`): `src/lib/MockupApp.svelte`. Logging out while his request is on its way (`CLEARED_LINE`, `STOPPED_LINE`): the same file. What he reads once an old request has gone, also when we can't tell how old it is: `src/routes/api/crisis/tickets/+server.ts`.
9. **A request left on his phone from an earlier visit (L946).** What the operator decided (23 Dec) is only that such a request is not sent without his name, and goes under his name once he has signed in. Three cases (tested in `tests/e2e/kept-help-consent-order.spec.ts`), and a question on each: **(a) His yes to Crisis features stands**, or he had already said yes to this request: it goes at once when he is signed in, without a question, however old it is, and he then reads that it went and how old it was. Is that right for one that is hours or days old? **(b) That yes is missing or was not taken**: he is asked first (`askNowKept`), which is the build's own proposal and waits for the operator. If he doesn't answer, nobody is told, however long it waits. Turning Crisis features on instead, here or on another phone, also sends it as his without a question. If he presses "I'm not safe" meanwhile, that is a new request, and the old one waits for the next time he opens the app. Should one like this be asked about, or go without a name? **(c) He had said "I'm not him"** about it, and it could not go then: it goes later without a name, as he was told. Is that still right hours or days later?

## 4. Privacy facts for the clinician and the lawyer together

- For the lawyer: when a yes he gave on his phone reaches us but does not count (a later no, or an age we can't know), the switch goes back to off and he reads which choice is still off (`yesLine` in `src/lib/MockupApp.svelte`). A yes of unknown age is accepted for one request only, never for a standing choice (tested in `tests/tier1/wait-not-known.test.ts`). Is that a fair record of consent?
- For the lawyer: when a request for a person sits unsent on a phone, that phone reports it with no name: the kind of phone, how long in steps, and the quarter of an hour. Those lines can be read in the order they came in, by the database's owner and by the app's own counting and monitoring accounts, and phone reports of other kinds carry an exact time, so somebody watching that table could work out about when it was sent. His data file says that this line exists and that we can't tell which is his (`notice` in `src/lib/server/rights.ts`). Whoever runs the database could still guess, on a quiet night. Is the line personal information, and is what his file says enough?
- A heavy check-in writes a ticket row and an audit pair, so anyone who can read those knows the mood was an escalating one (L303). This is by design (the human queue must see it).
