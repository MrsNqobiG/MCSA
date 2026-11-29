import { createHash } from 'node:crypto';
import { isStaff, isPendingExpert, needsMfaEnrolment, type StaffRole } from './authz';
import { auditEvent } from './audit';
import { palette, WHITE } from '../generated/tokens';
import { STRINGS, STAFF_KEYS, LOCALES, UNREVIEWED_FOOTNOTE } from '../generated/i18n';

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
 * L377: the page's words come from the i18n table (config/i18n/staff.v0.json, NEEDS-SOURCE + COPY-UNREVIEWED) and its
 * colours from the tokens module (the website-look kit is NOT on this branch: 'Website look' is not built); a refused signed-in attempt is written to the audit log (refusalEvent / recordRefusal below).
 */
export type StaffArea = 'admin' | 'verify' | 'expert' | 'moderate' | 'review';
export type GateAnswer = { status: 403; area: StaffArea } | { status: 303; location: '/mfa/enrol' | '/?screen=pro3'; area: StaffArea } | null;
export type GateContext = { method: string; isDataRequest: boolean; isAction: boolean; signedIn: boolean; lookupFailed: boolean; pendingExpert?: boolean };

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
const STYLE = `body{margin:0;padding:16px;background:${WHITE};color:${palette.INK};font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}main{max-width:40rem;margin:0 auto}section+section{margin-top:24px}h1{font-size:1.4rem;margin:16px 0 8px}p{margin:0 0 8px}a.go{display:flex;align-items:center;min-height:48px;padding:0 8px;font-weight:600;color:${palette.INK}}a.go:focus-visible{outline:3px solid ${palette.INK};outline-offset:2px}.note{color:${palette.MUTED}}`;
const STYLE_HASH = "'sha256-" + createHash('sha256').update(STYLE).digest('base64') + "'";
const PAGE_CSP = `default-src 'none'; style-src ${STYLE_HASH}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`;

type Key = (typeof STAFF_KEYS)[number] | 'need';
export type Strings = Record<string, Record<string, { value: string; display: string; review: string } | undefined>>;
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isWrite = (method: string) => !isRead(method);

type Model = { title: Key; lines: Key[]; next: { href: string; text: Key } };

/**
 * The page. The server never learns his language (it is kept on the phone) and the page has no script, so every
 * language that has words is shown on the one page: English first (the source language), then a block for each language
 * with at least one of this page's strings supplied. Inside a block a missing string is shown in English, never
 * invented, and an unreviewed string carries the mark, with the footnote under the page. While any language lacks any
 * string the page says so. Nothing here is typed in: every word is from the i18n table.
 */
function page(m: Model, table: Strings): string {
  const en = (k: Key) => table.EN[k]!.value;
  const keys: Key[] = [m.title, ...m.lines, m.next.text];
  const others = LOCALES.filter((l) => l.id !== 'EN');
  const shown = others.filter((l) => keys.some((k) => table[l.id]?.[k]));
  const missing = others.some((l) => STAFF_KEYS.some((k) => !table[l.id]?.[k]));
  let marked = false;
  const word = (loc: string, k: Key) => {
    const s = loc === 'EN' ? undefined : table[loc]?.[k];
    if (!s) return esc(en(k));
    if (s.review !== 'REVIEWED') marked = true;
    return esc(s.display);
  };
  const block = (loc: string, lang: string) =>
    `<section lang="${lang}"><p><a class="go" href="/help">${word(loc, 'need')}</a></p>`
    + `<h1>${word(loc, m.title)}</h1>` + m.lines.map((l) => `<p>${word(loc, l)}</p>`).join('')
    + `<p><a class="go" href="${m.next.href}">${word(loc, m.next.text)}</a></p></section>`;
  const body = block('EN', 'en') + shown.map((l) => block(l.id, l.bcp47)).join('');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>${esc(en(m.title))}</title><style>${STYLE}</style></head><body><main>` + body
    + (missing ? `<p class="note">${esc(en('staff_gate_languages_missing'))}</p>` : '')
    + (marked ? `<p class="note">${esc(UNREVIEWED_FOOTNOTE)}</p>` : '')
    + '</main></body></html>';
}

/** The hook's answer for a gated request. Every answer: private, no-store, and the marker x-mcsa-gate: <area>. */
export function gateResponse(gate: Exclude<GateAnswer, null>, c: GateContext, table: Strings = STRINGS): Response {
  const base = { 'cache-control': 'private, no-store', 'x-mcsa-gate': gate.area };
  const en = (k: Key) => table.EN[k]!.value;
  const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...base, 'content-type': 'application/json', ...extra } });
  const html = (status: number, m: Model, extra: Record<string, string> = {}) =>
    new Response(page(m, table), { status, headers: { ...base, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PAGE_CSP, ...extra } });
  const notSaved: Key[] = isWrite(c.method) ? ['staff_gate_not_saved'] : [];
  const say = (keys: Key[]) => keys.map(en).join(' '); // page data and enhanced actions carry English (the client shows it as text)

  // the sign-in check itself failed (a database hiccup): say so, never "you are not signed in". The one next step is
  // the SAME page again (an expert mid-claim must not be sent away from his queue), never "back to the start".
  if (c.lookupFailed && gate.status === 403) {
    const lines: Key[] = ['staff_gate_check_failed', ...notSaved];
    if (c.isDataRequest) return json(503, { message: en('staff_gate_check_failed') }, { 'retry-after': '30' });
    if (c.isAction) return json(503, { type: 'error', error: { message: say(lines) } }, { 'retry-after': '30' });
    return html(503, { title: 'staff_gate_check_title', lines, next: { href: '', text: 'staff_gate_try_again' } }, { 'retry-after': '30' });
  }

  if (gate.status === 303) {
    // SvelteKit's client expects its own JSON redirect for page data and enhanced actions, not a raw 303
    if (c.isDataRequest) return json(200, { type: 'redirect', location: gate.location });
    if (c.isAction) return json(200, { type: 'redirect', status: 303, location: gate.location });
    return new Response(null, { status: 303, headers: { ...base, location: gate.location } });
  }

  const title = `staff_gate_title_${gate.area}` as Key;
  const why: Key = c.pendingExpert ? 'staff_gate_why_pending' : c.signedIn ? 'staff_gate_why_signed_in' : 'staff_gate_why_signed_out';
  const lines: Key[] = [why, ...notSaved];
  if (c.isDataRequest) return json(403, { message: `${en(title)}. ${en(why)}` });
  if (c.isAction) return json(403, { type: 'error', error: { message: `${en(title)}. ${say(lines)}` } });
  return html(403, { title, lines, next: c.signedIn ? { href: '/', text: 'staff_gate_back' } : { href: '/signin', text: 'staff_gate_sign_in' } });
}

/**
 * L377 (operator, 26 Nov: "Yes, audit event ... It records when, which route, and a staff or pseudonymous reference
 * only. No content."): a refused attempt on a staff area by a SIGNED-IN account is an audit event: when (the log's own
 * time), who (the account id), and which route: the method and SvelteKit's own route pattern (the build's text, e.g.
 * "/admin/decrypt"; "unmatched" for a path no route answers). Never the path he typed, the query or anything he sent,
 * and nothing else about him. No event when nobody is signed in (no one to name, and anyone on the internet could fill
 * the append-only log), when the gate only redirected (the E3 wall, enrolment), or when the sign-in check itself failed
 * (nothing was decided). Pure.
 */
const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
export type RefusalEvent = { actor: string; eventType: 'staff.area_refused'; meta: { route: string; method: string } };
export function refusalEvent(gate: GateAnswer, session: App.Locals['session'], method: string, lookupFailed: boolean, routeId: string | null): RefusalEvent | null {
  if (!gate || gate.status !== 403 || !session || lookupFailed) return null;
  return { actor: session.accountId, eventType: 'staff.area_refused', meta: { route: routeId ?? 'unmatched', method: METHODS.includes(method) ? method : 'OTHER' } };
}

/**
 * ⟦OPEN-OPERATOR⟧ (not asked for; the gate of 29 Nov questioned it): the SAME refused request (account, method, route)
 * is written once in ten minutes, so a signed-in account retrying, or a script, cannot fill the append-only chain. A
 * different route or a write after a read is always written. Held in this process's memory, bounded (the oldest
 * entries go first): on several servers each keeps its own count, so the log may carry a few more entries.
 */
export function makeRefusalLimiter(max = 5000, windowMs = 600_000) {
  const last = new Map<string, number>();
  const first = (key: string, now: number): boolean => {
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
export async function recordRefusal(gate: GateAnswer, session: App.Locals['session'], method: string, lookupFailed: boolean, routeId: string | null, now = Date.now()): Promise<boolean> {
  const e = refusalEvent(gate, session, method, lookupFailed, routeId);
  if (!e || !firstInWindow(`${e.actor} ${e.meta.method} ${e.meta.route}`, now)) return false;
  await auditEvent(e.actor, e.eventType, e.meta);
  return true;
}
