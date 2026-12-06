/**
 * The service worker's last-resort text: shown only when there is NO cached card and NO network
 * (a first visit that never finished installing). Plain text, no personality (CLAUDE.md §9).
 *
 * G4 (gap report, 30 Sep): built from the generated crisis list — the same list, labels and
 * overrides as the card — so no number is ever typed here (CLAUDE.md §2). Only tel: lines: a call
 * needs signal, not data; a web or WhatsApp link needs data this man does not have right now.
 * A line not yet checked by phone carries the card's own words for that.
 */
type Line = { readonly name: string; readonly number: string; readonly href: string; readonly pending?: boolean };

export function offlineFallbackText(lines: readonly Line[]): string {
  const calls = lines
    .filter((l) => l.href.startsWith('tel:'))
    .map((l) => `${l.name}: ${l.number}${l.pending ? ' (Not yet checked by phone.)' : ''}`);
  // L909x: true whether he is offline OR online with a stalled server (since L909u this answer also follows a timeout)
  return ['The help card could not be loaded, and it is not saved on this phone yet. You can still call:', ...calls].join('\n');
}
