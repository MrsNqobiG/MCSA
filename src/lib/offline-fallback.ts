/**
 * The service worker's last-resort page: shown only when the kept card AND the network both give nothing (a first visit
 * that never finished installing, or a phone whose store has stopped answering, F65). Plain, no personality (CLAUDE.md §9).
 *
 * G4 (gap report, 30 Sep): built from the generated crisis list — the same list, labels and
 * overrides as the card — so no number is ever typed here (CLAUDE.md §2). Only tel: lines: a call
 * needs signal, not data; a web or WhatsApp link needs data this man does not have right now.
 * A line not yet checked by phone carries the card's own words for that. F65: a page, not plain text, so he can tap to call.
 */
type Line = { readonly name: string; readonly number: string; readonly href: string; readonly pending?: boolean };
const text = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// ⟦COPY-UNREVIEWED⟧
/** the numbers, each one a tap */
const callList = (lines: readonly Line[]) => lines
  .filter((l) => l.href.startsWith('tel:'))
  .map((l) => `<li><p>${text(l.name)}${l.pending ? ' (Not yet checked by phone.)' : ''}<br><big><big><a href="${text(l.href)}">${text(l.number)}</a></big></big></p></li>`).join('');

/** Our own server is under strain, or can't check who he is (hooks.server.ts): what happened, the way back to his page, and the numbers themselves. No script. ⟦COPY-UNREVIEWED⟧ */
export const busyPage = (lines: readonly Line[]) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Busy right now</title></head><body><main><h1>The app is busy right now</h1><p>Try again in a few seconds.</p><p><a href="">Try again</a></p><h2>Need help now?</h2><ul>${callList(lines)}</ul><p><a href="/help">Open the help card</a></p></main></body></html>`;

export function offlineFallbackPage(lines: readonly Line[]): string {
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Talk to someone now</title><body><main><h1>Talk to someone now</h1><p>The full help card could not be opened just now. You can still call:</p><ul>${callList(lines)}</ul></main></body></html>`;
}
