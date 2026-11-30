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
export const FALLBACK_STYLE = 'body{margin:0;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}main{max-width:40rem;margin:0 auto}h1{font-size:1.3rem;margin:8px 0}p{margin:0 0 8px}a.call{display:flex;align-items:center;min-height:48px;padding:0 8px;font-weight:600}a.call:focus-visible{outline:3px solid;outline-offset:2px}';
export const FALLBACK_STYLE_HASH = "'sha256-4aCDvndKsMKHAkJz4S44O7UJOKFM70XhQEII/mJ50qk='";
export const FALLBACK_CSP = `default-src 'none'; style-src ${FALLBACK_STYLE_HASH}; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`;
export type FallbackReason = 'offline' | 'not_answering';
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const WHY: Record<FallbackReason, string> = {
  offline: 'No connection, and the help card is not saved on this phone yet. You can still call:',
  not_answering: 'The server is not answering right now, and the help card is not saved on this phone yet. You can still call:'
};

export function offlineFallbackPage(lines: readonly Line[], reason: FallbackReason): { html: string; csp: string } {
  const calls = lines
    .filter((l) => l.href.startsWith('tel:'))
    .map((l) => `<p><a class="call" href="${esc(l.href)}">${esc(l.name)}: ${esc(l.number)}${l.pending ? ' (Not yet checked by phone.)' : ''}</a></p>`)
    .join('');
  const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>Talk to someone now</title><style>${FALLBACK_STYLE}</style></head><body><main><h1>Talk to someone now</h1>${calls}<p>${esc(WHY[reason])}</p></main></body></html>`;
  return { html, csp: FALLBACK_CSP };
}
