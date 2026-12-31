# Crisis builder: where the work stopped (27 Dec 2026, 18:54 UTC)

WIP, paused. No merges. Nothing restarts until the operator says so. This replaces the note of 15:29 UTC.

## What stands where
| Branch | Commit | State |
|---|---|---|
| `gemini/kept-request-alone` | 9f9c1a19 (code as 73bee925) | F300, F304, F315, F316, F317. Full checks stopped part-way |
| `gemini/wip-f300-join` | 9914a5d1 | the join. Nothing run on it |
| `gemini/request-outlives-tap` | efa7571b | F318, NOT PROVEN, no log entry yet |
| `gemini/form-limits` | 35cfbbfa | F308. Browser files, full Tier 1 and audits still to run |
| `gemini/clinical-lead`, `gemini/desk-booking-error` | f5d2f137, 122a090a | F302, F303, batch 5 |

## Checks on 73bee925
| Check | Result |
|---|---|
| Units | 2,409 passed, 2 skipped |
| WebKit x10, logged-out-kept + signed-out-help | stopped at 183 of 190, none failed |
| WebKit x10, log-out-help-closed | stopped at 136 of 290, none failed |
| Firefox and WebKit neighbours, Chromium groups, x10 in Firefox and Chromium, Tier 1, audits | not started |

A stopped run is not a pass: all of it runs again.

## First on resuming
1. The full checks on 9f9c1a19, then the join. Then F315 with F316, and F317, can go to the operator by name.
2. **F318**, `keepalive` on his request for a person. Measured on a small page with a relay that holds the request for two seconds (3 tries each): when he taps a number, WebKit loses it 3 of 3 without `keepalive` and delivers it 3 of 3 with it. When he leaves the page, all three engines lose it without and deliver it with. BUT the app's own test still fails in WebKit 2 of 2, with and without the change: MCSA doesn't have the request within 3.5 seconds of the tap. Not known: whether the test tool's way of holding a request back is what loses it, or the app does. Hold it back outside the browser and look again. Until then nobody may say that it works in the app. Today's behaviour is unchanged: it goes again after about 5 seconds.
   - WebKit never tells the page about a request after such a tap, so the change also asks again at 5 seconds, beside the first. The server keeps one request (`client_ref`).
   - For a person with an iPhone, to add to `docs/accessibility/real-phone-offline-plan.md`: press "I'm not safe right now", tap a number at once, cancel in the dialler, and look at whether the request had already arrived before coming back to the app.
3. **Hiding private pages once a sign-in has ended.** The operator, 27 Dec, asked "When a man's 12-hour sign-in runs out, when should the app hide his journal and other private pages?": "Only with signal". Not a yes to merge. Its own commit:
   - hidden only once MCSA has really answered that nobody is signed in; a failed, slow or cut-off question never hides anything; with no signal the pages still open;
   - nothing is deleted, and they are back when he signs in; help and the numbers always work; it hides, it doesn't lock;
   - all six private stores behave alike; the page says to sign in, with the help route first, and never whose pages they are;
   - test by name: words he is typing when the answer comes are kept; a man who has never signed in keeps using what he writes signed out;
   - update the F37 row in `docs/gate0/05-device-storage-policy.md` and the operator's decisions file; say whether F310 is needed.
4. F308's checks. Then the help area: merge F314, F310, F306 and the above once read; the 55 rows, each screen opened and compared before it is marked. Rows done 31 Dec (`ledger/L1402.md`); the partly built ones come next.

## One small commit after the help rows
Operator, 27 Dec, asked "Shall we keep worries out of his download, with the plain sentence, until a lawyer decides?": "Yes, keep them out". Not a yes to merge.
- F312's entry and the list in `export-complete.test.ts`: that answer in place of OPEN for the operator. It stays ⟦LAWYER-UNSIGNED: s23⟧; `notListed` stays word for word.
- A lawyer item: may we leave it out; is one sentence, the same for everyone, enough; what must a person check when a man asks.
- "He can ask us, and a person decides each request": shown only once the privacy email is configured. Never write an address in.
- `notice` says "This is everything", which is not true. Proposal: "This is what we hold about this handle, except what is named below" ⟦COPY-UNREVIEWED⟧, placed so that it does not clash with export-complete in batch 2.
- F313's entry: the hash uses the same argon2 settings as sign-up.

## Later, with its own yes
A staff worry also takes "may someone else be in danger, now?" (Yes / No / Not sure), as agreed in outline by the operator, marked unsigned. Yes or Not sure: an urgent alert to all on call. No: the front of the normal queue. The professional alone decides severity; it never sets or lowers a tier, marks his profile, warns, blocks or contacts anyone outside. The legal-open notice in `config/gbv.v0.json` shows until the lawyer has answered. Before building, say what `raiseWorry` takes.
