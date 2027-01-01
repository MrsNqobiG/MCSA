// @ts-check
/**
 * The in-app A8 help screen's rows: the design's own rows, with the card's provenance-carrying label corrections, the
 * operator-approved extra rows, and WITHOUT any row withdrawn after a recorded failed check (L132, S-153). Pure, so it
 * is unit-tested (tests/unit/crisis-merge.test.ts); the app and the card can never disagree about which rows exist.
 * @param {{ href: string, name?: string, what?: string, dash?: string }[]} designLines
 * @param {{ labelOverrides: Record<string, { name?: string, what?: string }>, extraCrisisLines: readonly { href: string, what: string, age: number, insertAt: number }[], withdrawnLines: readonly string[], crisisCheckedDate?: string | null }} gen
 */
export function mergeCrisisLines(designLines, { labelOverrides, extraCrisisLines, withdrawnLines, crisisCheckedDate }) {
  const lines = designLines.map((l) => (labelOverrides[l.href] ? { ...l, ...labelOverrides[l.href] } : l));
  for (const x of extraCrisisLines) {
    if (lines.some((l) => l.href === x.href)) continue;
    lines.splice(x.insertAt, 0, { ...x, what: `${x.what} Not yet checked by phone.`, dash: `${(1 - x.age) * 44} 44` });
  }
  const kept = (crisisCheckedDate === null ? lines.map((l) => ({ ...l, dash: '0 44' })) : lines).filter( // L1426: no check on file, no ring that says so
    (l) => !withdrawnLines.includes(l.href));
  // the card can never be empty, and neither can this screen: if something upstream ever withdrew every row, show them all
  return kept.length ? kept : lines;
}

/**
 * The design's other surfaces that show a crisis number as TEXT (A? "Saved": a 'Number' item). An item whose number
 * (its digits before the first "·") is a withdrawn row's number is dropped. Digits are compared, never typed here.
 * @template {{ kind?: string, text?: string }} T
 * @param {T[]} items
 * @param {readonly string[]} withdrawnLines
 * @returns {T[]}
 */
export function dropWithdrawnNumbers(items, withdrawnLines) {
  if (!withdrawnLines.length) return items;
  const gone = withdrawnLines.map((h) => h.replace(/\D/g, '')).filter(Boolean);
  return items.filter((x) => !(x.kind === 'Number' && gone.includes(String(x.text ?? '').split('·')[0].replace(/\D/g, ''))));
}
