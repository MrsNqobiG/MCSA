**Not a request to merge yet. It waits for the operator's own yes, and it merges as a whole, not as single PRs.** It describes `9361554e723020f602575d06e5a0b2a847448478`. Merging it brings in fifteen pull requests that are already open.

## Limits first

- **Not tried on a real phone.** Test browsers only, on synthetic data.
- **Every new help word is ⟦COPY-UNREVIEWED⟧ and ⟦CLINICIAN-UNSIGNED⟧.** The home-safety lines also need a lawyer and a GBV-sector reviewer. The word list that decides when help is offered is not signed by a clinician.
- **One test failed in our own full runs:** `bookings.spec.ts:9`, on mobile Chrome. It is a fault in the app, and main has it too: until a real professional's calendar has loaded, the booking screen shows made-up sample days, so a man can tap one day and get another. The fix (L967) comes in a later batch, so **this test can go red here.** A second run that passes does not mean the fault is gone.
- **Two earlier versions were red on GitHub.** `3ef95b2f`: Home's first download 141.3 kB, limit 140, and "I'm not safe" to the numbers 208 ms beside another test, limit 200. `3cb269b9`: Home's largest picture 3.1 s on slow 4G, limit 2.5 s, and one Firefox test. All are answered below, except the next line.
- **That Firefox test can go red again:** `slow-log-out.spec.ts:332` failed once on GitHub, and once in 40 on main as well. The supervisor and Helper 1 traced it to the test: it overwrites a note the app keeps. Its repair is written but not proven yet, so it isn't in this version.
- **Deleting an account, one weak point:** a professional's papers are deleted before his other records (#124). If the disk keeps refusing, his other records stay too until it works. A later change puts his health records first (F309).

## What touches crisis, consent or privacy

**Crisis**
- **"I'm not him"** on a shared phone takes the signed-in man's name off a request for help, unless it already has messages. The audit log can't be changed, so its entry keeps the account id (#102).
- **"I'm not him" after a log-out in another tab** keeps nothing on the phone and never says it is saved (help-request-join, `9a61d2a4`, L883).
- **"Where it is":** a man sees where his own request stands, and only what the server knows. New route `/api/crisis/tickets/status`: one state word, for his own request only (#102).
- **`/help/write`:** writing instead of calling, with no scripts, and with no signal. His own phone sends the message (#102).
- **"Not now"** hides the help card only for the words he had already written (#102, F166).
- **The help card is kept for no signal** even if another page never answers while the app is being saved on the phone (#100).
- **Help is offered** beside four more reply boxes (#129) and nine more places where he writes (#130). It never stops him sending, and nothing about it is kept.

**Consent**
- **On the consent page (A2)** the three ticks and "Agree" wait until they work, so an early tap is not lost. "Not now, just show me the help numbers" is never held. No consent word or rule changes (#84).
- With his crisis features off, one screen now asks both questions: whose request it is, and his yes to send it (#102).

**Privacy**
- **A deleted professional's papers** (ID, certificate) are deleted with his account, and are kept on the server's lasting disk until then (#124).
- **The audit queue** loses, doubles or blocks no entry when the server stops part-way or two processes share it, except for the narrow cases #101 names.
- **One passphrase limit** for setting and confirming: a man with a very long one could never delete his account or take a copy of his data (#131).

No database changes, no new dependency.

## The fifteen pull requests, and one repair

**#133, #84 and #115 came in later** than the twelve first approved: #133 to bring the download under its limit, the other two so they need not wait. They are the commits themselves, not copies.

**The repair (L893, one commit, `c22f7024`, not from any pull request):** the first screen a man opened faded in from nothing, and Home's photo was asked for too late. main has both faults. Now the words and the photo come together. On a really slowed browser (slow 4G, 4x slower processor) the words came at 1,784 ms instead of 1,900 and the photo at 1,788 instead of 1,928. Lighthouse on Home, limit 2,500 ms: **1 slow round in 60** (2,900 ms); main, beside it, 5 in 20. In that one the photo had arrived and was drawn one frame, 17 ms, after the words. GitHub's check runs Home three times and counts the best, as before.

Each is in here at exactly the commit that was approved, and that is still its current head. None has changed.

| PR | Commit | What |
|---|---|---|
| #103 | `01a68f8d` | Browser tests shared out by time |
| #100 | `e2304957` | The help card works offline even if another page hangs |
| #101 | `a9c190ee` | Waiting audit entries survive |
| #102 | `4f49eae3` | Second part of the help screens |
| #122 | `477ed40f` | After a check-in, the links no longer move under his finger |
| #125 | `3253e807` | CI always prints its closing summary |
| #126 | `e30c55ac` | Two test files run at any hour, midnight included. Tests only |
| #129 | `fd48dec6` | Help beside four more reply boxes |
| #130 | `a7e46558` | Help beside nine more boxes |
| #131 | `fcd36d70` | One passphrase limit |
| #132 | `205d2ba8` | The check-in test asks whether his check-ins are gone. Tests only |
| #124 | `6f39514e` | A professional's papers go with his account |
| **#133** | `0fa855d8` | Home's first visit is 3.4 kB lighter: icons only other pages use, and Notifications, are fetched later. Batch 1 is now 138.0 kB, limit 140 |
| **#84** | `db307437` | Early taps on Send in a room, on consent and on Post are no longer lost on a slow phone |
| **#115** | `3eb6eced` | One list of words about suicide and self-harm for a clinician to sign, and one launch gate. No word in the app changes, and it stays unsigned |

**Also in here:** `9a61d2a4` (above), the hand-settled joins, and small test changes. The log-out fix it was tested with (#138) is already in main. Where #102 and the log-out fix met, both stay: the page stops asking about a request when he logs out.

## Existing checks that changed, please read

- **The speed test on the way to the help numbers now runs by itself (L890). This makes it easier to pass.** It used to run beside another test. What led to it: "I'm not safe right now" took **208 ms** on GitHub, limit 200; by itself, here, it never took more than 128 in 24 rounds. The limit, the slowed-down processor and the taps are the same, and over 200 ms is still red. If the test does not run, the run is red. The operator said yes to this change on 27 December; that is not a yes to merge.
- **The busy-machine time is still written down on every run (L892), and never fails it.** The same three taps, five rounds, beside other tests: the middle, the slowest, how many were over 200 ms, and how busy the machine was. It stands on the run's own page. A round with no figure is called NOT MEASURED.
- **L888, a changed test:** on `e79da95f`, 15 tests failed in Chromium and 15 in mobile Chrome, all at one wait: they waited for a question the app no longer asks since the log-out fix. Thirteen now wait for his own copy of Home on the phone (up to 30 s), and two wait for `/api/me` and check that the slow step was still going. No app code. None of the 15 failed again.
- **L886, L887:** the "not him" tests press "Yes, send it" by its action, and wait for the marked tries to fail before signal comes back.
- **Two lines about the page's first script (L893):** `phone-mode.test.ts` and `theme-switch.test.ts` forbid the word "fetch" in it, so it can send nothing. The photo's mark `fetchpriority` holds that word, so that one mark is let through. The rule stands for the rest, and a new test lets the script ask for that one photo only.
- **#84, #101, #126, #132 and #133** change tests too; each says what in its own description.

## Tests

**On GitHub, `3ef95b2f` ([run 52094380538](https://github.com/MrsNqobiG/MCSA/actions/runs/52094380538)), all five browsers whole:**

| | Passed | Failed | Skipped |
|---|---|---|---|
| Chromium | 1,535 | 1 | 0 |
| Mobile Chrome | 1,514 | 0 | 0 |
| Firefox | 1,514 | 0 | 0 |
| WebKit | 1,505 | 0 | 0 |
| Mobile Safari | 1,505 | 0 | 0 |

The one failure is the 208 ms. Unit and Tier 1 there: 3,341 passed, 2 skipped, 1 to do. The size check was the other red step.

**On this version, `9361554e`, here** (its last commit changes the build log only):
- Unit: 2,441 passed, 0 failed, 2 skipped. Tier 1 on a real database: 939 passed, 0 failed, 1 to do.
- 27 of 27 audits, the build, and the size: 138.01 kB, limit 140.
- Chromium: every test in the files that touch the consent page (where #84 and #102 meet for the first time), early taps, rooms, first visit, log-out, the way to help and Home's photo. Run in two parts because of a pause: 386 passed, then the unfinished files again, 147 passed; none failed.
- **The help speed test by itself, in turn with main.** This machine is faster than the one used before, so compare the columns, not the older table. 22 more rounds measured nothing: my script started them before the last server had closed.

  | Middle / slowest, in ms, limit 200 | This version (27 rounds) | Now in main (33 rounds) |
  |---|---|---|
  | Home to Help | 48 / 64 | 40 / 56 |
  | "I'm not safe" to the numbers | 48 / 56 | 40 / 56 |
  | The same, after the page has warmed up | 40 / 64 | 40 / 48 |

  Two of the middles are 8 ms slower, the smallest step the browser reports, as before.

**GitHub on `3cb269b9` ([run 52098791759](https://github.com/MrsNqobiG/MCSA/actions/runs/52098791759)):** the speed test, the size, the drills and 14 of 15 browser parts were green; red were the two above.
**With #133 in, the same app code (`38bc4f1d`):** 673 of 673 in Chromium, 39 files: Home, Rooms and their help card, You, Settings, first visit, offline saving, early taps. New tests open the bell when its page comes 2 seconds late, when it never comes, and with no signal.
**Firefox, WebKit and the two mobile browsers have not yet run on this commit.** The checks on this page do that now.

**On `f0496a3d`, on our own machines, fresh databases.** That is before #133.

| | Passed | Failed | Skipped |
|---|---|---|---|
| Chromium | 1,531 | 0 | 2 |
| Mobile Chrome | 1,513 | 1 | 0 |
| Firefox (helper 1) | 1,514 | 0 | 0 |
| WebKit (helper 1) | 1,505 | 0 | 0 |

- **Failed:** `bookings.spec.ts:9`, above.
- **Skipped:** `journal.spec.ts:162` and `sw-proxy-errors.spec.ts:82`, because the page's service worker was not ready within 8 seconds on a busy machine. Both files run once more: 36 of 36 passed. The cure is in the next batch, so **a skip like this can turn a check red here.**
- **Mobile Chrome was cut off** by a time limit of our own with 8 tests left. Their whole file was run afterwards: 53 of 53 passed; the 8 are counted above.
- **Run by itself, before #133:** the speed test, not in the table. Three taps on a simulated slow phone, in turn with the code now in main, on a quiet machine. None went over the limit of 200 ms. Batch 1 is about 8 ms slower in the middle, the smallest step the browser reports; two earlier rounds said the same (12 and 20 ms), so it is small but likely real. One round of batch 1 (of 25) stopped before it measured anything, and why is not known.

  | Middle / slowest, in ms | Batch 1 (24 rounds) | Now in main (25 rounds) |
  |---|---|---|
  | Home to Help | 96 / 144 | 88 / 168 |
  | "I'm not safe" to the numbers | 96 / 128 | 88 / 128 |
  | The same, after the page has warmed up | 88 / 128 | 80 / 112 |

- **Helper 1 also repeated the two test files L888 changed:** Firefox five times 100 of 100, WebKit and mobile Safari 40 of 40.

**On `e79da95f`, the same app code:** Tier 1 against a real database 939 passed, 0 failed, 1 to do.

## Known faults that stay

- **On a shared phone:** the seven gaps in the table of #138 are still open here: F281, F283, F285, F295, F299, F307 and F310. The first to name is F307: a request for help pressed with no signal can go out under the next man's name. The fixes come in the next batches.
- **Booking days** (L967), above.
- **`expert-live-banner.spec.ts`** can fail when another test file sends a real request in the same seconds. The test's repair comes in a later batch.
- **`today-card.spec.ts:90`** can still go red by chance in Firefox (F298, a test).
