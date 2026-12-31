import { randomInt } from 'node:crypto';
import type pg from 'pg';
import { getPool } from './db';
import { LIVE, listed } from './partners';
import { auditEvent } from './audit';
import { earn, type Earned } from './man-power';
import { lines, notify } from './notifications';

/** F173 (N12) — events staff post. OPERATIONAL store. Who is coming is his own business: he sees his own mark, staff see a count. */
export const EVENT_KINDS = { conference: 'Conference', talk: 'Talk', braai: 'Braai', watch: 'Watch together', play: 'Play together', walk: 'Walk' } as const;
export type EventKind = keyof typeof EVENT_KINDS;
export interface EventIn { kind: EventKind; title: string; about: string; host: string; province: string | null; place: string | null; partner?: string | null; tickets: string | null; from: Date; to: Date }
/** `partner`: a community partner runs it; `id` only while his listing is up */
export interface EventCard { id: string; kind: string; title: string; about: string; host: string; partner: { id: string | null } | null; province: string | null; place: string | null; tickets: string | null; from: string; to: string; off: string | null; coming: boolean; came: boolean; checkIn: 'soon' | 'open' | 'over'; talk: { recorded: boolean; questions: boolean; wordsPlan: string } | null }
type Row = { id: string; kind: EventKind; title: string; about: string; host: string; partner_id: string | null; partner_live: string | null; partner_name: string | null; province: string | null; place: string | null; tickets_url: string | null; starts_at: Date; ends_at: Date; off_reason: string | null; mine?: boolean; came?: boolean; recorded?: boolean | null; questions?: boolean; words_plan?: string };
const OF = (col: string) => `(SELECT p.${col} FROM operational.partners p WHERE p.id = e.partner_id AND ${LIVE})`;
const COLS = `e.id, e.kind, e.title, e.about, e.host, e.partner_id, ${OF('id')} AS partner_live, ${OF('name')} AS partner_name, e.province, e.place, e.tickets_url, e.starts_at, e.ends_at, e.off_reason`;
const card = (r: Row): EventCard => ({ id: r.id, kind: EVENT_KINDS[r.kind], title: r.title, about: r.about, host: r.partner_name ?? r.host, partner: r.partner_id ? { id: r.partner_live } : null, province: r.province, place: r.place, tickets: r.tickets_url, from: r.starts_at.toISOString(), to: r.ends_at.toISOString(), off: r.off_reason, coming: r.mine === true, came: r.came === true, talk: typeof r.recorded === 'boolean' ? { recorded: r.recorded, questions: r.questions === true, wordsPlan: r.words_plan ?? '' } : null,
  checkIn: r.off_reason || r.ends_at.getTime() < Date.now() ? 'over' : Date.now() < r.starts_at.getTime() + PRESENT_MIN * 60_000 ? 'soon' : 'open' });
/** showing up counts after 15 minutes there (operator, 25 Oct), so the host's code works only from then until the end */
export const PRESENT_MIN = 15;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0, 1, I or O
const newCode = () => Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
const MINE = 'EXISTS (SELECT 1 FROM operational.event_coming x WHERE x.event_id = e.id AND x.account_id = $1) AS mine, EXISTS (SELECT 1 FROM operational.event_coming x WHERE x.event_id = e.id AND x.account_id = $1 AND x.came_at IS NOT NULL) AS came';
const staff = (role: string) => { if (role !== 'admin') throw new Error('forbidden'); };

/** What is still to come, his province's and online first; conferences first on a day. An event that is off stays, so nobody travels for nothing. */
export const EVENTS_PAGE = 50;
export async function nextEvents(me: string | null, province: string | null, kind: EventKind | null, most = 100): Promise<EventCard[]> {
  return (await getPool('operational').query(
    `SELECT ${COLS}, ${MINE} FROM operational.events e WHERE e.ends_at > now() AND ($2::text IS NULL OR e.province = $2 OR e.province IS NULL) AND ($3::text IS NULL OR e.kind = $3)
      ORDER BY (e.starts_at AT TIME ZONE 'Africa/Johannesburg')::date, e.kind <> 'conference', e.starts_at, e.id LIMIT $4`, [me, province, kind, most])).rows.map(card);
}
/** what a listed partner still has to come, for his page (N122); one that is called off is left out */
export async function partnerEvents(partner: string): Promise<{ id: string; title: string; from: string; where: string | null }[]> {
  return (await getPool('operational').query('SELECT id, title, starts_at, province FROM operational.events WHERE partner_id = $1 AND off_at IS NULL AND ends_at > now() ORDER BY starts_at, id', [partner])).rows.map((r) => ({ id: r.id, title: r.title, from: r.starts_at.toISOString(), where: r.province }));
}
export async function anyEvents(): Promise<boolean> { return (await getPool('operational').query('SELECT 1 FROM operational.events WHERE ends_at > now() LIMIT 1')).rowCount === 1; }
export async function oneEvent(me: string | null, id: string): Promise<EventCard | null> {
  const r = (await getPool('operational').query(`SELECT ${COLS}, ${MINE}, t.may_record AS recorded, t.questions, t.words_plan FROM operational.events e LEFT JOIN operational.pro_talks t ON t.id = e.talk_id WHERE e.id = $2`, [me, id])).rows[0];
  return r ? card(r) : null;
}
export async function setComing(me: string, id: string, on: boolean): Promise<boolean> {
  const op = getPool('operational');
  if (!on) { await op.query('DELETE FROM operational.event_coming WHERE event_id = $1 AND account_id = $2', [id, me]); return true; }
  // the row is locked, so a man who says yes while staff call it off is either told or refused
  return (await op.query(
    `WITH e AS (SELECT id FROM operational.events WHERE id = $1 AND off_at IS NULL AND ends_at > now() FOR SHARE), i AS (INSERT INTO operational.event_coming (event_id, account_id) SELECT id, $2 FROM e ON CONFLICT DO NOTHING)
     SELECT 1 FROM e`, [id, me])).rowCount === 1;
}

/** BM-19: he types the code the host shows. Once per event; what he earns is his Man Power's own rule. */
/** F500, stand-in: a code typed with no signal still counts for this long after the end, when his phone gets it out. */
export const LATE_CODE_HOURS = 24;
export async function checkInAt(me: string, id: string, typed: string): Promise<{ ok: true; earned: Earned | null } | { ok: false; reason: 'wrong_code' | 'not_open' | 'already' }> {
  const op = getPool('operational'), code = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const e = (await op.query('SELECT code = $2 AS right_code, off_at IS NULL AND now() BETWEEN starts_at + make_interval(mins => $3) AND ends_at + make_interval(hours => $4) AS open FROM operational.events WHERE id = $1', [id, code, PRESENT_MIN, LATE_CODE_HOURS])).rows[0];
  if (!e?.open) return { ok: false, reason: 'not_open' };
  if (!e.right_code) return { ok: false, reason: 'wrong_code' };
  const first = await op.query(`INSERT INTO operational.event_coming AS c (event_id, account_id, came_at) VALUES ($1, $2, now()) ON CONFLICT (event_id, account_id) DO UPDATE SET came_at = now() WHERE c.came_at IS NULL`, [id, me]);
  return first.rowCount ? { ok: true, earned: await earn(me, 'showed_up') } : { ok: false, reason: 'already' };
}

/* ---- staff: an admin posts and calls off ---- */
/** `talk`: the professional's proposal it came from (F246) */
export const insertEvent = async (q: pg.Pool | pg.PoolClient, by: string, e: EventIn, talk: string | null = null): Promise<string> => (await q.query(
  `INSERT INTO operational.events (kind, title, about, host, province, place, tickets_url, starts_at, ends_at, posted_by, code, talk_id, partner_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING id`,
  [e.kind, e.title, e.about, e.host, e.province, e.place, e.tickets, e.from, e.to, by, newCode(), talk, e.partner ?? null])).rows[0].id;
/** Call off what `where` names (our own SQL, with values from $2), if it is still to come. The men who said they were coming, or sent a question ahead (F474), are told. */
export async function callOff(reason: string, where: string, values: unknown[]): Promise<string[]> {
  const op = getPool('operational'), off = (await op.query(`UPDATE operational.events e SET off_at = now(), off_reason = $1 WHERE ${where} AND e.off_at IS NULL AND e.ends_at > now() RETURNING e.id, e.title`, [reason, ...values])).rows;
  for (const e of off) for (const m of (await op.query('SELECT account_id FROM operational.event_coming WHERE event_id = $1 UNION SELECT account_id FROM operational.talk_questions WHERE event_id = $1', [e.id])).rows) void notify(m.account_id, 'System', lines.eventOff(e.title), e.id, 'eventOff').catch(() => {});
  return off.map((e) => e.id);
}
const BY_PARTNER = 'A community partner';
/** F483: an event `e` a partner was to run, and he is not on the list now: taken off, banned, or gone with his account */
const ALONE = `(e.host = '${BY_PARTNER}' AND NOT EXISTS (SELECT 1 FROM operational.partners p WHERE p.id = e.partner_id AND ${LIVE}))`;
export const eventsAlone = async (): Promise<number> => (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.events e WHERE e.off_at IS NULL AND e.ends_at > now() AND ${ALONE}`)).rows[0].n;
export async function postEvent(admin: { accountId: string; role: string }, e: EventIn): Promise<string> {
  staff(admin.role);
  if (e.partner && !(await listed(e.partner)).length) throw new Error('partner_gone');
  const id = await insertEvent(getPool('operational'), admin.accountId, e.partner ? { ...e, host: BY_PARTNER } : e); // his name is never copied here
  await auditEvent(admin.accountId, 'event.posted', { eventId: id });
  return id;
}
export async function callOffEvent(admin: { accountId: string; role: string }, id: string, reason: string): Promise<boolean> {
  staff(admin.role);
  if (!(await callOff(reason, 'e.id = $2', [id])).length) return false;
  await auditEvent(admin.accountId, 'event.called_off', { eventId: id }); // never the reason
  return true;
}
export async function staffEvents(role: string, most = 200): Promise<(EventCard & { count: number; here: number; code: string | null; alone: boolean })[]> {
  staff(role);
  return (await getPool('operational').query(
    `SELECT ${COLS}, e.code, ${ALONE} AS alone, (SELECT count(x.came_at)::int FROM operational.event_coming x WHERE x.event_id = e.id) AS here, (SELECT count(*)::int FROM operational.event_coming x WHERE x.event_id = e.id) AS n FROM operational.events e WHERE e.ends_at > now() - interval '7 days' ORDER BY e.starts_at, e.id LIMIT $1`, [most])).rows.map((r) => ({ ...card(r), count: r.n, here: r.here, code: r.code, alone: r.alone }));
}
/** Who came to what is not kept: a week after an event ends, the names go. */
export async function forgetWhoCame(): Promise<number> {
  return (await getPool('operational').query(`DELETE FROM operational.event_coming x USING operational.events e WHERE e.id = x.event_id AND e.ends_at < now() - interval '7 days'`)).rowCount ?? 0;
}
/** s23 */
export async function eventsExport(me: string): Promise<{ event: string; on: string; saidOn: string; wasThere: boolean }[]> {
  return (await getPool('operational').query('SELECT e.title, e.starts_at, x.captured_at, x.came_at FROM operational.event_coming x JOIN operational.events e ON e.id = x.event_id WHERE x.account_id = $1 ORDER BY e.starts_at', [me]))
    .rows.map((r) => ({ event: r.title, on: r.starts_at.toISOString(), saidOn: r.captured_at.toISOString(), wasThere: r.came_at !== null }));
}
/** The event as a calendar file (RFC 5545). No account, no link back to him. */
export function calendarFile(e: EventCard): string {
  const at = (iso: string) => iso.replace(/[-:]|\.\d{3}/g, ''), text = (s: string) => s.replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');
  /** lines are at most 75 bytes; a longer one carries on after a space */
  const fold = (l: string) => { let out = '', n = 0; for (const ch of l) { const b = Buffer.byteLength(ch); if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MCSA//Events//EN', 'BEGIN:VEVENT', `UID:${e.id}`, `DTSTAMP:${at(new Date().toISOString())}`, `DTSTART:${at(e.from)}`, `DTEND:${at(e.to)}`, `SUMMARY:${text(e.title)}`,
    ...(e.place ? [`LOCATION:${text(`${e.place}, ${e.province}`)}`] : []), ...(e.off ? ['STATUS:CANCELLED'] : []), 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
