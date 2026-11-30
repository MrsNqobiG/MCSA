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
  return ['Offline, and the help card is not saved on this phone yet. You can still call:', ...calls].join('\n');
}

/**
 * L328 (FF1 gate, 28 Nov): the last resort as a tiny PAGE, not text: it says why (the worker knows whether nothing
 * answered, or a proxy / our server answered badly or too slowly), every phone line is a tap-to-call link at least
 * 48 dp tall, no script, and its own policy allows only its one style block, by hash (computed here once and checked
 * against the style by tests/unit/sw-fallback-page.test.ts, because the worker has no synchronous hashing).
 * ⟦COPY-UNREVIEWED⟧ plain crisis wording, no personality. Colours: none of its own (the browser's), so no token drift.
 */
export const FALLBACK_STYLE = 'body{margin:0;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}main{max-width:40rem;margin:0 auto}h1{font-size:1.3rem;margin:8px 0}p{margin:0 0 8px}a.call{display:flex;flex-wrap:wrap;align-items:center;gap:0 6px;min-height:48px;padding:0 8px;font-weight:600}a.call .num{white-space:nowrap}a.call:focus-visible{outline:3px solid;outline-offset:2px}';
export const FALLBACK_STYLE_HASH = "'sha256-/lf/ooEFpBHwhzJDiMB+OdHvtu441crhdYUbaOlFRog='";
export const FALLBACK_CSP = `default-src 'none'; style-src ${FALLBACK_STYLE_HASH}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
export type FallbackReason = 'offline' | 'not_answering' | 'no_answer';
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// L323/L326 gate 3: say only what the worker KNOWS. Nothing reachable: "no connection". A proxy or our server answered
// with an error: "not answering". Nothing came back within the limit: it cannot tell a stalled line from a stalled
// server, so it says that. Each line comes AFTER the numbers and ends on the numbers above, never on a colon.
const WHY: Record<FallbackReason, string> = {
  offline: 'No connection, and the help card is not saved on this phone yet. The phone numbers above work without data.',
  not_answering: 'Our server is not answering right now, and the help card is not saved on this phone yet. The numbers above still work.',
  no_answer: 'The help card did not load in time: your connection or our server may be down. The numbers above still work.'
};

export function offlineFallbackPage(lines: readonly Line[], reason: FallbackReason): { html: string; csp: string } {
  // a call needs signal, not data. With no connection at all only the phone lines can work; when something answered or
  // the line is merely slow, the text line (WhatsApp) may work too, so it is listed after the calls (L326 gate 3)
  const shown = lines.filter((l) => l.href.startsWith('tel:') || (reason !== 'offline' && /^https:\/\/wa\.me\//.test(l.href)));
  const calls = shown
    .map((l) => `<p><a class="call" href="${esc(l.href)}">${esc(l.name)}: <span class="num">${esc(l.number)}</span>${l.pending ? ' (Not yet checked by phone.)' : ''}</a></p>`)
    .join('');
  // data-mcsa-fallback marks the worker's own page, so a test can never mistake it for the kept help card (same title)
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>Talk to someone now</title><style>${FALLBACK_STYLE}</style></head><body><main data-mcsa-fallback="${reason}"><h1>Talk to someone now</h1>${calls}<p>${esc(WHY[reason])}</p></main></body></html>`;
  return { html, csp: FALLBACK_CSP };
}
