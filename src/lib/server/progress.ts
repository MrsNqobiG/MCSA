import cfg from '../../../config/walls.v0.json';
import notifCfg from '../../../config/notifications.v0.json';
import { getPool } from './db';
import { strivingOf } from './striving';
import { knownRoom } from './posts';
import { neverOnProfile, profileRooms } from './room-prefs';
import { profileShoutouts } from './shoutouts';

/**
 * F3 — what he did, for him alone (N27, MJ-23, PF-06, N101) and his profile as others see it (PF-01). OPERATIONAL store only:
 * check-ins and Help are in another store and are never read here. Nothing is compared, ranked or shown as a decline.
 * His Plans stay on his phone, so the phone adds their steps itself (src/lib/progress-client.ts).
 */
const TODAY = `(now() AT TIME ZONE 'Africa/Johannesburg')::date`;
const DAY = (x: string) => `((${x}) AT TIME ZONE 'Africa/Johannesburg')::date`;

export interface Progress {
  /** every day he showed up, oldest first, YYYY-MM-DD */
  days: string[];
  /** the Monday this week began on, South African time */
  weekStart: string;
  /** brothers he backed this week: a shoutout he got, or an answer of his marked helpful by the man who asked */
  backedThisWeek: number;
  milestones: { kind: string; reachedOn: string }[];
}

/** Each line finds the day he reached it, or nothing. A sensitive or private room, or one whose name says something private,
 *  is never "his first Fireside". */
const REACHED = `
  INSERT INTO operational.milestones (account_id, kind, reached_on)
  SELECT $1, kind, day FROM (
    SELECT 'ten-days' AS kind, (SELECT day FROM operational.show_up_days WHERE account_id = $1 ORDER BY day OFFSET 9 LIMIT 1) AS day
    UNION ALL SELECT 'thirty-days', (SELECT day FROM operational.show_up_days WHERE account_id = $1 ORDER BY day OFFSET 29 LIMIT 1)
    UNION ALL SELECT 'hundred-days', (SELECT day FROM operational.show_up_days WHERE account_id = $1 ORDER BY day OFFSET 99 LIMIT 1)
    UNION ALL SELECT 'one-year', (SELECT ${DAY(`created_at + interval '1 year'`)} FROM operational.accounts WHERE id = $1 AND created_at <= now() - interval '1 year')
    UNION ALL SELECT 'first-fireside', (SELECT min(${DAY('m.joined_at')}) FROM operational.room_members m JOIN operational.rooms r ON r.id = m.room_id
       WHERE m.account_id = $1 AND r.tier = 'open' AND NOT r.sensitive AND NOT r.community AND NOT (r.id = ANY($3::text[])))
    UNION ALL SELECT 'first-pass-it-down', (SELECT min(${DAY('p.created_at')}) FROM operational.posts p JOIN operational.posts q ON q.id = p.parent_id
       WHERE p.account_id = $1 AND p.room_id = $2 AND q.account_id <> $1 AND NOT p.hidden AND p.deleted_at IS NULL)
    UNION ALL SELECT 'helped-brother', (SELECT min(${DAY('h.captured_at')}) FROM operational.helpful_marks h JOIN operational.posts p ON p.id = h.answer_id WHERE p.account_id = $1)
    UNION ALL SELECT 'first-crew', (SELECT min(${DAY('agreed_at')}) FROM operational.crew_members WHERE account_id = $1)
    UNION ALL SELECT 'first-shoutout', (SELECT min(${DAY('created_at')}) FROM operational.shoutouts WHERE to_id = $1 AND NOT removed AND deleted_at IS NULL)
  ) x WHERE day IS NOT NULL ON CONFLICT DO NOTHING`;

export async function progress(accountId: string): Promise<Progress> {
  const op = getPool('operational');
  await op.query(REACHED, [accountId, cfg.passdown.id, notifCfg.roomsNeverNamed]);
  const [days, week, milestones] = await Promise.all([
    op.query(`SELECT day::text FROM operational.show_up_days WHERE account_id = $1 ORDER BY day`, [accountId]),
    op.query(
      `SELECT w.start::text AS start,
              (SELECT count(*)::int FROM operational.helpful_marks h JOIN operational.posts p ON p.id = h.answer_id WHERE p.account_id = $1 AND ${DAY('h.captured_at')} >= w.start)
            + (SELECT count(*)::int FROM operational.shoutouts s WHERE s.to_id = $1 AND NOT s.removed AND s.deleted_at IS NULL AND ${DAY('s.created_at')} >= w.start) AS backed
         FROM (SELECT date_trunc('week', ${TODAY})::date AS start) w`, [accountId]),
    op.query(`SELECT kind, reached_on::text AS "reachedOn" FROM operational.milestones WHERE account_id = $1 ORDER BY reached_on DESC, kind`, [accountId])
  ]);
  return { days: days.rows.map((r) => r.day), weekStart: week.rows[0].start, backedThisWeek: week.rows[0].backed, milestones: milestones.rows };
}

export interface PublicFace {
  handle: string; avatarRecipe: Record<string, unknown>; joinedAt: string; rooms: string[]; province: string | null; languages: string[]; scene: string | null;
  /** N98: the line any man reads, and the one only men in his crews read */
  towards: string; towardsCrew: string;
  /** his crews: only the men in one see his name there, and not when he hid it */
  crews: { id: string; name: string; hidden: boolean }[];
  shoutouts: { from: string; line: string; reason: string | null }[];
  posts: { id: string; room: string; body: string; at: string }[];
}

/** PF-01: rooms and shoutouts come from the readers his A15 page uses for another man; posts are his newest public ones, by
 *  the home feed's rules for a man who shares no room with him, less any room never named on a profile. */
export async function publicFace(accountId: string): Promise<PublicFace | null> {
  const op = getPool('operational');
  const me = (await op.query(
    `SELECT a.handle, a.created_at, p.avatar_recipe FROM operational.accounts a LEFT JOIN operational.profiles p ON p.account_id = a.id WHERE a.id = $1`, [accountId])).rows[0];
  if (!me) return null;
  const [rooms, shoutouts, crews, posts] = await Promise.all([
    profileRooms(accountId, me.handle), profileShoutouts(accountId, me.handle),
    op.query(`SELECT c.id, c.name, m.hide_row AS hidden FROM operational.crew_members m JOIN operational.crews c ON c.id = m.crew_id AND c.status = 'open' WHERE m.account_id = $1 ORDER BY c.name, c.id`, [accountId]),
    op.query(
      `SELECT p.id, p.room_id, r.name AS room, p.body, p.created_at FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id
        WHERE p.account_id = $1 AND p.parent_id IS NULL AND p.visibility = 'public' AND r.tier = 'open' AND NOT r.sensitive AND NOT r.wall
          AND NOT p.hidden AND p.deleted_at IS NULL AND NOT p.is_demo ORDER BY p.created_at DESC LIMIT 20`, [accountId])]);
  const striving = await strivingOf(accountId);
  return {
    handle: me.handle, avatarRecipe: me.avatar_recipe ?? {}, joinedAt: me.created_at.toISOString(),
    rooms: rooms.ok ? (await Promise.all(rooms.rooms.map(knownRoom))).flatMap((r) => (r ? [r.name] : [])) : [],
    province: rooms.ok ? rooms.province : null, languages: rooms.ok ? rooms.languages : [], scene: rooms.ok ? rooms.scene : null, crews: crews.rows,
    towards: striving.seen === 'everyone' && rooms.ok ? rooms.towards : '', towardsCrew: rooms.ok ? rooms.towards : '',
    shoutouts,
    posts: posts.rows.filter((r) => !neverOnProfile(r.room_id)).slice(0, 5).map((r) => ({ id: r.id, room: r.room, body: r.body, at: r.created_at.toISOString() }))
  };
}
