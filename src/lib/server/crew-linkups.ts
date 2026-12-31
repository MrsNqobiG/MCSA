import cfg from '../../../config/linkups.v0.json';
import { eachInTurn } from './run-once';
import { getPool } from './db';
import { auditEvent } from './audit';
import { isCrewId, isIn } from './crews';
import { lines, notify } from './notifications';
import { deletePost } from './one-post';
import { notBlocked, POST_FROM, POST_VISIBLE } from './post-access';
import { createPost, type CreatePostResult } from './posts';
import { WEEKDAY_WHEN } from '../sa-time';

/**
 * F446 (N12, N89) — crew link-ups. OPERATIONAL store. A link-up is a message in the crew's own room with a day and time, so deleting,
 * reporting, blocking and the heavy-words check are the ones every message has. Two things differ: a PERSON reads it before the crew
 * can see it (the moderators' waiting list, F196), because these men meet in real life; and its words can't be changed afterwards.
 */
const HOUR = 3_600_000;
const WHERE_LINE = 'Where: ';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** still on, for the crew: the man who suggested it is in the crew, the crew is open, nobody took it off */
const ON = `l.off_at IS NULL AND EXISTS (SELECT 1 FROM operational.crew_members h JOIN operational.crews w ON w.id = h.crew_id AND w.status = 'open' WHERE h.crew_id = l.crew_id AND h.account_id = p.account_id)`;
const WAITING = `EXISTS (SELECT 1 FROM operational.post_holds q WHERE q.post_id = p.id AND q.state = 'waiting')`;

export interface LinkUp { id: string; crew: { id: string; name: string }; startsAt: string; where: string; note: string; handle: string; mine: boolean; waiting: boolean; coming: boolean; /** for the man who suggested it only: how many, never who */ total: number | null }

/** "2027-01-09T10:00" on his page is South African time, whatever his phone is set to */
export function startOf(at: string, now = new Date()): Date | 'bad_time' | 'too_soon' | 'too_far' {
  const d = /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(at) ? new Date(`${at}:00+02:00`) : null;
  if (!d || Number.isNaN(d.getTime()) || new Date(d.getTime() + 2 * HOUR).toISOString().slice(0, 16) !== at) return 'bad_time'; // 31 February is no day
  if (d.getTime() < now.getTime() + cfg.hoursAhead * HOUR) return 'too_soon';
  return d.getTime() > now.getTime() + cfg.daysAhead * 24 * HOUR ? 'too_far' : d;
}

type No = 'bad_time' | 'too_soon' | 'too_far' | 'too_many_linkups' | 'bad_request' | 'not_found' | Extract<CreatePostResult, { ok: false }>['reason'];
export async function suggestLinkUp(me: string, crew: string, i: { at: string; where: string; note: string; clientRef?: string }): Promise<{ ok: true; id: string } | { ok: false; reason: No }> {
  if (!isCrewId(crew) || !(await isIn(me, crew))) return { ok: false, reason: 'not_found' };
  const where = i.where.replace(/\s+/g, ' ').trim(), note = i.note.trim(), starts = startOf(i.at);
  if (where.length < 4 || where.length > 120 || note.length > 240) return { ok: false, reason: 'bad_request' };
  if (typeof starts === 'string') return { ok: false, reason: starts };
  // the same one, sent again after a lost answer, is not a third one
  const n = (await getPool('operational').query(
    `SELECT count(*)::int AS n FROM operational.crew_linkups l JOIN operational.posts p ON p.id = l.post_id
      WHERE l.crew_id = $1 AND p.account_id = $2 AND l.starts_at > now() AND p.deleted_at IS NULL AND (NOT p.hidden OR ${WAITING}) AND ($3::uuid IS NULL OR p.client_ref IS DISTINCT FROM $3) AND ${ON}`, [crew, me, i.clientRef ?? null])).rows[0].n;
  if (n >= cfg.perManPerCrew) return { ok: false, reason: 'too_many_linkups' };
  const body = [`Link-up: ${WEEKDAY_WHEN.format(starts)}`, WHERE_LINE + where, ...(note ? [note] : [])].join('\n');
  const r = await createPost({ accountId: me, roomId: crew, body, clientRef: i.clientRef, linkup: starts });
  return r.ok ? { ok: true, id: r.postId } : r;
}

/** what is still to come in his crews, soonest first; one crew when `crew` is given */
export async function linkUps(me: string, crew: string | null = null): Promise<LinkUp[]> {
  const { rows } = await getPool('operational').query(
    `SELECT p.id, l.crew_id, c.name AS crew, l.starts_at, p.body, a.handle, p.account_id = $1 AS mine, ${WAITING} AS waiting,
            EXISTS (SELECT 1 FROM operational.crew_linkup_coming x WHERE x.post_id = p.id AND x.account_id = $1 AND x.told_off_at IS NULL) AS coming,
            CASE WHEN p.account_id = $1 THEN (SELECT count(*)::int FROM operational.crew_linkup_coming x JOIN operational.crew_members y ON y.crew_id = l.crew_id AND y.account_id = x.account_id WHERE x.post_id = p.id AND x.told_off_at IS NULL) END AS total
       ${POST_FROM} JOIN operational.crew_linkups l ON l.post_id = p.id JOIN operational.crews c ON c.id = l.crew_id
       JOIN operational.crew_members me ON me.crew_id = l.crew_id AND me.account_id = $1
      WHERE l.starts_at > now() AND ${ON} AND ($2::text IS NULL OR l.crew_id = $2) AND ${notBlocked('$1', 'p.account_id')}
        AND ((${POST_VISIBLE}) OR (p.account_id = $1 AND p.deleted_at IS NULL AND ${WAITING}))
      ORDER BY l.starts_at, p.id`, [me, crew]);
  return rows.map((r) => {
    const [, where = '', ...note] = String(r.body).split('\n');
    return { id: r.id, crew: { id: r.crew_id, name: r.crew }, startsAt: r.starts_at.toISOString(), where: where.slice(WHERE_LINE.length), note: note.join('\n'), handle: r.handle, mine: r.mine, waiting: r.waiting, coming: r.coming, total: r.total };
  });
}

/** "I'm coming": a private mark. Only for one he can see, that is not his own and not waiting. */
export async function setComingTo(me: string, id: string, on: boolean): Promise<boolean> {
  const l = UUID.test(id) ? (await linkUps(me)).find((x) => x.id === id) : undefined;
  if (!l || l.mine || l.waiting) return false;
  await getPool('operational').query(on
    ? `INSERT INTO operational.crew_linkup_coming (post_id, account_id) SELECT post_id, $2 FROM operational.crew_linkups WHERE post_id = $1 AND off_at IS NULL ON CONFLICT (post_id, account_id) DO UPDATE SET told_off_at = NULL, captured_at = now() WHERE crew_linkup_coming.told_off_at IS NOT NULL`
    : `DELETE FROM operational.crew_linkup_coming WHERE post_id = $1 AND account_id = $2`, [id, me]);
  return true;
}

/** The man who suggested it takes it off: his words go, and the men who said they were coming are told at once. */
export async function takeOff(me: string, id: string): Promise<boolean> {
  if (!UUID.test(id) || !(await getPool('operational').query(`SELECT 1 FROM operational.crew_linkups l JOIN operational.posts p ON p.id = l.post_id WHERE l.post_id = $1 AND p.account_id = $2`, [id, me])).rowCount) return false;
  if (!(await deletePost(me, id)).ok) return false;
  await tellOff(id).catch(() => {}); // the sweep tells them if this fails
  return true;
}

/** However it went (he deleted it, left the crew or is leaving MCSA, a moderator removed it, the crew closed): the men who said they were coming hear it once. */
export async function tellOff(one: string | null = null): Promise<number> {
  const op = getPool('operational');
  const gone = (await op.query(
    `UPDATE operational.crew_linkups l SET off_at = now() FROM operational.posts p JOIN operational.accounts a ON a.id = p.account_id
      WHERE p.id = l.post_id AND ($1::uuid IS NULL OR p.id = $1) AND l.off_at IS NULL AND l.starts_at > now()
        AND (p.deleted_at IS NOT NULL OR a.deletion_requested_at IS NOT NULL OR (p.hidden AND NOT ${WAITING}) OR NOT (${ON})) RETURNING l.post_id, l.starts_at, p.deleted_at IS NULL AS may_return`, [one])).rows as { post_id: string; starts_at: Date; may_return: boolean }[];
  await eachInTurn(gone, async (g) => {
    for (const m of (await op.query(g.may_return ? `UPDATE operational.crew_linkup_coming SET told_off_at = now() WHERE post_id = $1 AND told_off_at IS NULL RETURNING account_id`
      : `DELETE FROM operational.crew_linkup_coming WHERE post_id = $1 RETURNING account_id`, [g.post_id])).rows) await notify(m.account_id, 'System', lines.linkupOff(WEEKDAY_WHEN.format(g.starts_at)), null, 'linkup_off');
    await auditEvent('system', 'crew.linkup_off', { postId: g.post_id });
  });
  return gone.length;
}
/** F463: a second look put it back (F457). The men who were told it is off hear once that it is on, if they can see it, and are asked afresh. */
export async function tellOn(): Promise<number> {
  const op = getPool('operational'); let n = 0;
  const back = (await op.query(`SELECT x.post_id, x.account_id, l.starts_at FROM operational.crew_linkup_coming x JOIN operational.crew_linkups l ON l.post_id = x.post_id
    JOIN operational.accounts a ON a.id = x.account_id AND a.deletion_requested_at IS NULL WHERE x.told_off_at IS NOT NULL AND l.off_at IS NULL AND l.starts_at > now() LIMIT 200`)).rows as { post_id: string; account_id: string; starts_at: Date }[];
  for (const b of back) {
    if (!(await linkUps(b.account_id)).some((l) => l.id === b.post_id && !l.waiting)) continue; // he left the crew, or one of the two blocked the other
    if (!(await op.query('DELETE FROM operational.crew_linkup_coming WHERE post_id = $1 AND account_id = $2 AND told_off_at IS NOT NULL', [b.post_id, b.account_id])).rowCount) continue; // he said it himself just now, or another server told him
    await notify(b.account_id, 'System', lines.linkupOn(WEEKDAY_WHEN.format(b.starts_at)), null, 'linkup_on'); n++;
  }
  return n;
}
/** F497: his own coming link-ups that are off though he did not take them down and is still in that crew: they went off when he asked to delete his account. */
export const linkupsOff = async (me: string): Promise<number> => (await getPool('operational').query('SELECT count(*)::int AS n FROM operational.crew_linkups l JOIN operational.posts p ON p.id = l.post_id WHERE p.account_id = $1 AND p.deleted_at IS NULL AND NOT p.hidden AND l.off_at IS NOT NULL AND l.starts_at > now() AND EXISTS (SELECT 1 FROM operational.crew_members h JOIN operational.crews w ON w.id = h.crew_id AND w.status = \'open\' WHERE h.crew_id = l.crew_id AND h.account_id = $1)', [me])).rows[0].n;
/** Who said they were coming is of no use the day after. */
export async function forgetComing(): Promise<number> {
  return (await getPool('operational').query(`DELETE FROM operational.crew_linkup_coming x USING operational.crew_linkups l WHERE l.post_id = x.post_id AND l.starts_at < now() - make_interval(hours => $1)`, [cfg.forgetHours])).rowCount ?? 0;
}
