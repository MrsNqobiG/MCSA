import { createHash } from 'node:crypto';
import { isStaff, needsMfaEnrolment } from './authz';

/**
 * L374 — the /admin role gate (CLAUDE.md §2: deny-by-default RBAC; server-side authorisation on every staff surface).
 * The hook asks this BEFORE any route runs, for every request whose path is under /admin: pages, form actions, page
 * data (__data.json), endpoints, and paths no route matches yet. A page added later is refused to a non-admin even if
 * its own handler forgets requireStaff. The decision is requireStaff(['admin'])'s, from the same pure functions:
 *   not an admin (signed out, member, pending or verified expert, moderator) → 403
 *   an admin with no second factor yet                                       → 303 to /mfa/enrol
 *   an enrolled admin                                                        → null (the route runs, and checks again)
 * Pure: no I/O, no throw. The path is decoded and its slashes collapsed first, so an encoded or doubled path that the
 * router would still send to /admin is gated too.
 *
 * L375 (full quality gate on L374): the ANSWER is built here too (gateResponse), so every status, header and body shape
 * is unit-tested: SvelteKit's own JSON shapes for page data and enhanced actions, an honest 503 when the sign-in check
 * itself failed, and a refusal page that follows the 7 Nov errors rule (what failed, whether what he sent was kept, one
 * next step), with the help link first and 48 dp links under a policy that allows only its one hashed style block.
 */
export type GateAnswer = { status: 403 } | { status: 303; location: '/mfa/enrol' } | null;
export type GateContext = { method: string; isDataRequest: boolean; isAction: boolean; signedIn: boolean; lookupFailed: boolean };

const ADMIN = /^\/admin(\/|$)/;

/**
 * The one reading of a request path for the gate and for no-store: decoded EXACTLY as SvelteKit's router does
 * (decode_pathname: decodeURI on each part between %25, so %2F and %25 stay encoded), then slashes collapsed.
 */
export function normalisePath(pathname: string): string {
  let p = pathname;
  try { p = pathname.split('%25').map(decodeURI).join('%25'); } catch { /* a malformed escape: judge the raw path */ }
  return p.replace(/\/{2,}/g, '/');
}

export function adminGate(pathname: string, session: App.Locals['session']): GateAnswer {
  if (!ADMIN.test(normalisePath(pathname))) return null;
  if (!isStaff(session, ['admin'])) return { status: 403 };
  if (needsMfaEnrolment(session)) return { status: 303, location: '/mfa/enrol' };
  return null;
}

// ⟦COPY-UNREVIEWED⟧ staff-bound refusal; plain English like the busy page (operator question on theme and languages open)
const STYLE = 'body{margin:0;padding:16px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}main{max-width:40rem}h1{font-size:1.4rem;margin:16px 0 8px}a.go{display:flex;align-items:center;min-height:48px;padding:0 8px;font-weight:600}';
const STYLE_HASH = "'sha256-" + createHash('sha256').update(STYLE).digest('base64') + "'";
const PAGE_CSP = `default-src 'none'; style-src ${STYLE_HASH}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`;
const NOT_SAVED = 'Nothing was done. What you sent was not saved.';

const isWrite = (method: string) => method !== 'GET' && method !== 'HEAD';

function page(title: string, lines: string[], next: { href: string; text: string }): string {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>${title}</title><style>${STYLE}</style></head><body><main>`
    + '<p><a class="go" href="/help">Need help now? The help numbers are here.</a></p>'
    + `<h1>${title}</h1>` + lines.map((l) => `<p>${l}</p>`).join('')
    + `<p><a class="go" href="${next.href}">${next.text}</a></p></main></body></html>`;
}

/** The hook's answer for a gated request. Every answer: private, no-store, and the marker x-mcsa-gate: admin. */
export function gateResponse(gate: Exclude<GateAnswer, null>, c: GateContext): Response {
  const base = { 'cache-control': 'private, no-store', 'x-mcsa-gate': 'admin' };
  const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...base, 'content-type': 'application/json', ...extra } });
  const html = (status: number, body: string, extra: Record<string, string> = {}) =>
    new Response(body, { status, headers: { ...base, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PAGE_CSP, ...extra } });

  // the sign-in check itself failed (a database hiccup): say so, never "you are not signed in"
  if (c.lookupFailed && gate.status === 403) {
    const msg = 'We could not check your sign-in just now. Try again in a moment.';
    const lines = [msg, ...(isWrite(c.method) ? [NOT_SAVED] : [])];
    if (c.isDataRequest) return json(503, { message: msg }, { 'retry-after': '30' });
    if (c.isAction) return json(503, { type: 'error', error: { message: lines.join(' ') } }, { 'retry-after': '30' });
    return html(503, page('Could not check your sign-in', lines, { href: '/', text: 'Back to the start' }), { 'retry-after': '30' });
  }

  if (gate.status === 303) {
    // SvelteKit's client expects its own JSON redirect for page data and enhanced actions, not a raw 303
    if (c.isDataRequest) return json(200, { type: 'redirect', location: gate.location });
    if (c.isAction) return json(200, { type: 'redirect', status: 303, location: gate.location });
    return new Response(null, { status: 303, headers: { ...base, location: gate.location } });
  }

  const why = c.signedIn ? 'Your account does not have the admin role, so this page is not shown.' : 'You are not signed in as an admin, so this page is not shown.';
  const lines = [why, ...(isWrite(c.method) ? [NOT_SAVED] : [])];
  if (c.isDataRequest) return json(403, { message: 'This page is for admins only. ' + why });
  if (c.isAction) return json(403, { type: 'error', error: { message: 'This page is for admins only. ' + lines.join(' ') } });
  return html(403, page('This page is for admins only', lines, c.signedIn ? { href: '/', text: 'Back to the start' } : { href: '/signin', text: 'Sign in' }));
}
