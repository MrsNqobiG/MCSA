/**
 * F-06 (crisis review, 19 Dec): ONE copy state for every PlainNumbersBlock on a page. HP-01 renders three blocks; each
 * used to keep its own "Copied" and its own status line, so two numbers could read "Copied" at once and a man could not
 * tell which was on his clipboard. Written only in a click handler (in the browser), so the server never shares it
 * between requests; cleared when a block leaves the page, so it never carries over to the next page.
 */
/** href: the line copied last; message: the one status line; owner: the block that shows it. */
export const copyState = $state({ href: '', message: '', owner: 0, tap: 0 });
let nextBlock = 1;
/** A fresh id: one per block (exactly one block shows the status line) and one per tap (a slow clipboard answer never
 * overwrites a later tap). */
export const newBlockId = (): number => nextBlock++;
export function clearCopyState(): void {
  copyState.href = '';
  copyState.message = '';
  copyState.owner = 0;
}
