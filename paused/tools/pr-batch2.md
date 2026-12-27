**Not a request to merge until every check is green and it has been read as a whole.** It describes `08a83332cc3d0aa3dbbd0702e559c76180ec4a6b`, on top of main with batch 1 in it (62171293).

## Limits first

- **Not tried on a real phone.** Test browsers only, on synthetic data.
- **New help words are ⟦COPY-UNREVIEWED⟧ and ⟦CLINICIAN-UNSIGNED⟧**, and one old line now shows in a new place (F290).
- **`bookings.spec.ts:9` can go red here.** It is a fault in the app that main has too: until a real professional's calendar has loaded, sample days show. The fix (L967) is in a later batch.
- **The expert list is still sent whole**, and needs pages before about 200 experts (L829).
- **⟦LAWYER⟧ must still say** whether his copy of his data (L805) holds what the law asks for.
- **Home's first visit is 139.39 kB, limit 140**, so little room is left. Batch 1 was 138.0.
- **Home's photo came late in 1 of 15 speed runs** (2,912 ms, limit 2,500). It is the same rare late frame that batch 1 names, and GitHub's check takes the best of three.
- **main has one red test that can show here too:** `first-write.spec.ts:61` in Firefox, a log-out in another tab still unfinished after 15 seconds. It comes and goes, and its cause is not proven. It is not to be waved through by a re-run.

## What touches crisis, consent or privacy

**Crisis**
- **"I'm not safe" could reach the team under the next man's name (F307).** It happened when he pressed on a page opened with no signal and another man signed in before it went. main has this fault. If somebody else is named on the phone when it goes, it now goes without a name, once. If the phone can't tell, a request of his own can also go without his name.
- **After a log-out in another tab, a page says when his request has not gone (F290, F305).** With no signal, on a phone that knows nobody, "I'm not safe" now also shows "Not sent: no connection, and this phone could not keep it. Please use a number above now."
- **"I'm not him" holds** even if the phone had already sent the first copy (F289).
- **The word HELP is whole in the tab bar at every text size (F314).** It was cut off from 130% text on small phones.
- **A professional sees every request he has taken, the most urgent first (L812).** After 20, the next one never showed.

**Consent**
- **Check-ins and answers about consent are never refused by a limit.** Every other write is counted, or is on a list that says why not (L806).

**Privacy**
- **A new cookie, `mcsa_here` (F310), approved by the operator on 27 Dec ("Allow the cookie").** It holds a short hash, lives 12 hours at most, and lets the phone know who has just signed in when there is no signal.
- **The next person on a shared phone could read the last man's conversations: the other man's name and the last line (F284, F299).** main has this fault. It needed a log-out with no signal, or a poor connection after another man's sign-in.
- **A page left open keeps nothing of his** after a log-out in another tab (F285, F290), and a full phone no longer loses what a log-out or a deletion still owes (F275).
- **His copy of his data was missing things** (his reports, lessons, sign-in details and more), while it said it held everything (L805).

No database changes, no new dependency, no check loosened.

## Everything else

- **Sign-in:** a recovery code can no longer be used up without letting him back in (F297).
- **Bookings:** a session to come never drops off a list, and three open requests means three (L809).
- **Experts and search:** every checked expert is listed; the language buttons work; an empty or failed list says so and shows nobody made up (L823, L829; this is #146).
- **Rally:** the newest comments show in a busy rally (L811).
- **Posts:** "Saved on this phone" follows the real save (F299), and naming goes on beside it (L894).
- **Tests and the build log:** one file for each new entry (L870), a call to something that is gone always fails (L885), browser tests in three parts (L825), and tests that raced the page or each other (L813, L871, L888, L889, F298). Two of those made batch 1 go red on GitHub: `slow-log-out.spec.ts` (L1091) and `expert-live-banner.spec.ts` (L965). Neither was a fault in the app.

## Checks

**Here, Chromium only:**
- Unit tests 2,498 passed, 2 skipped, and all 27 audits, on this commit.
- Database tests: 966 passed. Browser tests: 841 and 812, all 1,653 passed. The first half and the database tests ran before the last two test repairs were joined; the four files those touch then ran again, 69 of 69. No app code changed in between.
- The way to the help numbers, 25 rounds beside batch 1, processor slowed 4 times, limit 200 ms. Middle and slowest, batch 1 → this:

| Tap | Batch 1 | Batch 2 |
|---|---|---|
| Home to HELP | 64 / 112 ms | 64 / 96 ms |
| "I'm not safe" | 64 / 88 ms | 64 / 88 ms |
| "I'm not safe", app warmed up | 64 / 96 ms | 64 / 104 ms |

- Home on slow 4G, 15 runs each: this 2,104 to 2,332 ms and the one at 2,912; batch 1 2,105 to 2,421.

**Firefox, Safari and the two mobile browsers** run on this page now.
