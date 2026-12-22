# When a crisis number is wrong — withdraw the row at once, then correct it at its source

**For:** the operator and whoever maintains the build. **Status:** written 8 Nov 2026 by Claude Code (worklist #22: S-153, S-151; Trust & Maintenance v1 §6 and §7 item 7). **The rule is the operator's** (8 Nov, Phase 0 decision 9): *"Withdraw at once, tell me. Only on a recorded failed check by a person, never automatically; the other lines always stay; the card can never be empty."*

## Why there is no quick fix for a number
The label-correction route (`docs/extracted/overrides/crisis-lines.override.json`) **cannot change a number**, by design. The generator refuses an override that touches `number` or `href`, and the `crisis-override` audit proves it on every run. A number is corrected only at its source, the design's crisis data, from a value a person has dialled. Nobody types a helpline number into the build (`no-typed-numbers` audit). So the fast, safe step is to **withdraw** the wrong row. Correcting it is slower and separate.

## Withdraw the row (minutes)
1. **A person's failed check is recorded first.** Note who checked, on what date, and how (dialled it, or for police and ambulance, checked the official published source). Without that record, do not withdraw: a report alone (for example the in-app "This number didn't work") never withdraws a line.
2. Add one entry to `overrides` in `docs/extracted/overrides/crisis-lines.override.json`:
   ```json
   { "match": { "href": "<the row's href, copied from docs/extracted/crisis-lines.json>" },
     "withdraw": true,
     "failedCheckBy": "<who>", "failedCheckOn": "YYYY-MM-DD",
     "source": "<how it was checked>", "reason": "<what was wrong>" }
   ```
   Copy the `href` from the extracted file; never type it from memory.
3. Run `npm run gen`. The generator:
   - removes exactly that row from the card, the in-app help screen (A8), the service worker's offline text and the design's "Saved" number item;
   - keeps every other row;
   - prints a `WITHDRAWN …` line saying to tell the operator.

   It **refuses**, and writes nothing, if:
   - the entry lacks `failedCheckBy`, `failedCheckOn` (a real date, not in the future), `source` or `reason`;
   - the `href` matches no row;
   - the same row is withdrawn twice;
   - the withdrawal would leave the card empty, or with no phone number (the offline text lists phone rows only).
4. The card's bytes have changed, so `tests/unit/crisis-card-pin.test.ts` fails on purpose. Review `src/lib/generated/crisis-card.html`, then update `config/crisis-card.pin.json`, with a ledger entry naming the withdrawn row and the failed check.
5. Run the audits and the crisis-path tests (`node scripts/audit/run-all.mjs`; the browser suite's `crisis-path`, `offline-cold-open` and `crisis-label` specs). The tests read the rows from `tests/e2e/lines.ts`, which leaves withdrawn rows out, so no test expects a withdrawn row. Only the card pin (step 4) fails on purpose.
6. **Tell the operator** the same day: which row, who checked it and how, and that the other rows stand.
7. **Phones.** The help card is cached on each phone and refreshed in the background on the next visit with signal (L90 proved that a new card replaces the old one on the next visit). A phone that never comes back online keeps the old card. That is a known limit, stated in `HONESTY_REPORT.md`.

## Correct the number (when a right value is known)
1. A person dials the right number (for police or ambulance: the official published source) and records who, when and how.
2. The number is changed **at its source**, the design's crisis data, and the extraction is re-run (`node tools/extract-mockup.mjs`), so `docs/extracted/crisis-lines.json` carries it. Today that source is the design file; a better source of record is an operator decision.
3. Remove the `withdraw` entry, run `npm run gen`, review and re-pin the card (step 4 above), run the audits and tests, add a ledger entry, and tell the operator.
4. Update the card's "checked" date only for lines a person has actually checked (`CHECKED_DATE` in `tools/gen-crisis-card.mjs`; §12.4).

## What this does not do
- It never withdraws a line automatically, and nothing in the app can.
- It does not reach a phone that stays offline.
- It does not deploy anything: nothing is hosted (§12.2).
