import { createHash } from 'node:crypto';
import { isStaff, isPendingExpert, needsMfaEnrolment, type StaffRole } from './authz';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { recordFailOpen } from './metrics';
import { enqueueAuditEvent } from './audit-queue';
import { LOOK_STATIC_CSS, LOOK_STATIC_CSP_FONT_SRC } from '../generated/look-static';
import { STRINGS, LOCALES, UNREVIEWED_FOOTNOTE, INCOMPLETE_SUFFIX } from '../generated/i18n';
import { STAFF_KEYS, STAFF_STRINGS } from '../generated/staff-i18n';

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
 * look from the website kit's generated block (src/lib/generated/look-static.ts, K1); a refused signed-in attempt is written to the audit log (refusalEvent / recordRefusal below).
 */
export type StaffArea = 'admin' | 'verify' | 'expert' | 'moderate' | 'review';
export type GateAnswer = { status: 403; area: StaffArea } | { status: 303; location: '/mfa/enrol' | '/?screen=pro3'; area: StaffArea } | null;
export type GateContext = { method: string; isDataRequest: boolean; isAction: boolean; signedIn: boolean; lookupFailed: boolean; expertStatus?: string };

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

// The look (K1, Screens and look, operator 29 Nov "speed up the website look"; the website look supersedes the old
// flat palette for the app, OPERATOR_DECISIONS "Match the website"): one generated style block that styles this
// page's markup as it is. Allowed by its hash; its two faces load from our own origin only.
const STYLE = LOOK_STATIC_CSS;
const STYLE_HASH = "'sha256-" + createHash('sha256').update(STYLE).digest('base64') + "'";
const PAGE_CSP = `default-src 'none'; style-src ${STYLE_HASH}; ${LOOK_STATIC_CSP_FONT_SRC}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`;

type Key = (typeof STAFF_KEYS)[number] | 'need';
type Entry = { value: string; display: string; review: string };
export type Strings = Record<string, Record<string, Entry | undefined>>;
const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isWrite = (method: string) => !isRead(method);
/** The page's words: the design's own help line from the app's table, the rest from the server-only staff table. */
const TABLE: Strings = Object.fromEntries(LOCALES.map((l) => [l.id, { ...STAFF_STRINGS[l.id], need: STRINGS[l.id]?.need }]));

type Model = { title: Key; lines: Key[]; next: { href: string; text: Key } };

/**
 * The page. The server never learns his language (it is kept on the phone) and the page has no script, so every
 * language that has words is shown on the one page:
 *  - first, the help link in English and in every language that has the design's own help line (isiZulu, isiXhosa
 *    today), so the numbers are one tap away in his language even where nothing else on the page is translated;
 *  - then the English block, then one block per language with at least one of this page's own strings supplied. In such
 *    a block a missing string is shown in English inside lang="en" (a screen reader says it in English) and the block is
 *    marked incomplete; an unreviewed string carries the mark, with the footnote under the page;
 *  - last, the languages this page is not yet in, by name.
 * Nothing here is typed in: every word is from the i18n tables.
 */
function page(m: Model, table: Strings): string {
  const en = (k: Key) => table.EN[k]!.value;
  const keys: Key[] = [m.title, ...m.lines, m.next.text];
  const others = LOCALES.filter((l) => l.id !== 'EN');
  let marked = false;
  const own = (loc: string, k: Key) => { const s = table[loc]?.[k]; if (s && s.review !== 'REVIEWED') marked = true; return s; };
  const helpLinks = [`<a class="go" href="/help" lang="en">${esc(en('need'))}</a>`,
    ...others.filter((l) => table[l.id]?.need).map((l) => `<a class="go" href="/help" lang="${l.bcp47}">${esc(own(l.id, 'need')!.display)}</a>`)];
  const block = (loc: string, lang: string) => {
    let fellBack = false;
    const word = (k: Key) => {
      const s = loc === 'EN' ? undefined : own(loc, k);
      if (loc === 'EN') return esc(en(k));
      if (!s) { fellBack = true; return `<span lang="en">${esc(en(k))}</span>`; }
      return esc(s.display);
    };
    const inner = `<h1>${word(m.title)}</h1>` + m.lines.map((l) => `<p>${word(l)}</p>`).join('') + `<p><a class="go" href="${m.next.href}">${word(m.next.text)}</a></p>`;
    const name = LOCALES.find((l) => l.id === loc)!;
    return `<section lang="${lang}">` + (loc === 'EN' ? '' : `<p class="note">${esc(name.id)}${fellBack ? esc(INCOMPLETE_SUFFIX) : ''}</p>`) + inner + '</section>';
  };
  const shown = others.filter((l) => keys.some((k) => k !== 'need' && table[l.id]?.[k]));
  const missing = others.filter((l) => (['need', ...STAFF_KEYS] as Key[]).some((k) => !table[l.id]?.[k])).map((l) => l.id);
  const body = `<nav>${helpLinks.map((h) => `<p>${h}</p>`).join('')}</nav>` + block('EN', 'en') + shown.map((l) => block(l.id, l.bcp47)).join('');
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
    + `<title>${esc(en(m.title))}</title><style>${STYLE}</style></head><body><main>` + body
    + (missing.length ? `<p class="note">${esc(en('staff_gate_languages_missing'))} ${esc(missing.join(', '))}</p>` : '')
    + (marked ? `<p class="note">${esc(UNREVIEWED_FOOTNOTE)}</p>` : '')
    + '</main></body></html>';
}

/** The areas a verified expert may enter: only there does "not verified yet" explain a refusal (derived, never retyped). */
const expertArea = (area: StaffArea) => AREAS.find((x) => x.area === area)!.roles.includes('expert');

/** The hook's answer for a gated request. Every answer: private, no-store, and the marker x-mcsa-gate: <area>. */
export function gateResponse(gate: Exclude<GateAnswer, null>, c: GateContext, table: Strings = TABLE): Response {
  const base = { 'cache-control': 'private, no-store', 'x-mcsa-gate': gate.area };
  const en = (k: Key) => table.EN[k]!.value;
  const json = (status: number, body: unknown, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...base, 'content-type': 'application/json', ...extra } });
  const html = (status: number, m: Model, extra: Record<string, string> = {}) =>
    new Response(page(m, table), { status, headers: { ...base, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PAGE_CSP, ...extra } });
  const done: Key[] = isWrite(c.method) ? ['staff_gate_nothing_done', 'staff_gate_not_saved'] : ['staff_gate_nothing_done'];
  const say = (keys: Key[]) => keys.map(en).join(' '); // page data and enhanced actions carry English (the client shows it as text)

  // the sign-in check itself failed (a database hiccup): say so, never "you are not signed in". The one next step is
  // the SAME page again (an expert mid-claim must not be sent away from his queue), never "back to the start".
  if (c.lookupFailed && gate.status === 403) {
    const lines: Key[] = ['staff_gate_check_failed', ...done];
    if (c.isDataRequest) return json(503, { message: say(lines) }, { 'retry-after': '30' });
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
  // "not verified yet" only for an expert still WAITING (not declined) on an area a verified expert may enter
  const why: Key = c.expertStatus === 'pending' && expertArea(gate.area) ? 'staff_gate_why_pending' : c.signedIn ? 'staff_gate_why_signed_in' : 'staff_gate_why_signed_out';
  const lines: Key[] = [why, ...done];
  if (c.isDataRequest) return json(403, { message: `${en(title)}. ${say(lines)}` });
  if (c.isAction) return json(403, { type: 'error', error: { message: `${en(title)}. ${say(lines)}` } });
  return html(403, { title, lines, next: c.signedIn ? { href: '/', text: 'staff_gate_back' } : { href: '/signin', text: 'staff_gate_sign_in' } });
}

/** SvelteKit's own rule for an enhanced form action (is_action_json_request): a POST whose Accept prefers JSON over HTML. */
function prefersJson(accept: string): boolean {
  const parts: { type: string; subtype: string; q: number; i: number }[] = [];
  accept.split(',').forEach((str, i) => {
    const m = /^[ \t]*([^/ \t]+)\/([^; \t]+)[ \t]*(?:;[ \t]*q=([0-9.]+))?/.exec(str);
    if (m) parts.push({ type: m[1], subtype: m[2], q: +(m[3] ?? '1'), i });
  });
  parts.sort((a, b) => (a.q !== b.q ? b.q - a.q : (a.subtype === '*') !== (b.subtype === '*') ? (a.subtype === '*' ? 1 : -1) : (a.type === '*') !== (b.type === '*') ? (a.type === '*' ? 1 : -1) : a.i - b.i));
  const rank = (mime: string) => { const [t, st] = mime.split('/'); return parts.findIndex((p) => (p.type === t || p.type === '*') && (p.subtype === st || p.subtype === '*')); };
  const j = rank('application/json'), h = rank('text/html');
  return j !== -1 && (h === -1 || j <= h) && parts[j].q > 0;
}

/**
 * The context the hook gives the gate, built here so it is tested (gate of 29 Nov: nothing tested what the hook built).
 * lookupFailed: the session read threw, or the operational store is not configured (nothing could be checked).
 */
export function buildGateContext(r: { method: string; headers: Headers; isDataRequest: boolean; session: App.Locals['session']; lookupFailed: boolean; operationalConfigured: boolean }): GateContext {
  const isAction = r.method === 'POST' && (r.headers.get('x-sveltekit-action') === 'true' || prefersJson(r.headers.get('accept') ?? '*/*'));
  return {
    method: r.method, isDataRequest: r.isDataRequest, isAction,
    signedIn: r.session !== null, lookupFailed: r.lookupFailed || !r.operationalConfigured,
    expertStatus: r.session?.role === 'expert' ? r.session.expertStatus : undefined
  };
}

/**
 * L377 (operator, 26 Nov: "Yes, audit event ... It records when, which route, and a staff or pseudonymous reference
 * only. No content."; 29 Nov via the supervisor: log EVERY refused attempt, de-duplicate in a view, never in the log):
 * a refused attempt on a staff area by a SIGNED-IN account is an audit event: when (the log's own time), who (the account
 * id), and which route: the method and SvelteKit's own route pattern (the build's text, e.g. "/admin/decrypt"), or
 * "/<area>/(unmatched)" for a path no route answers (the area is one of five fixed words). Never the path he typed, the
 * query or anything he sent. No event when nobody is signed in (no one to name; anyone could fill the
 * append-only log) and all five areas are covered: both settled by the operator 29 Nov (OPERATOR_ANSWERS_2026-11-08.md). No event
 * when the gate only redirected (the E3 wall, enrolment) or the sign-in check failed (nothing was decided). Pure.
 */
const METHODS = ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'];
export type RefusalEvent = { actor: string; eventType: 'staff.area_refused'; meta: { route: string; method: string } };
export function refusalEvent(gate: GateAnswer, session: App.Locals['session'], method: string, lookupFailed: boolean, routeId: string | null): RefusalEvent | null {
  if (!gate || gate.status !== 403 || !session || lookupFailed) return null;
  return { actor: session.accountId, eventType: 'staff.area_refused', meta: { route: routeId ?? `/${gate.area}/(unmatched)`, method: METHODS.includes(method) ? method : 'OTHER' } };
}

/**
 * Write the refusal to the audit log. L380 gate (CORR-1): accounts are free, so refusals must never crowd the crisis
 * path's own audit writes off the shared pool. They go through ONE serial writer (at most one refusal insert at a time).
 * L395 (operator 30 Nov, "Cap per account"): each account's first REFUSAL_CAP_PER_HOUR refusals in a clock hour (UTC) are
 * written one by one; the rest of that hour are COUNTED, and one `staff.area_refused_more {count, from, to}` entry says how
 * many. L398 (full gate on L395):
 *   · the writer inserts itself (same logging and fail-open counting as auditEvent), so a refusal whose insert FAILS goes
 *     to the queue's own `overflow` segment, never the main queue that carries crisis events; past REFUSAL_BACKLOG
 *     waiting, a refusal goes straight to overflow;
 *   · operator 30 Nov ("have our cake and eat it"): when the overflow file has no room (its budget, or the disk's reserve
 *     for crisis entries), the refusal is COUNTED into that account's hourly count instead: nothing is lost, the crisis
 *     record keeps its room. The count therefore means "refusals that hour not written one by one";
 *   · the tally never forgets an account in its current hour (that re-armed the cap). Past REFUSAL_TALLY_MAX accounts in
 *     one hour (operator 30 Nov: "Count them together"), a NEW account's refusals that hour are counted in one shared entry
 *     (`actor: system:staff-refusals`, meta `{count, from, to, shared: true}`): the cap holds for everyone, and who did
 *     those is not told apart;
 *   · counts are written when the hour has ended (flushRefusalTallies, every minute), when he is refused in a later hour,
 *     and at shutdown (flushAllRefusals on SvelteKit's shutdown event, which waits for the writer).
 * Limitations, stated: a hard crash loses the current hour's counts and up to REFUSAL_BACKLOG entries waiting in memory;
 * after any restart an account starts a fresh 30 in that hour; each server keeps its own tally (N servers: up to N x 30).
 * Never throws; the hook does not wait on it.
 */
export const REFUSAL_BACKLOG = 200;
export const REFUSAL_CAP_PER_HOUR = 30;
export const REFUSAL_TALLY_MAX = 10_000;
export const SHARED_ACTOR = 'system:staff-refusals';
/**
 * L398 (operator 30 Nov via the supervisor: "Add a per-IP bound", set GENEROUSLY: many men share one mobile-network
 * address). Past REFUSAL_CAP_PER_SOURCE single entries from one source address in a clock hour, further refusals from it
 * are COUNTED into each account's hourly count instead of written one by one: nothing is lost, and throwaway accounts
 * from one place cannot flood. The address is never written anywhere: only its sha256 is held, in memory, for the hour.
 * Past REFUSAL_SOURCE_MAX addresses in one hour, a new address has no source bound that hour (the per-account cap still
 * applies): stated, not hidden.
 */
export const REFUSAL_CAP_PER_SOURCE = 300;
export const REFUSAL_SOURCE_MAX = 10_000;
const sources = new Map<string, { hour: number; singles: number }>();
/** May this source address have one more single entry this hour? Counts it if so. */
function sourceAllows(source: string | null, hour: number): boolean {
  if (!source) return true;
  const key = createHash('sha256').update(source).digest('base64');
  let st = sources.get(key);
  if (st && st.hour !== hour) { sources.delete(key); st = undefined; }
  if (!st) {
    if (sources.size >= REFUSAL_SOURCE_MAX) for (const [k, v] of [...sources]) if (v.hour < hour) sources.delete(k);
    if (sources.size >= REFUSAL_SOURCE_MAX) return true; // stated limitation: no source bound for a new address this hour
    st = { hour, singles: 0 };
    sources.set(key, st);
  }
  if (st.singles >= REFUSAL_CAP_PER_SOURCE) return false;
  st.singles++;
  return true;
}
const HOUR = 3600e3;
let writer: Promise<unknown> = Promise.resolve();
let waiting = 0;
type Tally = { hour: number; logged: number; more: number };
const tally = new Map<string, Tally>();
let shared: { hour: number; more: number } | null = null;

/** Count a refusal that could not be written (no room on disk) into its account's count for the hour. */
function fold(actor: string, now: number): void {
  if (actor === SHARED_ACTOR) { const h = Math.floor(now / HOUR); if (!shared || shared.hour !== h) shared = { hour: h, more: 0 }; shared.more++; return; }
  const t = tally.get(actor);
  if (t) t.more++;
  else { const h = Math.floor(now / HOUR); if (!shared || shared.hour !== h) shared = { hour: h, more: 0 }; shared.more++; }
}
async function insert(actor: string, eventType: string, meta: Record<string, unknown>): Promise<void> {
  if (!storeConfigured('audit')) { log.error('audit_store_unavailable', { eventType }); recordFailOpen('audit_store_unavailable'); }
  else {
    try { await getPool('audit').query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [actor, eventType, JSON.stringify(meta)]); return; }
    catch { log.error('audit_write_failed', { eventType }); recordFailOpen('audit_write_failed'); }
  }
  queueOrCount(actor, eventType, meta);
}
function queueOrCount(actor: string, eventType: string, meta: Record<string, unknown>): void {
  if (enqueueAuditEvent(actor, eventType, meta, new Date(), 'overflow')) return;
  // no room for it on disk: a single refusal is counted; a count entry itself goes to the main queue (one line per
  // account and hour), and only if the disk refuses that too is it lost (counted lost by the queue)
  if (eventType === 'staff.area_refused') fold(actor, Date.now());
  else enqueueAuditEvent(actor, eventType, meta);
}
async function write(actor: string, eventType: string, meta: Record<string, unknown>): Promise<void> {
  if (waiting >= REFUSAL_BACKLOG) { queueOrCount(actor, eventType, meta); return; }
  waiting++;
  const run = writer.then(() => insert(actor, eventType, meta)).finally(() => { waiting--; });
  writer = run.catch(() => {});
  await run.catch(() => {});
}
const span = (hour: number) => ({ from: new Date(hour * HOUR).toISOString(), to: new Date((hour + 1) * HOUR).toISOString() });
function summary(actor: string, t: Tally): Promise<void> | null {
  if (!t.more) return null;
  return write(actor, 'staff.area_refused_more', { count: t.more, ...span(t.hour) });
}
function sharedSummary(): Promise<void> | null {
  if (!shared?.more) return null;
  const s = shared; shared = null;
  return write(SHARED_ACTOR, 'staff.area_refused_more', { count: s.more, ...span(s.hour), shared: true });
}

export async function recordRefusal(gate: GateAnswer, session: App.Locals['session'], method: string, lookupFailed: boolean, routeId: string | null, now = Date.now(), source: string | null = null): Promise<boolean> {
  const e = refusalEvent(gate, session, method, lookupFailed, routeId);
  if (!e) return false;
  const hour = Math.floor(now / HOUR);
  const pending: (Promise<void> | null)[] = [];
  if (shared && shared.hour !== hour) pending.push(sharedSummary());
  let t = tally.get(e.actor);
  if (t && t.hour !== hour) { pending.push(summary(e.actor, t)); tally.delete(e.actor); t = undefined; }
  if (!t && tally.size >= REFUSAL_TALLY_MAX) {
    // make room from hours that have ended only (their counts are written); never forget an account's current hour
    for (const [a, old] of [...tally]) { if (old.hour < hour) { tally.delete(a); pending.push(summary(a, old)); } }
  }
  if (!t && tally.size >= REFUSAL_TALLY_MAX) {
    if (!shared || shared.hour !== hour) shared = { hour, more: 0 };
    shared.more++; // operator 30 Nov: "Count them together"
    await Promise.all(pending);
    return true;
  }
  if (!t) { t = { hour, logged: 0, more: 0 }; tally.set(e.actor, t); }
  if (t.logged < REFUSAL_CAP_PER_HOUR && sourceAllows(source, hour)) { t.logged++; pending.push(write(e.actor, e.eventType, e.meta)); }
  else t.more++;
  await Promise.all(pending);
  return true;
}

/** Write the count of every hour that has ended (the hook calls this every minute). Never throws. */
export async function flushRefusalTallies(now = Date.now()): Promise<void> {
  const hour = Math.floor(now / HOUR);
  const pending: (Promise<void> | null)[] = [];
  for (const [actor, t] of [...tally]) {
    if (t.hour >= hour) continue;
    tally.delete(actor);
    pending.push(summary(actor, t));
  }
  if (shared && shared.hour < hour) pending.push(sharedSummary());
  await Promise.all(pending);
}
/** At shutdown: write EVERY count, the current hour's too, and wait until the writer has finished. Never throws. */
export async function flushAllRefusals(): Promise<void> {
  const pending: (Promise<void> | null)[] = [];
  for (const [actor, t] of [...tally]) { tally.delete(actor); pending.push(summary(actor, t)); }
  pending.push(sharedSummary());
  await Promise.all(pending);
  await writer.catch(() => {});
}
/** Tests only. */
export const _refusalTallySize = (): number => tally.size;
/** Tests only: no address is ever exposed, only how many are held. */
export const _refusalSourceCount = (): number => sources.size;
