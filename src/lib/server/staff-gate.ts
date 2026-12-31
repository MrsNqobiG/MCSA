import { createHash, createHmac, randomBytes } from 'node:crypto';
import type { RequestEvent } from '@sveltejs/kit';
import caps from '../../../config/staff-refusals.v0.json';
import words from '../../../config/i18n/staff.v0.json';
import { LOOK_STATIC_CSP_FONT_SRC, LOOK_STATIC_CSS } from '../generated/look-static';
import { LOCALES, STRINGS, UNREVIEWED_FOOTNOTE } from '../generated/i18n';
import { isPendingExpert, isStaff, type Session, type StaffRole } from './authz';
import { getPool } from './db';
import { log } from './log';
import { every, finishing, whenStopping } from './shutdown';

/**
 * L822 — one rule in front of every staff area (operator, 26 Nov: "Yes, all staff areas"). The hook asks it once, before
 * any page runs, so a staff page added later is refused to the wrong person even if it forgets to check. The pages keep
 * their own checks; the second-factor step stays with them.
 * The decision needs no database, no count and no log: if any of those is down, a verified expert still gets in and
 * everyone else is still turned away. A path outside the five areas (/help and the crisis routes among them) leaves at
 * the first line. What is recorded, and how much, is at the bottom of this file.
 */
export const AREAS = {
  admin: ['admin'],
  verify: ['moderator', 'admin'],
  expert: ['expert'],
  moderate: ['moderator', 'admin'],
  review: ['moderator', 'expert', 'admin'],
  staff: ['expert', 'moderator', 'admin']
} as const satisfies Record<string, readonly StaffRole[]>;
type Area = keyof typeof AREAS;
/** Pages inside /expert that someone still waiting to be verified may use as well: what they are asked to do, and their own check. */
export const APPLICANTS: string[] = ['/expert/agreement', '/expert/check', '/expert/notice', '/expert/tour'];
/** Pages inside a staff area that are for other people too and check for themselves who may use them: a man whose role ended, or who stepped back, reads his own, an invite link is for whoever holds it, and the huddle asks in its own code. */
export const OWN_CHECK: string[] = ['/staff/ended', '/staff/goodbye', '/staff/huddle', '/staff/join/[code]'];
/** Single pages open to more people than the rest of their area. */
export const WIDER: Record<string, readonly StaffRole[]> = {
  '/expert/alerts': ['expert', 'admin'] // SG4: an admin's own phone alerts
};

/** The area a request is for: from the router's own answer, or from the address when no page answers it. */
export function areaOf(routeId: string | null, pathname: string): Area | null {
  const first = (p: string) => p.split('/').find((x) => x && !/^\(.*\)$/.test(x)) ?? '';
  let path = pathname;
  try { path = decodeURI(pathname); } catch { /* badly written: judge it as it stands */ }
  return [first(routeId ?? ''), first(path)].find((x): x is Area => Object.hasOwn(AREAS, x)) ?? null;
}

/** null: go on to the page. Otherwise the answer to give instead. */
export function staffGate(event: RequestEvent): Response | null {
  const area = areaOf(event.route.id, event.url.pathname);
  if (!area || OWN_CHECK.includes(event.route.id ?? '')) return null;
  const who = event.locals.session, method = event.request.method;
  if (isStaff(who, WIDER[event.route.id ?? ''] ?? AREAS[area])) return null;
  const reading = method === 'GET' || method === 'HEAD';
  if (isPendingExpert(who) && (APPLICANTS.includes(event.route.id ?? '') || (event.route.id === '/expert' && reading))) return null; // /expert sends him to his waiting page
  const unchecked = !who && event.locals.sessionUnknown === true;
  if (who) record(event, area, who);

  const w = words.EN;
  const waiting = area === 'expert' && isPendingExpert(who);
  const title = unchecked ? w.check_title : w[`title_${area}`];
  const why = unchecked ? w.check_failed : !who ? w.why_signed_out : waiting ? w.why_pending : w.why_signed_in;
  const lines = reading ? [why] : [why, w.not_done];
  const status = unchecked ? 503 : 403;
  const headers: Record<string, string> = unchecked ? { 'retry-after': '5' } : {};
  const message = [title + '.', ...lines].join(' ');
  if (event.isDataRequest) return Response.json({ message }, { status, headers });
  if (event.request.headers.get('x-sveltekit-action') === 'true') return Response.json({ type: 'error', status, error: { message } }, { status, headers });
  const next = unchecked ? { href: event.url.pathname, text: w.try_again } : waiting ? { href: '/?screen=pro3', text: w.waiting } : who ? { href: '/', text: w.back } : { href: '/signin', text: w.sign_in };
  return new Response(page(title, lines, next), { status, headers: { ...headers, 'content-type': 'text/html; charset=utf-8', 'content-security-policy': PAGE_CSP } });
}

const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PAGE_CSP = `default-src 'none'; style-src 'sha256-${createHash('sha256').update(LOOK_STATIC_CSS).digest('base64')}'; ${LOOK_STATIC_CSP_FONT_SRC}; frame-ancestors 'none'; base-uri 'none'; form-action 'none'`;

/** The website look, no script. The help link comes first, in every language that has the design's own help line. */
function page(title: string, lines: string[], next: { href: string; text: string }): string {
  const helped = LOCALES.filter((l) => STRINGS[l.id]?.need);
  const marked = helped.some((l) => l.id !== 'EN' && STRINGS[l.id].need.review !== 'REVIEWED');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>${LOOK_STATIC_CSS}</style></head><body><main>`
    + `<nav>${helped.map((l) => `<p><a class="go" href="/help" lang="${l.bcp47}">${esc(STRINGS[l.id].need.display)}</a></p>`).join('')}</nav>`
    + `<section><h1>${esc(title)}</h1>${lines.map((l) => `<p>${esc(l)}</p>`).join('')}<p><a class="go" href="${esc(next.href)}">${esc(next.text)}</a></p></section>`
    + `<p class="note">${esc(words.EN.missing)} ${esc(LOCALES.filter((l) => l.id !== 'EN').map((l) => l.id).join(', '))}</p>`
    + (marked ? `<p class="note">${esc(UNREVIEWED_FOOTNOTE)}</p>` : '') + '</main></body></html>';
}

/**
 * The record (operator, 26 Nov "Yes, audit event"; 30 Nov "Cap per account", "Add a per-IP bound", "Count them together").
 * Signed-in people only: who, which page, reading or sending. Never the address typed or anything sent. After the answer
 * is decided, never waited for, one at a time, so it cannot crowd out the crisis path's own entries.
 *   · an account's first 30 in an hour are written one by one. The 31st writes "more are being counted" at once, so a
 *     crash can lose the number but never the fact. The number is written when the hour ends;
 *   · past 300 an hour from one address, counted under each account. Off until ADDRESS_HEADER names the visitor's
 *     address: without it everyone behind the proxy is one address;
 *   · past 3000 an hour in all, counted together under SHARED. A moderator, admin or verified expert skips both of these:
 *     accounts are free, so strangers could otherwise fill the hour and hide him;
 *   · when the store is down an entry becomes a count and waits here. It never goes to the crisis path's own waiting file.
 * Limits: a hard crash loses the counts not yet written; an entry the store took too long to answer can be counted twice;
 * each server counts for itself.
 */
const HOUR = 3600e3, WAITING_MAX = 200;
const SHARED = 'system:staff-refusals';
type Write = (actor: string, type: string, meta: Record<string, unknown>) => Promise<unknown>;
type Caps = { capPerAccountPerHour: number; capPerAddressPerHour: number; capOverallPerHour: number; maxHeldPerHour: number };

export function refusalRecorder(write: Write, c: Caps) {
  const key = randomBytes(32); // an address is held only as a keyed hash, for its hour, in memory
  let hour = -1, written = 0, saidShared = false, waiting = 0;
  const tries = new Map<string, number>(), addresses = new Map<string, number>();
  const owed = new Map<string, { actor: string; hour: number; count: number }>();
  let line: Promise<unknown> = Promise.resolve(), flushing: Promise<void> = Promise.resolve();
  const span = (h: number) => ({ from: new Date(h * HOUR).toISOString(), to: new Date((h + 1) * HOUR).toISOString() });

  function owe(actor: string, h: number, count: number): void {
    if (!count) return;
    const who = owed.has(`${h}|${actor}`) || owed.size < c.maxHeldPerHour ? actor : SHARED;
    const o = owed.get(`${h}|${who}`);
    if (o) o.count += count; else owed.set(`${h}|${who}`, { actor: who, hour: h, count });
  }
  /** One write at a time. False when it did not happen; then it is owed as `count` instead. */
  function put(actor: string, type: string, meta: Record<string, unknown>, h: number, count: number): Promise<boolean> {
    if (waiting >= WAITING_MAX) { owe(actor, h, count); return Promise.resolve(false); }
    waiting++;
    const done = line.then(() => write(actor, type, meta)).then(() => true, () => { log.error('refusal_write_failed', { eventType: type }); owe(actor, h, count); return false; }).finally(() => { waiting--; });
    line = done;
    return done;
  }
  const counting = (actor: string, h: number, limit: number) => { written++; void put(actor, 'staff.refusals_counting', { limit, ...span(h) }, h, 0); };
  /** Is this address past its share? Counts it if not. */
  function addressFull(address: string): boolean {
    const block = address.includes(':') && !address.includes('.') ? address.split('::')[0].split(':').slice(0, 4).join(':') : address; // one IPv6 network
    const k = createHmac('sha256', key).update(block).digest('base64'), n = addresses.get(k) ?? 0;
    if (n >= c.capPerAddressPerHour || (!n && addresses.size >= c.maxHeldPerHour)) return true;
    addresses.set(k, n + 1);
    return false;
  }

  return {
    note(actor: string, trusted: boolean, address: string | null, meta: Record<string, unknown>, now = Date.now()): void {
      const h = Math.floor(now / HOUR);
      if (h !== hour) { hour = h; written = 0; saidShared = false; tries.clear(); addresses.clear(); }
      const n = (tries.get(actor) ?? 0) + 1;
      if (n <= c.capPerAccountPerHour && !trusted && (written >= c.capOverallPerHour || (n === 1 && tries.size >= c.maxHeldPerHour))) {
        owe(SHARED, h, 1);
        if (!saidShared) { saidShared = true; counting(SHARED, h, c.capOverallPerHour); }
        return;
      }
      tries.set(actor, n);
      if (n > c.capPerAccountPerHour) {
        owe(actor, h, 1);
        if (n === c.capPerAccountPerHour + 1) counting(actor, h, c.capPerAccountPerHour);
      } else if (!trusted && address && addressFull(address)) owe(actor, h, 1);
      else { written++; void put(actor, 'staff.area_refused', meta, h, 1); }
    },
    /** Write the counts of the hours that have ended (all of them on a clean stop). Stops at the first that fails. */
    flush(now = Date.now(), everything = false): Promise<void> {
      return flushing = flushing.then(async () => {
        await line;
        for (const [k, o] of [...owed]) {
          if (!everything && o.hour >= Math.floor(now / HOUR)) continue;
          owed.delete(k);
          if (!(await put(o.actor, 'staff.area_refused_more', { count: o.count, ...span(o.hour) }, o.hour, o.count))) return;
        }
      });
    },
    idle: (): Promise<unknown> => line,
    held: (): number => owed.size
  };
}

let recorder: ReturnType<typeof refusalRecorder> | null = null;
function record(event: RequestEvent, area: Area, who: Session): void {
  try {
    if (!recorder) {
      const r = recorder = refusalRecorder((actor, type, meta) => getPool('audit').query('INSERT INTO audit.log (actor, event_type, meta) VALUES ($1, $2, $3)', [actor, type, JSON.stringify(meta)]), caps);
      every(60_000, () => r.flush());
      whenStopping(() => { void finishing(r.flush(Date.now(), true)); });
    }
    let address: string | null = null;
    if (process.env.ADDRESS_HEADER) try { address = event.getClientAddress(); } catch { /* the header is missing: no bound for this one */ }
    recorder.note(who.accountId, isStaff(who, ['expert', 'moderator', 'admin']), address, { route: event.route.id ?? `/${area}/(no such page)`, method: event.request.method });
  } catch { log.error('refusal_record_failed', {}); } // never between a person and the answer
}
