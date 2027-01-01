import { finishing } from './shutdown';
import cfg from '../../../config/welcome-card.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { notify, lines } from './notifications';
import { notBlocked, notMuted } from './post-access';
import { knownRoom } from './posts';
import { shownRooms } from './room-prefs';
import { strivingOf, towards } from './striving';

/**
 * F11 — the welcome card (N100). OPERATIONAL store. He sees it first; nothing shows to anyone without his own tap (operator,
 * 25 Oct), and he may take it back. The strip holds only cards men chose to share. No counts: not to him, not to anyone.
 */
const { offerDays, stripDays, stripMax } = cfg.limits;
const HERE = `a.deletion_requested_at IS NULL AND a.role = 'member'`;
const RUNNING = `c.shared_at > now() - make_interval(days => ${Number(stripDays)})`;
const SHOWN = `${RUNNING} AND c.taken_back_at IS NULL AND ${HERE} AND ${notBlocked('$1', 'c.account_id')}`;

const names = async (rooms: string[] = []) => (await Promise.all(rooms.map(knownRoom))).flatMap((x) => (x ? [x.name] : [])).slice(0, 5);

/** `standing`: why he can or can't share. ran = it had its two weeks; late = he joined too long ago; leaving = he asked for deletion. */
type Standing = 'open' | 'ran' | 'late' | 'leaving';
export async function myCard(accountId: string): Promise<{ handle: string; rooms: string[]; shared: boolean; showRooms: boolean; standing: Standing; towards: string; crewsOnly: boolean } | null> {
  const r = (await getPool('operational').query(
    `SELECT a.handle, ${HERE} AS here, a.created_at > now() - make_interval(days => $2) AS fresh, c.show_rooms, ${RUNNING} AS running, c.taken_back_at IS NOT NULL AS taken
       FROM operational.accounts a LEFT JOIN operational.welcome_cards c ON c.account_id = a.id WHERE a.id = $1`, [accountId, offerDays])).rows[0];
  if (!r) return null;
  const standing: Standing = !r.here ? 'leaving' : r.running === false ? 'ran' : r.running || r.fresh ? 'open' : 'late';
  return { handle: r.handle, rooms: await names((await shownRooms([accountId])).get(accountId)), shared: standing === 'open' && r.running === true && !r.taken, showRooms: r.show_rooms === true, standing, towards: await towards(accountId, accountId), crewsOnly: (await strivingOf(accountId)).seen === 'crews' };
}

export async function shareCard(accountId: string, showRooms: boolean): Promise<{ ok: true } | { ok: false; reason: 'not_new' }> {
  // a card he has already started may be changed or put back for the rest of its two weeks, however long ago he joined
  const r = await getPool('operational').query(
    `INSERT INTO operational.welcome_cards AS c (account_id, show_rooms)
       SELECT a.id, $2 FROM operational.accounts a WHERE a.id = $1 AND ${HERE}
          AND (a.created_at > now() - make_interval(days => $3) OR EXISTS (SELECT 1 FROM operational.welcome_cards c WHERE c.account_id = a.id AND ${RUNNING}))
     ON CONFLICT (account_id) DO UPDATE SET show_rooms = EXCLUDED.show_rooms, taken_back_at = NULL, captured_at = now() WHERE ${RUNNING}`, [accountId, showRooms, offerDays]);
  if (!r.rowCount) return { ok: false, reason: 'not_new' };
  await auditEvent(accountId, 'welcome.shared', {});
  return { ok: true };
}

export async function takeBackCard(accountId: string): Promise<{ ok: true }> {
  const r = await getPool('operational').query(`UPDATE operational.welcome_cards SET taken_back_at = now() WHERE account_id = $1 AND taken_back_at IS NULL`, [accountId]);
  if (r.rowCount) await auditEvent(accountId, 'welcome.taken_back', {});
  return { ok: true };
}

/** `towards` (N98): only what he picked, and only for the men he said may see it. */
export type NewMan = { handle: string; rooms: string[]; mine: boolean; welcomed: boolean; towards: string };
/** Newest first, a page at a time; `after` is the last handle he has. The rooms of a page are read in one go. */
export async function newMajita(viewer: string, after: string | null = null): Promise<{ men: NewMan[]; more: boolean }> {
  const { rows } = await getPool('operational').query(
    `SELECT c.account_id AS id, a.handle, c.show_rooms, c.account_id = $1 AS mine, EXISTS (SELECT 1 FROM operational.welcome_says s WHERE s.to_id = c.account_id AND s.from_id = $1) AS welcomed
       FROM operational.welcome_cards c JOIN operational.accounts a ON a.id = c.account_id
      WHERE ${SHOWN} AND ${notMuted('$1', 'c.account_id')} AND ($3::text IS NULL OR (c.shared_at, c.account_id) < (SELECT l.shared_at, l.account_id FROM operational.welcome_cards l JOIN operational.accounts h ON h.id = l.account_id WHERE lower(h.handle) = lower($3)))
      ORDER BY c.shared_at DESC, c.account_id DESC LIMIT $2`, [viewer, stripMax + 1, after]);
  const page = rows.slice(0, stripMax), shown = await shownRooms(page.filter((r) => r.show_rooms).map((r) => r.id));
  return { men: await Promise.all(page.map(async (r) => ({ handle: r.handle, mine: r.mine, welcomed: r.welcomed, rooms: await names(shown.get(r.id)), towards: await towards(viewer, r.id) }))), more: rows.length > stripMax };
}

/** One answer for every "no", so a handle or a block can't be found out by trying. Said once; again is the same yes. */
export async function sayWelcome(from: string, handle: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  const op = getPool('operational');
  const to = (await op.query(
    `SELECT c.account_id FROM operational.welcome_cards c JOIN operational.accounts a ON a.id = c.account_id WHERE lower(a.handle) = lower($2) AND c.account_id <> $1 AND ${SHOWN}
        AND EXISTS (SELECT 1 FROM operational.accounts me WHERE me.id = $1 AND me.deletion_requested_at IS NULL)`, [from, handle])).rows[0]?.account_id as string | undefined;
  if (!to) return { ok: false, reason: 'not_found' };
  const said = await op.query(`INSERT INTO operational.welcome_says (to_id, from_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [to, from]);
  if (said.rowCount) {
    await auditEvent(from, 'welcome.said', {}); // never to whom
    void finishing((async () => {
      const h = (await op.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [from])).rows[0];
      if (h) await notify(to, 'Mentions', lines.welcome(h.handle), null, 'welcome', from);
    })()).catch(() => {});
  }
  return { ok: true };
}
