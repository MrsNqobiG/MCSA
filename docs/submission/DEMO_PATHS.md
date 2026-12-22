# MCSA — demo paths, one per role (Phase 4; demo 10 Nov 2026)

**What this is:** Amendment 02 Phase 4 asks for "one perfect path per role (about 5 screens each), plus the help path and failure handling", defined before anything else (Master Plan §2.7, A1-14). These are those paths. `tests/e2e/demo-rehearsal.spec.ts` covers the mechanisms on the test server, on synthetic data; its timings go to `test-results/demo-rehearsal.json`. `tests/demo/spoken-path.spec.ts` walks the spoken order on the real start command (L145). If a step here changes, both change with it.

**Limits, said first:**
- Synthetic accounts only. One seeded demo moderator (`Mod_demo`). On stage the expert is a demo account marked verified by the seed; a person verifying an expert is shown only in section 5d of the script. No real man, professional or moderator has used any of this.
- Not deployed: the demo runs from a laptop (operator, 8 Nov: no hosting). An Android phone over USB is the planned device (U11, not yet rehearsed).
- The crisis numbers are **not yet checked by a person** (§12.4). Say so whenever the help screen is shown.
- **No alert leaves the demo server:** no sender is set, so alerts wait as pending. The expert view shows the ticket; no phone receives a push or SMS until a real sender is approved. Only the tests use a fake sender.
- Timings in the rehearsal file are a machine's, not a presenter's.

## 0 · The help path (open with it)
1. Landing → **I need help now** → the numbers, in one tap, no account.
2. `/help` itself: under 50 KB and no script (the rehearsal measures both).
3. Say: the numbers have not been dialled by a person yet.

## 1 · Member
1. Landing → **Take me to majita** → *I'm here for the majita* (A1).
2. The notice (A2): three plain acknowledgements.
3. Consent (A2b): the switches as chosen. App experience and crisis features are on by default; research and messages are off.
4. Handle and passphrase, then recovery codes shown once, then Home.
5. Shares in a room; a daily check-in (A9).
6. **"I'm not safe right now"** (A7): the numbers first, at once; then the line **"Sent to the on-call team"**, shown only after the server confirms. It never says a counsellor will call.

## 2 · Another member: report
1. On the post, the visible **Report** button (never a gesture) → a reason → **"Received."** Nothing about queues or categories reaches him.

## 3 · Expert
1. Signs in with a passphrase and a second factor (he was verified by a person first; a pending expert reaches no staff page).
2. Goes **on call**.
3. Sees the Tier-1 ticket from step 1.6 and **claims** it (first to claim wins).
4. Records **first contact**; the claim stays his (a lease that would otherwise return the ticket to the queue).

## 4 · Moderator
1. Signs in with a second factor.
2. The enforcement queue (`/moderate`, which asks why first) → the reported post → **remove**, with a note.
3. The distress queue (`/review`) is a different queue: the reported post is not there, and enforcement never touches a distress disclosure.

## 5 · Failure handling
1. **No signal at all:** a cold open still shows the app from the phone's cache, and the numbers are one tap away.
2. Shown, not rehearsed here (own tests): the help request kept encrypted on the phone and sent first when signal returns (`crisis-retry.spec.ts`); a slow or failing server still shows every line (`slow-response.spec.ts`); the expert alert outbox when no sender is available (flagged by a monitor detector; no screen shows it, so it is covered by tests and not shown).

## Words never on a demo screen (checked on every rehearsal screen)
"load-tested", "pen-tested" or "penetration-tested", "clinically approved", "legally reviewed", "deployed", "AI decides" or "AI reads", "will call you", "a counsellor will". They come from the "Do not claim" list in `DEMO_SCRIPT.md`.
