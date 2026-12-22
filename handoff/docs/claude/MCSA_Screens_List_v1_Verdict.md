# MCSA Screens List v1 — verdict (1 Nov 2026)

**Verdict: STRUCTURAL CEILING.** The round cap (10) was reached without three positive passes in a row. Last streak: Lens R positive (round 9), then Lens A found a blocking defect (round 10). That defect and every other one found has been fixed in the delivered list. The list is delivered as **BEST-ACHIEVED**.

## Rounds
| Round | Lens | Result |
|---|---|---|
| 1 | R (mechanical) | 8 USSD sub-screens had no Help-route equivalent → fixed |
| 2 | R | positive |
| 3 | A (prosecution) | blocking: Help route placed last in 11 layouts → fixed (39 layouts); duplicate codes N6/N9/N101 turned into pointers |
| 4 | R (now also checks Help position) | positive |
| 5 | A | blocking: BM-36 share link after the heavy-day card; N5 webinars before the 18+ tap → fixed (+4 minor) |
| 6 | R | positive |
| 7 | A | 8 minor, no blocking → positive under harness v2 |
| 8 | H (cold read) | below the bar: §12.x references undefined; 18+ webinar route mismatch → fixed; legend, order rule and Index added |
| 9 | R | positive |
| 10 | A | blocking: X-04/N79 described the offline queue as working although the 20 Oct code check found gaps → fixed (+4 minor) |

Before the loop, every journey had a fresh-reviewer check (§1–§12), and all findings were fixed or logged (rulings log).

## What remains, by item
1. **Whole-document consistency after the round-10 fixes is not re-proven.** *Gap type: self-verification.* Tried: four prosecutions on different ground, one cold read, and a mechanical pass after every fix. Binding constraint: round cap. Needed: one more fresh prosecution and one cold read on this version; if both are clean, issue ACCEPT.
2. **"Also linked (derived…)" lines (151 screens) are generated, not hand-checked.** Routes named only inside Functions lines are not part of the two-way check. *Gap type: self-verification.* Tried: the parser was fixed after a reviewer found 3 nonsense links (round 5). Needed: a reviewer spot-checks about 30 derived lines against both entries, or a builder confirms routes when wiring.
3. **Codes used twice in Inventory v2 for different screens: N100 (his card vs the members' strip) and N106 (grootman vs moderator goodbye).** *Gap type: spec-conflict (returns to the operator).* Needed: the operator picks new codes for one of each pair.
4. **Copy and rules marked OPEN or UNSIGNED** (clinician, lawyer, operator). *Gap type: spec-conflict / outside sign-off.* Needed: the named owners. Open operator questions raised during the run:
   - Do "I'm worried about him" flags count as distress-queue items under the 31 Oct ruling (MD-14, AD-01)?
   - Is GM-31 the grootman's view of MD-21 or a separate screen?
   - What does the undo window mean for a data download (N35)?
   - How does a man undo a deletion after the phone is wiped (ST-23)?
   - Do public webinars count as "content" under the 18+ rule (N5)?
   - A25 copy: the mock-up sample has the grootman referring to a heavy check-in (a grootman never sees check-ins), and "supervised by the mentor team" must not suggest routine reading.
5. **Built ([B]) claims were taken from the inventory and mock-up, not re-checked against running code.** *Gap type: self-verification.* Needed: the build's own tests or a walkthrough of the app.

## Certificate strength
- **Mechanical layer** (order, coverage, component ids, references, every skeleton Δ present on live entries, Help-route position, no phone digits, counts): verified by reconstruction (scripts `chk.py`, `lensR.py`).
- **Judgment layer** (does each entry apply the canonical rules correctly; is the layout usable): passed disciplined review by fresh agents per journey plus four prosecutions and one cold read; not externally judged.
