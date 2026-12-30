import cfg from '../../../config/crews-community.v0.json';
import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { earn, type Earned } from './man-power';
import { notBlocked } from './post-access';
import { STANDS } from './crew-standing';
import { APART, CARD, FITS, addMan, card, isCrewId, isIn, removeMan, type CrewCard, type CrewMessage, chatRows } from './crews';

/**
 * F8 — the crew's weekly huddle (N90), monthly awards (MJ-34, MJ-35) and the merge offer (MJ-20). OPERATIONAL store.
 *  - who opens is known in advance: the men take turns; one who can't says so, and the crew's grootman backup opens (F201), or the
 *    next man when there is no backup or he can't either (Δ086);
 *  - what he says is a crew message, so every rule of the chat holds; who was there is shown to nobody;
 *  - awards: opt-in, private suggestions, everyone who opted in gets exactly one, no counts, and only names a person approved;
 *  - merging: nobody is moved without his own yes, and two small crews never swap men past each other.
 */
const c = cfg.crews, H = c.huddle;
const HOUR = 3_600_000, DAY = 24 * HOUR, SA = 2 * HOUR; // South Africa is UTC+2 all year
export type Slot = { weekday: number; minute: number };

/** This week's huddle: the one on now or done today, else the next one. */
export function huddleAt(s: Slot, now: Date): { day: string; start: Date; end: Date } {
  const local = new Date(now.getTime() + SA);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const ahead = (s.weekday - local.getUTCDay() + 7) % 7;
  const day = new Date(midnight + ahead * DAY), start = new Date(day.getTime() + s.minute * 60_000 - SA);
  return { day: day.toISOString().slice(0, 10), start, end: new Date(start.getTime() + H.minutes * 60_000) };
}

export interface Huddle {
  crew: { id: string; name: string }; state: 'upcoming' | 'live' | 'ended'; day: string; startsAt: string; endsAt: string;
  opener: { handle: string | null; me: boolean } | null;
  /** F201: the grootman who opens when he can't */ backup: { handle: string | null; me: boolean } | null; mayClose: boolean; messages: CrewMessage[];
  /** F389 (GM-16): few men came. For the man who opens only; never how many, and never who */ quiet: boolean;
}
async function theHuddle(accountId: string, id: string, now: Date) {
  if (!isCrewId(id) || !(await isIn(accountId, id))) return null;
  const op = getPool('operational');
  const w = (await op.query(`SELECT name, huddle_weekday, huddle_minute FROM operational.crews WHERE id = $1`, [id])).rows[0];
  const at = huddleAt({ weekday: w.huddle_weekday, minute: w.huddle_minute }, now);
  const saved = (await op.query(`SELECT opener_id, closed_at FROM operational.crew_huddles WHERE crew_id = $1 AND day = $2`, [id, at.day])).rows[0];
  const end: Date = saved?.closed_at ?? at.end;
  const state: Huddle['state'] = now < at.start ? 'upcoming' : now < end ? 'live' : 'ended';
  // his turn comes round by when he joined. A man who hid his row, or a block between two men, reads the same: a turn with no name
  const men = (await op.query(
    `SELECT m.account_id AS id, a.handle, EXISTS (SELECT 1 FROM operational.crew_huddle_passes p WHERE p.crew_id = m.crew_id AND p.day = $3 AND p.account_id = m.account_id) AS out,
            (NOT m.hide_row AND ${notBlocked('$1', 'm.account_id')}) AS seen, (m.backup_since IS NOT NULL AND ${STANDS('m.account_id')}) AS backup
       FROM operational.crew_members m JOIN operational.accounts a ON a.id = m.account_id AND a.deletion_requested_at IS NULL
      WHERE m.crew_id = $2 ORDER BY m.agreed_at, m.account_id`, [accountId, id, at.day])).rows as { id: string; handle: string; out: boolean; seen: boolean; backup: boolean }[];
  const backup = men.find((m) => m.backup) ?? null, rota = men.filter((m) => !m.backup); // he stands by, he takes no turn
  const turn = rota.length ? Math.floor(Date.parse(at.day) / (7 * DAY)) % rota.length : 0;
  let opener = men.find((m) => m.id === saved?.opener_id && !m.out) ?? null;
  if (!opener && state !== 'ended') {
    const line = [...rota.slice(turn), ...rota.slice(0, turn)];
    const next = [...line.slice(0, 1), ...(backup ? [backup] : []), ...line.slice(1)].find((m) => !m.out);
    if (next) { // kept; when two men look at once, the first choice stands for both
      await op.query(`INSERT INTO operational.crew_huddles (crew_id, day, opener_id) VALUES ($1, $2, $3)
         ON CONFLICT (crew_id, day) DO UPDATE SET opener_id = EXCLUDED.opener_id WHERE crew_huddles.opener_id IS NOT DISTINCT FROM $4`, [id, at.day, next.id, saved?.opener_id ?? null]);
      const kept = (await op.query(`SELECT opener_id FROM operational.crew_huddles WHERE crew_id = $1 AND day = $2`, [id, at.day])).rows[0];
      opener = men.find((m) => m.id === kept?.opener_id) ?? next;
    }
  }
  return { name: w.name as string, ...at, end, state, opener, backup, men: men.length };
}
/** F389: how long after the start, how small a crew may be before the line could point at one man, and how few others are few. Stand-ins. */
const QUIET_AFTER = 10, QUIET_CREW = 4, QUIET_OTHERS = 1;
async function isQuiet(me: string, id: string, h: { day: string; start: Date; men: number }, now: Date): Promise<boolean> {
  if (h.men < QUIET_CREW || now.getTime() - h.start.getTime() < QUIET_AFTER * 60_000) return false;
  return (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.crew_huddle_presence WHERE crew_id = $1 AND day = $2 AND account_id <> $3', [id, h.day, me])).rows[0].n <= QUIET_OTHERS;
}
export async function huddle(accountId: string, id: string, now = new Date()): Promise<Huddle | null> {
  const h = await theHuddle(accountId, id, now);
  if (!h) return null;
  const messages = h.state === 'upcoming' ? [] : await chatRows(accountId, id, { from: h.start, to: h.state === 'live' ? null : h.end });
  const me = h.opener?.id === accountId;
  return {
    crew: { id, name: h.name }, state: h.state, day: h.day, startsAt: h.start.toISOString(), endsAt: h.end.toISOString(),
    opener: h.opener && { handle: h.opener.seen ? h.opener.handle : null, me }, backup: h.backup && { handle: h.backup.seen ? h.backup.handle : null, me: h.backup.id === accountId }, mayClose: h.state === 'live' && (me || !h.opener), messages, quiet: h.state === 'live' && me && (await isQuiet(accountId, id, h, now))
  };
}
/** Δ086: he can't open this one; the next man does. Only the man whose turn it is, and only before it ends. */
export async function cantOpen(accountId: string, id: string, now = new Date()): Promise<boolean> {
  const h = await theHuddle(accountId, id, now);
  if (!h || h.state === 'ended' || h.opener?.id !== accountId) return false;
  await getPool('operational').query(`INSERT INTO operational.crew_huddle_passes (crew_id, day, account_id) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING`, [id, h.day, accountId]);
  return true;
}
export async function closeHuddle(accountId: string, id: string, now = new Date()): Promise<boolean> {
  const h = await theHuddle(accountId, id, now);
  if (h?.state !== 'live' || (h.opener && h.opener.id !== accountId)) return false;
  await getPool('operational').query(`INSERT INTO operational.crew_huddles (crew_id, day, closed_at, closed_by) VALUES ($1, $2, $3, $4)
    ON CONFLICT (crew_id, day) DO UPDATE SET closed_at = COALESCE(crew_huddles.closed_at, EXCLUDED.closed_at), closed_by = COALESCE(crew_huddles.closed_by, EXCLUDED.closed_by)`, [id, h.day, now, accountId]);
  return true;
}
/** Δ145: 15 minutes there counts as showing up that day. The phone says "here" on arrival and once more after that time. */
export async function here(accountId: string, id: string, now = new Date()): Promise<{ counted: boolean; manPower: Earned | null } | null> {
  const h = await theHuddle(accountId, id, now);
  if (h?.state !== 'live') return null;
  const op = getPool('operational');
  const r = (await op.query(
    `INSERT INTO operational.crew_huddle_presence (crew_id, day, account_id, first_at, last_at) VALUES ($1, $2, $3, $4, $4)
     ON CONFLICT (crew_id, day, account_id) DO UPDATE SET last_at = GREATEST(crew_huddle_presence.last_at, EXCLUDED.last_at)
     RETURNING last_at - first_at >= make_interval(mins => $5) AS counted`, [id, h.day, accountId, now, H.presentMinutes])).rows[0];
  if (r.counted) await op.query(`INSERT INTO operational.show_up_days (account_id, day, derived_from) VALUES ($1, $2, 'presence') ON CONFLICT DO NOTHING`, [accountId, h.day]);
  return { counted: r.counted, manPower: r.counted ? await earn(accountId, 'showed_up', now) : null };
}

/* ---- monthly awards ---- */
export const monthOf = (now: Date, add = 0) => { const l = new Date(now.getTime() + SA); return new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth() + add, 1)).toISOString().slice(0, 10); };
export async function approvedNames(): Promise<string[]> {
  const { rows } = await getPool('operational').query(`SELECT name FROM operational.crew_award_names WHERE ok`);
  const ok = new Set(rows.map((r) => r.name));
  return c.awardNames.filter((n) => ok.has(n));
}
export type AwardsState = 'no_names' | 'off' | 'few_men' | 'group_off' | 'on';
export interface Awards {
  state: AwardsState; on: boolean; given: { handle: string; me: boolean; name: string }[]; next: string;
  suggest: { names: string[]; men: { handle: string; pick: string | null }[] };
}
/** Everyone who opted in gets exactly one: the name most men suggested, else the name the crew has used least. */
export function giveAwards(men: string[], picks: { to: string; name: string }[], names: string[]): Map<string, string> {
  const given = new Map<string, string>(), used = new Map(names.map((n) => [n, 0]));
  const give = (m: string, n: string) => { given.set(m, n); used.set(n, (used.get(n) ?? 0) + 1); };
  for (const m of men) {
    const votes = new Map<string, number>();
    for (const p of picks) if (p.to === m && used.has(p.name)) votes.set(p.name, (votes.get(p.name) ?? 0) + 1);
    const best = [...votes].sort((a, b) => b[1] - a[1] || names.indexOf(a[0]) - names.indexOf(b[0]))[0];
    if (best) give(m, best[0]);
  }
  for (const m of men) if (!given.has(m)) give(m, [...used].sort((a, b) => a[1] - b[1] || names.indexOf(a[0]) - names.indexOf(b[0]))[0][0]);
  return given;
}
async function awardsState(accountId: string, id: string): Promise<{ state: AwardsState; on: boolean; names: string[] } | null> {
  if (!isCrewId(id) || !(await isIn(accountId, id))) return null;
  const names = await approvedNames();
  const r = (await getPool('operational').query(
    `SELECT w.theme, (SELECT awards_since IS NOT NULL FROM operational.crew_members WHERE crew_id = w.id AND account_id = $2) AS mine,
            (SELECT count(awards_since) * 2 > count(*) FROM operational.crew_members WHERE crew_id = w.id) AS most,
            (SELECT count(awards_since)::int FROM operational.crew_members WHERE crew_id = w.id) AS n
       FROM operational.crews w WHERE w.id = $1`, [id, accountId])).rows[0];
  const sensitive = c.themes.find((t) => t.id === r.theme)?.sensitive === true;
  return { on: r.mine, names, state: names.length < c.awardNamesNeeded ? 'no_names' : !r.mine ? 'off' : sensitive && !r.most ? 'group_off' : r.n < c.awardsMinMen ? 'few_men' : 'on' };
}
/** Every change to a crew's awards holds the crew's row, so leaving, switching off, suggesting and giving never cross. */
async function withCrew<T>(id: string, work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT 1 FROM operational.crews WHERE id = $1 FOR UPDATE`, [id]);
    const out = await work(client);
    await client.query('COMMIT');
    return out;
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
/** Given once a month, the first time one of them looks, to every man who was taking part before the month began. A name a
 *  person has taken back since is replaced. Fewer than four men and one could work out who suggested what: none are given. */
const giveThisMonth = (id: string, now: Date, names: string[]): Promise<void> => withCrew(id, async (client) => {
  const month = monthOf(now);
  const had = (await client.query(`SELECT account_id AS id, name FROM operational.crew_awards WHERE crew_id = $1 AND month = $2`, [id, month])).rows as { id: string; name: string }[];
  if (had.length) {
    const kept = had.filter((h) => names.includes(h.name));
    for (const h of had) if (!names.includes(h.name)) {
      const used = (n: string) => kept.filter((k) => k.name === n).length;
      h.name = [...names].sort((a, b) => used(a) - used(b))[0]; kept.push(h);
      await client.query(`UPDATE operational.crew_awards SET name = $4 WHERE crew_id = $1 AND month = $2 AND account_id = $3`, [id, month, h.id, h.name]);
    }
    return;
  }
  const men = (await client.query(`SELECT account_id FROM operational.crew_members WHERE crew_id = $1 AND awards_since < ($2::date::timestamp AT TIME ZONE 'Africa/Johannesburg') ORDER BY agreed_at, account_id`, [id, month])).rows.map((r) => r.account_id as string);
  if (men.length < c.awardsMinMen) return;
  const picks = (await client.query(`SELECT to_id AS "to", name FROM operational.crew_award_picks WHERE crew_id = $1 AND month = $2`, [id, monthOf(now, -1)])).rows;
  for (const [m, name] of giveAwards(men, picks, names)) await client.query(`INSERT INTO operational.crew_awards (crew_id, month, account_id, name) VALUES ($1, $2, $3, $4)`, [id, month, m, name]);
});
export async function awards(accountId: string, id: string, now = new Date()): Promise<Awards | null> {
  const s = await awardsState(accountId, id);
  if (!s) return null;
  const out: Awards = { state: s.state, on: s.on, given: [], next: monthOf(now, 1), suggest: { names: s.names, men: [] } };
  if (s.state !== 'on') return out;
  await giveThisMonth(id, now, s.names);
  const op = getPool('operational');
  const SHOWN = `JOIN operational.crew_members m ON m.crew_id = $2 AND m.account_id = a.id AND m.awards_since IS NOT NULL AND (NOT m.hide_row OR a.id = $1)`;
  const [given, men] = await Promise.all([
    op.query(`SELECT a.handle, (a.id = $1) AS me, x.name FROM operational.crew_awards x JOIN operational.accounts a ON a.id = x.account_id AND a.deletion_requested_at IS NULL ${SHOWN}
               WHERE x.crew_id = $2 AND x.month = $3 AND ${notBlocked('$1', 'a.id')} ORDER BY (a.id = $1) DESC, lower(a.handle)`, [accountId, id, monthOf(now)]),
    op.query(`SELECT a.handle, k.name AS pick FROM operational.accounts a ${SHOWN} LEFT JOIN operational.crew_award_picks k ON k.crew_id = $2 AND k.month = $3 AND k.from_id = $1 AND k.to_id = a.id
               WHERE a.id <> $1 AND a.deletion_requested_at IS NULL AND ${notBlocked('$1', 'a.id')} ORDER BY lower(a.handle)`, [accountId, id, monthOf(now)])
  ]);
  return { ...out, given: given.rows, suggest: { names: s.names, men: men.rows } };
}
/** F47 (BM-26): every award his crews gave him, the newest month first, for him alone. A name a person has taken back since is not shown. */
export interface MyAward { crewId: string; crew: string; month: string; name: string }
export async function myAwards(accountId: string, now = new Date()): Promise<{ awards: MyAward[]; inCrew: boolean }> {
  const op = getPool('operational');
  const crews = (await op.query(`SELECT crew_id FROM operational.crew_members WHERE account_id = $1`, [accountId])).rows.map((r) => r.crew_id as string);
  for (const id of crews) await awards(accountId, id, now); // this month's are given the first time one of them looks: here too
  const { rows } = await op.query(
    `SELECT x.crew_id AS "crewId", w.name AS crew, x.month::text, x.name FROM operational.crew_awards x JOIN operational.crews w ON w.id = x.crew_id
      WHERE x.account_id = $1 AND x.name = ANY($2) ORDER BY x.month DESC, lower(w.name)`, [accountId, await approvedNames()]);
  return { awards: rows, inCrew: crews.length > 0 };
}
export const awardsSwitch = (accountId: string, id: string, on: boolean, now = new Date()): Promise<boolean> => withCrew(id, async (client) => {
  const r = await client.query(`UPDATE operational.crew_members SET awards_since = CASE WHEN $3 THEN COALESCE(awards_since, $4) END WHERE crew_id = $1 AND account_id = $2`, [id, accountId, on, now]);
  if (!r.rowCount) return false;
  if (!on) { // off means off: what he suggested and what was suggested for him go too
    await client.query(`DELETE FROM operational.crew_award_picks WHERE crew_id = $1 AND $2 IN (from_id, to_id)`, [id, accountId]);
    await client.query(`DELETE FROM operational.crew_awards WHERE crew_id = $1 AND account_id = $2`, [id, accountId]);
  }
  return true;
});
/** MJ-35: his suggestions for next month, all at once; what he sends replaces what he sent before. A man or a name that has left
 *  the awards since he opened the page is skipped, and he is told. */
export async function suggestAwards(accountId: string, id: string, picks: { handle: string; name: string }[], now = new Date()): Promise<{ ok: true; skipped: number } | { ok: false; reason: 'not_found' | 'awards_off' | 'bad_request' }> {
  const a = await awards(accountId, id, now);
  if (!a) return { ok: false, reason: 'not_found' };
  if (a.state !== 'on') return { ok: false, reason: 'awards_off' };
  if (new Set(picks.map((p) => p.handle)).size !== picks.length) return { ok: false, reason: 'bad_request' };
  const men = new Set(a.suggest.men.map((m) => m.handle));
  return withCrew(id, async (client) => {
    if (!(await client.query(`SELECT 1 FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2 AND awards_since IS NOT NULL`, [id, accountId])).rowCount) return { ok: false, reason: 'awards_off' };
    await client.query(`DELETE FROM operational.crew_award_picks WHERE crew_id = $1 AND month = $2 AND from_id = $3`, [id, monthOf(now), accountId]);
    let saved = 0;
    for (const p of picks) if (men.has(p.handle) && a.suggest.names.includes(p.name)) saved += (await client.query(
      `INSERT INTO operational.crew_award_picks (crew_id, month, from_id, to_id, name)
       SELECT $1, $2, $3, a.id, $5 FROM operational.accounts a JOIN operational.crew_members m ON m.account_id = a.id AND m.crew_id = $1 AND m.awards_since IS NOT NULL WHERE a.handle = $4`,
      [id, monthOf(now), accountId, p.handle, p.name])).rowCount ?? 0;
    return { ok: true, skipped: picks.length - saved };
  });
}

/* ---- the award names: a person reads every one before it is used (operator, 29 Oct) ---- */
const DECIDERS = new Set(['moderator', 'admin']);
/** F405 (AD-10): an admin also reads who said it and when. `by` is null when that person has no account any more. */
export async function awardNames(staff: { role: string }): Promise<{ name: string; ok: boolean | null; by?: string | null; at?: string }[]> {
  if (!DECIDERS.has(staff.role)) return [];
  const { rows } = await getPool('operational').query(`SELECT n.name, n.ok, n.captured_at, a.handle FROM operational.crew_award_names n LEFT JOIN operational.accounts a ON a.id = n.decided_by`);
  return c.awardNames.map((name) => { const r = rows.find((x) => x.name === name); return { name, ok: r?.ok ?? null, ...(r && staff.role === 'admin' ? { by: r.handle, at: r.captured_at.toISOString() } : {}) }; });
}
export async function decideAwardName(staff: { accountId: string; role: string }, name: string, ok: boolean): Promise<boolean> {
  if (!DECIDERS.has(staff.role) || !c.awardNames.includes(name)) return false;
  await getPool('operational').query(
    `INSERT INTO operational.crew_award_names (name, ok, decided_by) VALUES ($1, $2, $3) ON CONFLICT (name) DO UPDATE SET ok = EXCLUDED.ok, decided_by = EXCLUDED.decided_by, captured_at = now()`, [name, ok, staff.accountId]);
  await auditEvent(staff.accountId, 'crew.award_name_decided', { ok });
  return true;
}

/* ---- MJ-20: the merge offer ---- */
const menIn = (col: string) => `(SELECT count(*) FROM operational.crew_members z WHERE z.crew_id = ${col})`;
/** A crew under `mergeBelow` men: one like it (theme, language), that is bigger, or as big and older, so men only move one way. */
const LIKE = `${FITS} AND w.id <> $2 AND ${menIn('$2')} < ${Number(c.mergeBelow)}
  AND EXISTS (SELECT 1 FROM operational.crews o WHERE o.id = $2 AND o.theme = w.theme AND o.language = w.language AND (${menIn('w.id')}, o.captured_at, o.id) > (${menIn('o.id')}, w.captured_at, w.id))`;
export async function mergeOffer(accountId: string, id: string, not: string[] = []): Promise<CrewCard | null> {
  if (!isCrewId(id) || !(await isIn(accountId, id))) return null;
  const { rows } = await getPool('operational').query(
    `SELECT ${CARD} FROM operational.crews w WHERE ${LIKE} AND NOT (w.id = ANY($3::text[]))
        AND EXISTS (SELECT 1 FROM operational.crew_members m WHERE m.crew_id = $2 AND m.account_id = $1 AND (m.stay_until IS NULL OR m.stay_until <= current_date))
      ORDER BY (w.huddle_time = (SELECT huddle_time FROM operational.crews WHERE id = $2)) DESC, w.captured_at, w.id LIMIT 1`, [accountId, id, not]);
  return rows[0] ? card(rows[0]) : null;
}
export async function stayAsWeAre(accountId: string, id: string): Promise<boolean> {
  const r = await getPool('operational').query(`UPDATE operational.crew_members SET stay_until = current_date + ${Number(c.mergeAskAgainDays)} WHERE crew_id = $1 AND account_id = $2`, [id, accountId]);
  return (r.rowCount ?? 0) > 0;
}
/** His yes moves him alone, in one step: never out of one crew without being in the other. */
export async function joinThem(accountId: string, from: string, to: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'not_open' }> {
  if (!isCrewId(from) || !isCrewId(to)) return { ok: false, reason: 'not_found' };
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('crew-man:' || $1::text))`, [accountId]);
    await client.query(`SELECT 1 FROM operational.crews WHERE id IN ($1, $2) ORDER BY id FOR UPDATE`, [from, to]);
    const inNow = (await client.query(`SELECT crew_id FROM operational.crew_members WHERE account_id = $1 AND crew_id IN ($2, $3)`, [accountId, from, to])).rows.map((r) => r.crew_id);
    if (inNow.length === 1 && inNow[0] === to) { await client.query('COMMIT'); return { ok: true }; } // he already moved; the answer was lost
    if (!(await client.query(`SELECT 1 FROM operational.crews w WHERE ${LIKE} AND ${APART} AND w.id = $3`, [accountId, from, to])).rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_open' }; }
    if (!(await removeMan(client, from, accountId))) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    await addMan(client, to, accountId);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(accountId, 'room.left', {});
  await auditEvent(accountId, 'room.joined', {});
  return { ok: true };
}
