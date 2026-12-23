# Lock-screen notification matrix

**Status:** written 8 Nov 2026 (worklist #29; ledger L143). **Sources:** Amendment 02 Phase 1 item 15, Hardening WP-6, Permission Layer lock-screen rule (S-051), Ecosystem audit U8 (S-602), operator accessibility addendum E8, canonical 24 Oct ("nothing private on the lock screen"). All wording is COPY-UNREVIEWED.

**Limits, first:**
- **Only staff alerts can reach a lock screen (SG4, 23 Dec 2026), and only once a server has push keys.** An on-call expert, a backup or an admin turns them on for his own phone at `/expert/alerts`. Members are never subscribed and get no push or SMS. SMS to staff is built and switched off.
- It has not been tried on a phone. How Android or iOS display a preview is not tested, and neither is the alert the on-call rota would really receive.
- The word check catches listed words only. It cannot judge whether a sentence implies something, so a person still has to read any new line.

## The rule
1. **A member's push or SMS carries one fixed line and nothing else:** `LOCK_SCREEN_LINE` in `src/lib/server/notifications.ts`, from `config/notifications.v0.json` (S-051). A sender never sends a notification row's text.
2. **Rows in `operational.notifications` are for inside the app, after sign-in.** Even so, they never say a man asked for help, was flagged or was reviewed, and never name a room that would say something about him.
3. **Help is unaffected.** Nothing here delays a help request, and no notification is needed for one.

## What each line says, who gets it, and where it may appear

| Event | Who gets it | Text (source) | In the app | On a lock screen |
|---|---|---|---|---|
| He raises a ticket (every source: help, check-in, composer, DM, manual) | Nobody gets a line | none | none | none |
| A lexicon hit files a distress item | Nobody gets a line | none | none | none |
| A check-in, heavy or not | Nobody gets a line | none | none | none |
| Reaction on his post | The author | `lines.respect` | Room named only if `roomForLine` allows | Fixed line only |
| Reply to his post | The author | `lines.reply` | Room named only if `roomForLine` allows | Fixed line only |
| Moderator opens a rally on his post | The author | `lines.rallyOpened` | Yes | Fixed line only |
| Session request | The expert | `lines.bookingRequested` (member's handle, day, time) | Yes | Fixed line only (S-051: the requester shows only inside the app) |
| Session confirmed or declined | The member | `lines.bookingConfirmed`, `lines.bookingDeclined` (expert's name) | Yes | Fixed line only: an expert's name on a shared phone says he is seeing someone |
| Expert verified or declined | The applicant | `lines.verified`, `lines.declined` | Yes | Fixed line only |
| Tier-1 ticket waiting | On-call expert, then the backup, then escalation | `alertText`, `alertTextMany` (`config/alerting.v0.json`), by push to phones they added (SMS switched off) | Not a notification row | **See the open question** |
| A staff member tests his phone | Himself | `testText` (`config/alerting.v0.json`) | No | Shown: "MCSA: this is a test. Alerts reach this phone." |
| A push the phone cannot read | That staff member | Fixed line in `src/service-worker.ts` | No | "You have something waiting in MCSA." |
| Demo lines on A26 | Whoever opens the demo screen | `src/lib/mockup/logic.js` | Demo only, behind the banner | Never sent |

## Which rooms are never named
`roomForLine` drops the name, and the sentence still reads whole:
- **Any room marked `sensitive`** (Better Man Journey today).
- **Rooms in `roomsNeverNamed`** (Mental Health and Faith). They are not walled rooms, but their names state health or religious belief, which POPIA treats as special personal information. This goes beyond the build note for #29, which named only `sensitive` rooms. It is a proposal under the operator's standing instruction of 8 Nov, and one line in the config reverses it.

Fatherhood, Relationships, Purpose & Growth, and Money & Work keep the design's sentence. A person should read that choice; a name such as Relationships is personal, though not a special category.

## Open question for the operator and the clinical lead
The Tier-1 alert says "MCSA: someone is waiting for a person. Open the expert view." It names no man, ticket or reason, but anyone who sees that expert's lock screen learns someone is waiting. S-051's wording ("You have something waiting in MCSA") reveals less, and could also be read as less urgent. **Nothing was changed.** Recommended: keep the present text until the clinical lead rules, because a slower response on Tier-1 costs more than this exposure on a staff phone.

## What guards this
- `tests/unit/notification-lines.test.ts`: every key in `lines` is listed, so a new line fails the test until someone adds it. Each line is checked against the banned words and every English lexicon phrase, and the alert text and the fixed line are checked too.
- `tests/tier1/notification-privacy.test.ts`: against the real database, a ticket by every source, a distress item and a heavy check-in leave no row; a reaction and a reply in Better Man Journey, Mental Health and Faith tell the author without the room's name.

**Not covered:** the isiZulu and isiXhosa lexicon lists are not checked, because notification lines are English only today; WP-6 says "any word", and this checks whole phrases, since single words from the phrases include everyday words. Worklist #211 extends the check to booking detail when a sender is designed.
