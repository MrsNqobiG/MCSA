import { randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import cfg from '../../../config/man-power.v0.json';
import notifCfg from '../../../config/notifications.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify, notifyRoom } from './notifications';
import { notBlocked } from './post-access';

/**
 * F9 — Fireside challenges (MJ-25 to MJ-32). OPERATIONAL store.
 *  - open Firesides only: never a sensitive, private or crew room, a wall, or one whose name says something private about a man;
 *  - one challenge at a time for each Fireside, 7 days; an invite nobody accepts simply ends, and is never on the board;
 *  - score = players' Man Power + half the cheerers' (operator, 25 and 29 Oct). It is worked out once, when the time is up. No number
 *    is stored, returned or logged: only who won, or a draw;
 *  - men are never ranked. A man who hides a Fireside on his profile is not named as playing for it.
 */
const C = cfg.challenge, DAY = 86_400_000;
const NEVER = [...notifCfg.roomsNeverNamed, ...C.neverCompete];
/** NEVER is config, not input: ids of a fixed shape, checked here, so they can stand in the statement */
if (!NEVER.every((x) => /^[a-z0-9-]+$/.test(x))) throw new Error('man-power config: bad room id');
const QUALIFIES = `(r.tier = 'open' AND NOT r.sensitive AND NOT r.wall AND r.id NOT IN (${NEVER.map((x) => `'${x}'`).join(', ')}))`;
const BOTH_QUALIFY = `NOT EXISTS (SELECT 1 FROM operational.rooms r WHERE r.id IN (c.from_room, c.to_room) AND NOT ${QUALIFIES})`;
/** running, or waiting for an answer. Only a running one holds the Fireside that was asked: an invite nobody wants costs it nothing. */
const RUNNING = (now: string) => `(c.outcome IS NULL AND c.ends_at > ${now})`;
const WAITING = (now: string) => `(c.starts_at IS NULL AND c.answer_by > ${now})`;
const isId = (x: string) => /^ch-[0-9a-f]{10}$/.test(x);

export type Side = 'from' | 'to';
export type Phase = 'invited' | 'running' | 'done' | 'lapsed';
export type Reason = 'not_found' | 'bad_request' | 'not_allowed' | 'busy' | 'asked_lately' | 'too_late' | 'one_cheer' | 'sent_enough';
type Result<T = object> = ({ ok: true } & T) | { ok: false; reason: Reason };
class No extends Error { constructor(readonly why: Reason) { super(why); } }
async function tx<T>(work: (q: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool('operational').connect();
  try { await client.query('BEGIN'); const out = await work(client); await client.query('COMMIT'); return out; }
  catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
const answer = async <T extends object>(work: () => Promise<T>): Promise<Result<T>> => {
  try { return { ok: true, ...(await work()) }; } catch (e) { if (e instanceof No) return { ok: false, reason: e.why }; throw e; }
};

/** Every challenge whose 7 days are up gets its result, once. Called by a job, and before anything here is read. */
export async function settle(now = new Date()): Promise<number> {
  const due = (await getPool('operational').query(`SELECT id FROM operational.fireside_challenges WHERE outcome IS NULL AND ends_at <= $1 ORDER BY ends_at LIMIT 50`, [now])).rows;
  let n = 0;
  for (const { id } of due) {
    const told = await tx(async (q) => {
      const c = (await q.query(`SELECT from_room, to_room, ends_at FROM operational.fireside_challenges WHERE id = $1 AND outcome IS NULL FOR UPDATE SKIP LOCKED`, [id])).rows[0];
      if (!c) return null;
      // a player must still be in the Fireside he plays for; a man with Man Power off adds nothing; what came after the end is not counted
      const s = (await q.query(
        `SELECT LEAST(count(DISTINCT m.account_id) FILTER (WHERE p.side = 'from'), count(DISTINCT m.account_id) FILTER (WHERE p.side = 'to'))::int AS men,
                COALESCE(sum(e.points * CASE p.part WHEN 'play' THEN 2 ELSE 1 END) FILTER (WHERE p.side = 'from'), 0)::bigint AS a,
                COALESCE(sum(e.points * CASE p.part WHEN 'play' THEN 2 ELSE 1 END) FILTER (WHERE p.side = 'to'), 0)::bigint AS b
           FROM operational.challenge_parts p JOIN operational.accounts x ON x.id = p.account_id AND x.deletion_requested_at IS NULL
           LEFT JOIN operational.man_power m ON m.account_id = p.account_id AND m.is_on
           LEFT JOIN operational.man_power_earned e ON e.account_id = m.account_id AND e.earned_at <= $2
          WHERE p.challenge_id = $1 AND (p.part = 'cheer' OR EXISTS (SELECT 1 FROM operational.room_members z WHERE z.account_id = p.account_id AND z.room_id = CASE p.side WHEN 'from' THEN $3 ELSE $4 END))`,
        [id, c.ends_at, c.from_room, c.to_room])).rows[0];
      const a = BigInt(s.a), b = BigInt(s.b);
      await q.query(`UPDATE operational.fireside_challenges SET outcome = $2 WHERE id = $1`, [id, s.men < C.menPerSide ? 'nobody' : a > b ? 'from' : b > a ? 'to' : 'draw']);
      // not a man who switched off "Notify me" for either Fireside
      return (await q.query(`SELECT DISTINCT p.account_id FROM operational.challenge_parts p WHERE p.challenge_id = $1 AND NOT EXISTS (SELECT 1 FROM operational.room_prefs s WHERE s.account_id = p.account_id AND s.room_id IN ($2, $3) AND NOT s.notify)`, [id, c.from_room, c.to_room])).rows.map((r) => r.account_id as string);
    });
    if (!told) continue;
    n++;
    for (const man of told) await notify(man, 'Rooms', lines.challengeDone(), id, 'challenge_part');
  }
  return n;
}

type Row = { id: string; sent_by: string | null; from_room: string; to_room: string; from_name: string; to_name: string; theme: string; answer_by: Date; starts_at: Date | null; ends_at: Date | null; outcome: string | null };
const ROW = `SELECT c.*, f.name AS from_name, t.name AS to_name FROM operational.fireside_challenges c JOIN operational.rooms f ON f.id = c.from_room JOIN operational.rooms t ON t.id = c.to_room`;
const phaseOf = (c: Row, now: Date): Phase => (c.outcome ? 'done' : c.starts_at ? 'running' : c.answer_by > now ? 'invited' : 'lapsed');
const themeName = (id: string) => C.themes.find((t) => t.id === id)?.name ?? '';

export interface Record_ { wins: number; draws: number; losses: number; streak: number }
/** The season a day falls in: its first day, the first day of the next, and its name. */
export function seasonOf(now: Date): { start: Date; end: Date; label: string } {
  const l = new Date(now.getTime() + 2 * 3_600_000), y = l.getUTCFullYear(), m = Math.floor(l.getUTCMonth() / C.seasonMonths) * C.seasonMonths;
  const at = (month: number) => new Date(Date.UTC(y, month, 1) - 2 * 3_600_000), name = (month: number) => new Date(Date.UTC(y, month, 1)).toLocaleDateString('en-ZA', { month: 'long', timeZone: 'UTC' });
  return { start: at(m), end: at(m + C.seasonMonths), label: `${name(m)} to ${name(m + C.seasonMonths - 1)} ${y}` };
}
async function records(now: Date): Promise<Map<string, Record_>> {
  const s = seasonOf(now), out = new Map<string, Record_>();
  const { rows } = await getPool('operational').query(
    `SELECT from_room, to_room, outcome FROM operational.fireside_challenges WHERE outcome IN ('from', 'to', 'draw') AND ends_at >= $1 AND ends_at < $2 ORDER BY ends_at, id`, [s.start, s.end]);
  const add = (room: string, how: 'wins' | 'draws' | 'losses') => {
    const r = out.get(room) ?? { wins: 0, draws: 0, losses: 0, streak: 0 };
    r[how]++; r.streak = how === 'wins' ? r.streak + 1 : 0; out.set(room, r);
  };
  for (const r of rows) {
    add(r.from_room, r.outcome === 'draw' ? 'draws' : r.outcome === 'from' ? 'wins' : 'losses');
    add(r.to_room, r.outcome === 'draw' ? 'draws' : r.outcome === 'to' ? 'wins' : 'losses');
  }
  return out;
}

export interface Fireside { id: string; name: string; mine: boolean; /** in a running challenge */ busy: boolean; /** it sent an invite that is still open */ waiting: boolean; record: Record_ | null }
export interface Listed { id: string; from: string; to: string; theme: string; endsAt: string | null; phase: Phase; mine: boolean }
/** MJ-25 and the list: every Fireside that can take part, which ones he is in, and what is on. */
export async function challengeHome(accountId: string, now = new Date()): Promise<{ firesides: Fireside[]; on: Listed[]; season: string }> {
  await settle(now);
  const op = getPool('operational');
  const [rooms, on, rec] = await Promise.all([
    op.query(`SELECT r.id, r.name, (m.account_id IS NOT NULL) AS mine, EXISTS (SELECT 1 FROM operational.fireside_challenges c WHERE r.id IN (c.from_room, c.to_room) AND ${RUNNING('$2')}) AS busy,
                     EXISTS (SELECT 1 FROM operational.fireside_challenges c WHERE r.id = c.from_room AND ${WAITING('$2')}) AS waiting
                FROM operational.rooms r LEFT JOIN operational.room_members m ON m.room_id = r.id AND m.account_id = $1 WHERE ${QUALIFIES} ORDER BY lower(r.name), r.id LIMIT 200`, [accountId, now]),
    // running ones are for everyone (he may cheer); an invite only for the men who can answer it or who sent it
    op.query(`${ROW} LEFT JOIN LATERAL (SELECT 1 AS yes FROM operational.room_members m WHERE m.account_id = $1 AND m.room_id IN (c.from_room, c.to_room) LIMIT 1) me ON true
               WHERE (${RUNNING('$2')} OR ${WAITING('$2')}) AND ${BOTH_QUALIFY} AND (c.starts_at IS NOT NULL OR me.yes = 1) AND NOT EXISTS (SELECT 1 FROM operational.challenge_hidden h WHERE h.challenge_id = c.id AND h.account_id = $1 AND c.starts_at IS NULL)
               ORDER BY (me.yes = 1) DESC NULLS LAST, c.ends_at NULLS FIRST, c.id LIMIT 50`.replace('SELECT c.*', 'SELECT me.yes = 1 AS mine, c.*'), [accountId, now]),
    records(now)
  ]);
  return {
    firesides: rooms.rows.map((r) => ({ ...r, record: rec.get(r.id) ?? null })), season: seasonOf(now).label,
    on: on.rows.map((c) => ({ id: c.id, from: c.from_name, to: c.to_name, theme: themeName(c.theme), endsAt: c.ends_at?.toISOString() ?? null, phase: phaseOf(c, now), mine: c.mine === true }))
  };
}

/** MJ-31: Firesides by record this season. The same record shares a place. */
export async function leaderboard(now = new Date()): Promise<{ season: string; rows: ({ place: number; id: string; name: string } & Record_)[] }> {
  await settle(now);
  const rec = await records(now);
  const { rows } = await getPool('operational').query(`SELECT r.id, r.name FROM operational.rooms r WHERE r.id = ANY($1) AND ${QUALIFIES}`, [[...rec.keys()]]);
  const all = rows.map((r) => ({ id: r.id as string, name: r.name as string, ...rec.get(r.id)! }));
  const cmp = (a: Record_, b: Record_) => b.wins - a.wins || b.draws - a.draws || a.losses - b.losses || b.streak - a.streak;
  all.sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name));
  return { season: seasonOf(now).label, rows: all.map((r) => ({ place: all.findIndex((x) => cmp(x, r) === 0) + 1, ...r })) };
}

/** Two rooms, always locked in the same order, so two challenges can't take one Fireside at the same moment. */
async function lockRooms(q: PoolClient, a: string, b: string): Promise<Map<string, string>> {
  const { rows } = await q.query(`SELECT r.id, r.name FROM operational.rooms r WHERE r.id IN ($1, $2) AND ${QUALIFIES} ORDER BY r.id FOR UPDATE`, [a, b]);
  return new Map(rows.map((r) => [r.id, r.name]));
}
const inRoom = async (q: PoolClient, accountId: string, roomId: string) => ((await q.query(`SELECT 1 FROM operational.room_members WHERE account_id = $1 AND room_id = $2`, [accountId, roomId])).rowCount ?? 0) > 0;

export async function sendChallenge(accountId: string, i: { from: string; to: string; theme: string }, now = new Date()): Promise<Result<{ id: string }>> {
  if (i.from === i.to || !C.themes.some((t) => t.id === i.theme)) return { ok: false, reason: 'bad_request' };
  await settle(now);
  const id = 'ch-' + randomBytes(5).toString('hex');
  let again = false;
  const r = await answer(() => tx(async (q) => {
    if ((await lockRooms(q, i.from, i.to)).size !== 2) throw new No('not_found');
    if (!(await inRoom(q, accountId, i.from))) throw new No('not_allowed');
    // L1604: the very one he sent, still waiting (his phone heard no answer and he sends it again): a yes, and its page says "Sent". Written and told once
    const his = (await q.query(`SELECT c.id FROM operational.fireside_challenges c WHERE c.sent_by = $1 AND c.from_room = $2 AND c.to_room = $3 AND c.theme = $4 AND ${WAITING('$5')}`, [accountId, i.from, i.to, i.theme, now])).rows[0];
    if (his) { again = true; return { id: his.id as string }; }
    if ((await q.query(`SELECT 1 FROM operational.fireside_challenges c WHERE ((c.from_room IN ($1, $2) OR c.to_room IN ($1, $2)) AND ${RUNNING('$3')}) OR (c.from_room = $1 AND ${WAITING('$3')}) LIMIT 1`, [i.from, i.to, now])).rowCount) throw new No('busy');
    if ((await q.query(`SELECT count(*)::int AS n FROM operational.fireside_challenges WHERE sent_by = $1 AND sent_at > $2`, [accountId, new Date(now.getTime() - DAY)])).rows[0].n >= C.sentPerDay) throw new No('sent_enough');
    // an invite they let go is not sent again the next day
    if ((await q.query(`SELECT 1 FROM operational.fireside_challenges WHERE from_room = $1 AND to_room = $2 AND starts_at IS NULL AND sent_at > $3 LIMIT 1`, [i.from, i.to, new Date(now.getTime() - C.askAgainDays * DAY)])).rowCount) throw new No('asked_lately');
    await q.query(`INSERT INTO operational.fireside_challenges (id, from_room, to_room, theme, sent_at, answer_by, sent_by) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [id, i.from, i.to, i.theme, now, new Date(now.getTime() + C.inviteDays * DAY), accountId]);
    return { id };
  }));
  if (r.ok && !again) { await auditEvent(accountId, 'challenge.sent', {}); void notifyRoom([i.to], lines.challengeInvite(), id, 'challenge', accountId); }
  return r;
}

export async function acceptChallenge(accountId: string, id: string, now = new Date()): Promise<Result> {
  if (!isId(id)) return { ok: false, reason: 'not_found' };
  let rooms: string[] = [];
  const r = await answer(() => tx(async (q) => {
    const c = (await q.query(`SELECT * FROM operational.fireside_challenges WHERE id = $1`, [id])).rows[0];
    if (!c || !(await inRoom(q, accountId, c.to_room))) throw new No('not_found');
    if (c.sent_by === accountId) throw new No('not_allowed'); // a man in both Firesides does not answer himself
    if ((await lockRooms(q, c.from_room, c.to_room)).size !== 2) throw new No('too_late');
    // both Firesides are locked: no other challenge can start for them now
    if ((await q.query(`SELECT 1 FROM operational.fireside_challenges c WHERE c.id <> $3 AND (c.from_room IN ($1, $2) OR c.to_room IN ($1, $2)) AND ${RUNNING('$4')} LIMIT 1`, [c.from_room, c.to_room, id, now])).rowCount) throw new No('busy');
    const u = await q.query(`UPDATE operational.fireside_challenges SET starts_at = $2, ends_at = $3, accepted_by = $4 WHERE id = $1 AND starts_at IS NULL AND answer_by > $2`, [id, now, new Date(now.getTime() + C.days * DAY), accountId]);
    if (u.rowCount) rooms = [c.from_room, c.to_room];
    else if (!(await q.query(`SELECT 1 FROM operational.fireside_challenges WHERE id = $1 AND starts_at IS NOT NULL AND outcome IS NULL`, [id])).rowCount) throw new No('too_late');
    return {};
  }));
  if (rooms.length) { await auditEvent(accountId, 'challenge.accepted', {}); void notifyRoom(rooms, lines.challengeStarted(), id, 'challenge', accountId); }
  return r;
}
/** Stand-in: one man's "No thanks" is his own. It ends for the Fireside when nobody says yes in time. */
export async function hideChallenge(accountId: string, id: string): Promise<Result> {
  if (!isId(id)) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(
    `INSERT INTO operational.challenge_hidden (challenge_id, account_id) SELECT c.id, $2 FROM operational.fireside_challenges c JOIN operational.room_members m ON m.room_id = c.to_room AND m.account_id = $2
      WHERE c.id = $1 AND c.starts_at IS NULL ON CONFLICT (challenge_id, account_id) DO UPDATE SET captured_at = now()`, [id, accountId]);
  return r.rowCount ? { ok: true } : { ok: false, reason: 'not_found' };
}

/** MJ-27. In one Fireside: play or cheer for it. In both: one side, or play for one and cheer for the other. In neither: cheer, for one
 *  running challenge at a time. Both null takes him out. He may change it until the end. */
export async function choosePart(accountId: string, id: string, pick: { play: Side | null; cheer: Side | null }, now = new Date()): Promise<Result> {
  if (!isId(id)) return { ok: false, reason: 'not_found' };
  if (pick.play && pick.play === pick.cheer) return { ok: false, reason: 'bad_request' };
  return answer(() => tx(async (q) => {
    await q.query(`SELECT pg_advisory_xact_lock(hashtextextended('challenge-man:' || $1, 0))`, [accountId]); // two cheers at once can't pass the one-at-a-time rule
    const c = (await q.query(`SELECT * FROM operational.fireside_challenges c WHERE c.id = $1 AND c.starts_at IS NOT NULL AND ${BOTH_QUALIFY} FOR SHARE OF c`, [id])).rows[0];
    if (!c) throw new No('not_found');
    if (c.outcome || c.ends_at <= now) throw new No('too_late');
    const mine = { from: await inRoom(q, accountId, c.from_room), to: await inRoom(q, accountId, c.to_room) }, both = mine.from && mine.to, neither = !mine.from && !mine.to;
    if (pick.play && !mine[pick.play]) throw new No('not_allowed');
    if (pick.cheer && !neither && !mine[pick.cheer]) throw new No('not_allowed');
    if (pick.play && pick.cheer && !both) throw new No('not_allowed');
    if (pick.cheer && neither && (await q.query(
      `SELECT 1 FROM operational.challenge_parts p JOIN operational.fireside_challenges o ON o.id = p.challenge_id AND o.outcome IS NULL AND o.ends_at > $3
        WHERE p.account_id = $1 AND p.part = 'cheer' AND o.id <> $2 AND NOT EXISTS (SELECT 1 FROM operational.room_members m WHERE m.account_id = $1 AND m.room_id IN (o.from_room, o.to_room)) LIMIT 1`, [accountId, id, now])).rowCount) throw new No('one_cheer');
    await q.query(`DELETE FROM operational.challenge_parts WHERE challenge_id = $1 AND account_id = $2`, [id, accountId]);
    for (const part of ['play', 'cheer'] as const) if (pick[part]) await q.query(`INSERT INTO operational.challenge_parts (challenge_id, account_id, part, side) VALUES ($1, $2, $3, $4)`, [id, accountId, part, pick[part]]);
    return {};
  }));
}

export interface ChallengePage {
  id: string; phase: Phase; theme: string; blurb: string; sides: Record<Side, { id: string; name: string; mine: boolean; playing: string[]; cheering: string[]; more: boolean }>;
  answerBy: string; endsAt: string | null; me: { play: Side | null; cheer: Side | null; mayAccept: boolean; manPowerOn: boolean };
  /** who won, or a draw; null until it is over */
  won: Side | 'draw' | 'nobody' | null;
}
export async function challengePage(accountId: string, id: string, now = new Date()): Promise<ChallengePage | null> {
  if (!isId(id)) return null;
  await settle(now);
  const op = getPool('operational');
  const c = (await op.query(`${ROW} WHERE c.id = $1 AND ${BOTH_QUALIFY}`, [id])).rows[0] as Row | undefined;
  if (!c) return null;
  const phase = phaseOf(c, now);
  const [mine, parts, power] = await Promise.all([
    op.query(`SELECT room_id FROM operational.room_members WHERE account_id = $1 AND room_id IN ($2, $3)`, [accountId, c.from_room, c.to_room]),
    // named only if his own setting for that Fireside shows it, and a room members asked for is off until he turns it on (room-prefs)
    op.query(`SELECT a.handle, p.part, p.side, a.id = $1 AS me FROM operational.challenge_parts p JOIN operational.accounts a ON a.id = p.account_id AND a.deletion_requested_at IS NULL
                LEFT JOIN operational.room_prefs s ON s.account_id = a.id AND s.room_id = CASE p.side WHEN 'from' THEN $3 ELSE $4 END
               WHERE p.challenge_id = $2 AND (a.id = $1 OR (${notBlocked('$1', 'a.id')} AND COALESCE(s.show_on_profile, CASE p.side WHEN 'from' THEN $3 ELSE $4 END NOT LIKE 'c-%')
                 AND (p.part = 'cheer' OR EXISTS (SELECT 1 FROM operational.room_members z WHERE z.account_id = a.id AND z.room_id = CASE p.side WHEN 'from' THEN $3 ELSE $4 END)))) ORDER BY (a.id = $1) DESC, lower(a.handle) LIMIT 400`, [accountId, id, c.from_room, c.to_room]),
    op.query(`SELECT is_on FROM operational.man_power WHERE account_id = $1`, [accountId])
  ]);
  const has = (room: string) => mine.rows.some((m) => m.room_id === room);
  // an invite is between the two Firesides; a finished or running one anyone may see
  if (!c.starts_at && !has(c.from_room) && !has(c.to_room)) return null;
  const side = (s: Side, room: string, name: string) => ({ id: room, name, mine: has(room), playing: names(s, 'play'), cheering: names(s, 'cheer'), more: (['play', 'cheer'] as const).some((x) => named(s, x).length > C.namesShown) });
  // names are for the 7 days only
  const named = (s: Side, part: string) => (phase === 'done' ? [] : parts.rows.filter((p) => p.side === s && p.part === part && !p.me));
  const names = (s: Side, part: string) => named(s, part).slice(0, C.namesShown).map((p) => p.handle as string);
  const own = (part: string) => (parts.rows.find((p) => p.me && p.part === part)?.side ?? null) as Side | null;
  const theme = C.themes.find((t) => t.id === c.theme);
  return {
    id, phase, theme: theme?.name ?? '', blurb: theme?.blurb ?? '', sides: { from: side('from', c.from_room, c.from_name), to: side('to', c.to_room, c.to_name) },
    answerBy: c.answer_by.toISOString(), endsAt: c.ends_at?.toISOString() ?? null, won: c.outcome as ChallengePage['won'],
    me: { play: own('play'), cheer: own('cheer'), mayAccept: phase === 'invited' && has(c.to_room) && c.sent_by !== accountId, manPowerOn: power.rows[0]?.is_on === true }
  };
}
