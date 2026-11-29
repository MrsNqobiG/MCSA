import { createHash } from 'node:crypto';
import { isStaff, isPendingExpert, needsMfaEnrolment, type StaffRole } from './authz';
import { auditEvent } from './audit';
import { palette, WHITE } from '../generated/tokens';
import { STRINGS, STAFF_KEYS, LOCALES } from '../generated/i18n';

/**
 * The staff-area role gate (CLAUDE.md §2: deny-by-default RBAC; server-side authorisation on every staff surface).
 * L374 built it for /admin; L377 (operator, 26 Nov: "Yes, all staff areas") widens it to /verify, /expert, /moderate
 * and /review. The hook asks this BEFORE any route runs, for every request whose path is under a staff area: pages,
 * form actions, page data (__data.json), endpoints, and paths no route matches yet. A page added later is refused to
 * the wrong role even if its own handler forgets requireStaff. The decision is requireStaff's, from the same pure
 * functions, with each area's roles as its page declares them (a unit test reads the route files, so they cannot drift):
 *   not one of the area's roles (signed out, a member, the wrong staff role)  → 403
 *   a PENDING expert reading /expert                                          → 303 to the E3 wall (/?screen=pro3), as the page does
 *   a pending expert writing to /expert                                       → 403
 *   the right role with no second factor yet                                  → 303 to /mfa/enrol
 *   the right role, enrolled                                                  → null (the route runs, and checks again)
 * Pure: no I/O, no throw. The path is decoded and its slashes collapsed first, so an encoded or doubled path that the
 * router would still send to a staff area is gated too. The APIs under /api keep their own checks (a pending expert may
 * use some of them); nothing here touches a man's pages or the help card.
 *
 * L375 (full quality gate on L374): the ANSWER is built here too (gateResponse), so every status, header and body shape
 * is unit-tested: SvelteKit's own JSON shapes for page data and enhanced actions, an honest 503 when the sign-in check
 * itself failed, and a refusal page that follows the 7 Nov errors rule (what failed, whether what he sent was kept, one
 * next step), with the help link first and 48 dp links under a policy that allows only its one hashed style block.
 * L377: the page's words come from the i18n table (config/i18n/staff.v0.json, COPY-UNREVIEWED) and its colours from the
 * tokens module; a refused signed-in attempt is written to the audit log (refusalEvent / recordRefusal below).
 */
export type StaffArea = 'admin' | 'verify' | 'expert' | 'moderate' | 'review';
export type GateAnswer = { status: 403; area: StaffArea } | { status: 303; location: '/mfa/enrol' | '/?screen=pro3'; area: StaffArea } | null;
export type GateContext = { method: string; isDataRequest: boolean; isAction: boolean; signedIn: boolean; lookupFailed: boolean };

const AREAS: readonly { area: StaffArea; path: RegExp; roles: readonly StaffRole[] }[] = [
  { area: 'admin', path: /^\/admin(\/|$)/, roles: ['admin'] },
  { area: 'verify', path: /^\/verify(\/|$)/, roles: ['moderator', 'admin'] },
  { area: 'expert', path: /^\/expert(\/|$)/, roles: ['expert'] },
  { area: 'moderate', path: /^\/moderate(\/|$)/, roles: ['moderator', 'admin'] },
  { area: 'review', path: /^\/review(\/|$)/, roles: ['moderator', 'expert', 'admin'] }
];
const isRead = (method: string) => method === 'GET' || method === 'HEAD';

/**
 * The one reading of a request path for the gate and for no-store: decoded EXACTLY as SvelteKit's router does
 * (decode_pathname: decodeURI on each part between %25, so %2F and %25 stay encoded), then slashes collapsed.
 */
export function normalisePath(pathname: string): string {
  let p = pathname;
  try { p = pathname.split('%25').map(decodeURI).join('%25'); } catch { /* a malformed escape: judge the raw path */ }
  return p.replace(/\/{2,}/g, '/');
}

export function staffGate(pathname: string, session: App.Locals['session'], method: string): GateAnswer {
  const p = normalisePath(pathname);
  const a = AREAS.find((x) => x.path.test(p));
  if (!a) return null;
  const { area } = a;
  if (area === 'expert' && isPendingExpert(session)) return isRead(method) ? { status: 303, location: '/?screen=pro3', area } : { status: 403, area };
  if (!isStaff(session, a.roles)) return { status: 403, area };
  if (needsMfaEnrolment(session)) return { status: 303, location: '/mfa/enrol', area };
  return null;
}

// The look: ink on white from the tokens module, flat (no shadow, blur or gradient), system font, 48 dp links, a
// visible focus ring. One style block, allowed by its hash under a policy that allows nothing else.
const STYLE = `body{margin:0;padding:16px;background:${WHITE};color:${palette.INK};font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}main{max-width:40rem;margin:0 auto}h1{font-size:1.4rem;margin:16px 0 8px}p{margin:0 0 8px}a.go{display:flex;align-items:center;min-height:48px;padding:0 8px;font-weight:600;color:${palette.INK}}a.go:focus-visible{outline:3px solid ${palette.INK};outline-offset:2px}.note{color:${palette.MUTED}}`;
const STYLE_HASH = "'sha256-" + createHash('sha256').update(STYLE).digest('base64') + "'";
const PAGE_CSP = `default-src 'none'; style-src ${STYLE_HASH}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`;

type Key = (typeof STAFF_KEYS)[number];
/** The page's words: English from the i18n table. Nothing is typed here, and nothing is ever translated by the build. */
const t = (k: Key) => STRINGS.EN[k].value;
// Until EVERY one of the five languages has every string, the page is English and says so (the server never learns his
// language: it is kept on the phone). A supplied language is added here, with its review mark, when the strings arrive.
const ENGLISH_ONLY = LOCALES.some((l) => l.id !== 'EN' && STAFF_KEYS.some((k) => !STRINGS[l.id]?.[k]));
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const isWrite = (method: string) => !isRead(method);

function page(title: string, lines: string[], next: { href: string; text: string }): string {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>${esc(title)}</title><style>${STYLE}</style></head><body><main>`
    + `<p><a class="go" href="/help">${esc(t('staff_gate_help'))}</a></p>`
    + `<h1>${esc(title)}</h1>` + lines.map((l) => `<p>${esc(l)}</p>`).join('')
    + `<p><a class="go" href="${next.href}">${esc(next.text)}</a></p>`
    + (ENGLISH_ONLY ? `<p class="note">${esc(t('staff_gate_english_only'))}</p>` : '')
    + '</main></body></html>';
}

/** The hook's answer for a gated request. Every answer: private, no-store, and the marker x-mcsa-gate: <area>. */
export function gateResponse(gate: Exclude<GateAnswer, null>, c: GateContext): Response {
  const base = { 'cache-control': 'private, no-store', 'x-mcsa-gate': gate.area };
  const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...base, 'content-type': 'application/json', ...extra } });
  const html = (status: number, body: string, extra: Record<string, string> = {}) =>
    new Response(body, { status, headers: { ...base, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PAGE_CSP, ...extra } });
  const notSaved = isWrite(c.method) ? [t('staff_gate_not_saved')] : [];

  // the sign-in check itself failed (a database hiccup): say so, never "you are not signed in"
  if (c.lookupFailed && gate.status === 403) {
    const msg = t('staff_gate_check_failed');
    const lines = [msg, ...notSaved];
    if (c.isDataRequest) return json(503, { message: msg }, { 'retry-after': '30' });
    if (c.isAction) return json(503, { type: 'error', error: { message: lines.join(' ') } }, { 'retry-after': '30' });
    return html(503, page(t('staff_gate_check_title'), lines, { href: '/', text: t('staff_gate_back') }), { 'retry-after': '30' });
  }

  if (gate.status === 303) {
    // SvelteKit's client expects its own JSON redirect for page data and enhanced actions, not a raw 303
    if (c.isDataRequest) return json(200, { type: 'redirect', location: gate.location });
    if (c.isAction) return json(200, { type: 'redirect', status: 303, location: gate.location });
    return new Response(null, { status: 303, headers: { ...base, location: gate.location } });
  }

  const title = t(`staff_gate_title_${gate.area}`);
  const why = t(c.signedIn ? 'staff_gate_why_signed_in' : 'staff_gate_why_signed_out');
  const lines = [why, ...notSaved];
  if (c.isDataRequest) return json(403, { message: `${title}. ${why}` });
  if (c.isAction) return json(403, { type: 'error', error: { message: `${title}. ${lines.join(' ')}` } });
  return html(403, page(title, lines, c.signedIn ? { href: '/', text: t('staff_gate_back') } : { href: '/signin', text: t('staff_gate_sign_in') }));
}

/**
 * L377 (operator, 26 Nov: "Yes, audit event"): a refused attempt on a staff area by a SIGNED-IN account is an audit
 * event: when (the log's own time), who (the account id: a staff or pseudonymous reference), which area, the method,
 * his role. Never the path, the query or anything he sent (a path is his text; the area is ours). No event when nobody
 * is signed in (no one to name, and anyone on the internet could fill the append-only log), when the gate only
 * redirected (the E3 wall, enrolment), or when the sign-in check itself failed (nothing was decided). Pure.
 */
const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
export type RefusalEvent = { actor: string; eventType: 'staff.area_refused'; meta: { area: StaffArea; method: string; role: string; expertStatus: string } };
export function refusalEvent(gate: GateAnswer, session: App.Locals['session'], method: string, lookupFailed: boolean): RefusalEvent | null {
  if (!gate || gate.status !== 403 || !session || lookupFailed) return null;
  return { actor: session.accountId, eventType: 'staff.area_refused', meta: { area: gate.area, method: METHODS.includes(method) ? method : 'OTHER', role: session.role, expertStatus: session.expertStatus } };
}

/**
 * One event per account and area in ten minutes: a signed-in account retrying (or a script) cannot fill the append-only
 * chain. Held in this process's memory, bounded (the oldest entries go first): on several servers each keeps its own
 * count, so the log may carry a few more entries, never fewer than one per window.
 */
export function makeRefusalLimiter(max = 5000, windowMs = 600_000) {
  const last = new Map<string, number>();
  const first = (accountId: string, area: string, now: number): boolean => {
    const key = `${accountId}:${area}`;
    const seen = last.get(key);
    if (seen !== undefined && now - seen < windowMs) return false;
    last.delete(key); // re-insert so the map stays in order of last write
    last.set(key, now);
    while (last.size > max) last.delete(last.keys().next().value as string);
    return true;
  };
  first.size = () => last.size;
  return first;
}
const firstInWindow = makeRefusalLimiter();

/** Write the refusal to the audit log. Never throws (auditEvent buffers a failed write); the hook does not wait on it. */
export async function recordRefusal(gate: GateAnswer, session: App.Locals['session'], method: string, lookupFailed: boolean, now = Date.now()): Promise<boolean> {
  const e = refusalEvent(gate, session, method, lookupFailed);
  if (!e || !firstInWindow(e.actor, e.meta.area, now)) return false;
  await auditEvent(e.actor, e.eventType, e.meta);
  return true;
}
