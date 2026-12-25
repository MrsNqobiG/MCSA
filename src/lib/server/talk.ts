import cfg from '../../../config/dm.v0.json';
import type { PoolClient } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { account, metKind, openTo, type Met } from './dm';

/**
 * F17, MS-01..MS-04 — "Can we talk?". OPERATIONAL store only. A man may ask another man once one of them has replied or
 * reacted to the other; nothing opens until the other man says yes. What the man who asked sees must never tell him he was
 * refused or blocked: his request reads "waiting" until the days run out, whatever happened, and then "closed" (MASKED).
 * The man who was asked may turn his "Not now" into a yes until then. How long a request waits and when he may ask again
 * are stand-ins (config/dm.v0.json `ask`; OPEN in the screens list).
 */
const A = cfg.ask;
const IN_DAYS = `r.asked_at > now() - make_interval(days => ${Number(A.daysOpen)})`;
const WAITING = `r.status = 'waiting' AND ${IN_DAYS}`;
/** waiting, or ended by the other man without a word to the one who asked: to him the two are the same */
const MASKED = `r.status IN ('waiting', 'not_now') AND ${IN_DAYS}`;
/** the two can still reach each other: no block, nobody leaving, and neither has become staff or a pro */
const REACHABLE = `NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = r.from_id AND b.blocked_id = r.to_id) OR (b.blocker_id = r.to_id AND b.blocked_id = r.from_id))
  AND NOT EXISTS (SELECT 1 FROM operational.accounts x WHERE x.id IN (r.from_id, r.to_id) AND (x.deletion_requested_at IS NOT NULL OR x.role IN ('moderator', 'admin') OR (x.role = 'expert' AND x.expert_status = 'verified')))`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function inTx<T>(job: (q: PoolClient) => Promise<T>): Promise<T> {
  const q = await getPool('operational').connect();
  try {
    await q.query('BEGIN');
    const out = await job(q);
    await q.query('COMMIT');
    return out;
  } catch (e) {
    await q.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { q.release(); }
}

export type Standing =
  | { state: 'open'; threadId: string | null } // a conversation exists, or needs no request (crew mates)
  | { state: 'may_ask'; met: Met }
  | { state: 'asked'; requestId: string } // his request is waiting
  | { state: 'asked_you'; requestId: string } // the other man asked first
  | { state: 'no'; reason: string };

/** Requests whose days ran out: his line and the notice go. Hourly for everyone (hooks.server.ts), and at once for a man who looks. */
export async function sweepTalk(who: string | null = null): Promise<void> {
  await getPool('operational').query(
    `WITH old AS (UPDATE operational.talk_requests SET status = 'expired', ended_at = now(), note = NULL
        WHERE status IN ('waiting', 'not_now') AND asked_at <= now() - make_interval(days => $1) AND ($2::uuid IS NULL OR $2 IN (from_id, to_id)) RETURNING id, to_id)
     DELETE FROM operational.notifications n USING old WHERE n.account_id = old.to_id AND n.why = 'talk_ask' AND n.ref = old.id::text`, [A.daysOpen, who]);
}

/** Where he stands with another man: what the ask page may offer. The same check runs again when he asks. */
export async function standing(meId: string, handle: string): Promise<Standing & { handle?: string }> {
  const other = await account('handle', handle);
  if (!other) return { state: 'no', reason: 'not_found' };
  const may = await openTo(meId, other);
  if (may.ok) return { state: 'open', threadId: may.threadId, handle: other.handle };
  if (may.reason === 'blocked') return { state: 'no', reason: 'blocked', handle: other.handle }; // his own block
  // what the two already have comes before any other "no", so a block changes nothing he can see here
  const had = (await getPool('operational').query(
    `SELECT (SELECT t.id FROM operational.dm_threads t WHERE t.a_id = LEAST($1::uuid, $2::uuid) AND t.b_id = GREATEST($1::uuid, $2::uuid)) AS thread,
            (SELECT r.id FROM operational.talk_requests r WHERE r.from_id = $2 AND r.to_id = $1 AND ${MASKED} AND ${REACHABLE}) AS theirs,
            (SELECT r.id FROM operational.talk_requests r WHERE r.from_id = $1 AND r.to_id = $2 AND ${MASKED}) AS mine,
            EXISTS (SELECT 1 FROM operational.talk_requests r WHERE r.from_id = $1 AND r.to_id = $2 AND r.asked_at > now() - make_interval(days => $3)) AS lately`, [meId, other.id, A.againAfterDays])).rows[0];
  if (had.thread) return { state: 'open', threadId: had.thread, handle: other.handle };
  if (had.theirs) return { state: 'asked_you', requestId: had.theirs, handle: other.handle };
  if (had.mine) return { state: 'asked', requestId: had.mine, handle: other.handle };
  if (had.lately) return { state: 'no', reason: 'later', handle: other.handle }; // however the last one ended, taken back too
  if (may.reason !== 'ask_first') return { state: 'no', reason: may.reason, ...(may.reason === 'not_found' ? {} : { handle: other.handle }) };
  return { state: 'may_ask', met: (await metKind(meId, other.id)) ?? 'fireside', handle: other.handle };
}

type Asked = { ok: true; state: 'asked'; requestId: string } | { ok: true; state: 'open'; threadId: string } | { ok: false; reason: string };
export async function ask(meId: string, handle: string, note: string): Promise<Asked> {
  const line = note.replace(/[\s\u0000-\u001f\u007f]+/g, ' ').trim();
  if (line.length > A.maxNote) return { ok: false, reason: 'too_long' };
  const other = await account('handle', handle);
  if (!other) return { ok: false, reason: 'not_found' };
  await sweepTalk(meId);
  const settled = (st: Standing): Asked | null =>
    st.state === 'asked' ? { ok: true, state: 'asked', requestId: st.requestId }
      : st.state === 'asked_you' ? { ok: false, reason: 'asked_you' } // he answers that one instead: a yes is always a tap on Yes
      : st.state === 'open' ? (st.threadId ? { ok: true, state: 'open', threadId: st.threadId } : { ok: false, reason: 'no_request_needed' })
      : st.state === 'no' ? { ok: false, reason: st.reason } : null;
  const now = settled(await standing(meId, handle));
  if (now) return now;
  // counted and written in one turn per man, so many taps at once can't pass the daily number; one live request per pair,
  // whichever way round, so two men asking each other at the same moment leave one
  const r = await inTx(async (q) => {
    await q.query(`SELECT pg_advisory_xact_lock(hashtext('talk'), hashtext($1))`, [meId]);
    const today = (await q.query(`SELECT count(*)::int AS n FROM operational.talk_requests WHERE from_id = $1 AND asked_at > now() - interval '1 day'`, [meId])).rows[0].n;
    return today >= A.perDay ? null : (await q.query(`INSERT INTO operational.talk_requests (from_id, to_id, note) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id`, [meId, other.id, line || null]));
  });
  if (!r) return { ok: false, reason: 'rate_limited' };
  if (!r.rowCount) return settled(await standing(meId, handle)) ?? { ok: false, reason: 'closed' };
  const requestId = r.rows[0].id as string;
  await auditEvent(meId, 'talk.asked', { requestId }); // ids only, never the line
  await notify(other.id, 'Mentions', lines.talkAsked((await account('id', meId))?.handle ?? 'A brother'), requestId, 'talk_ask', meId);
  return { ok: true, state: 'asked', requestId };
}

export type TalkRequest = { id: string; handle: string; mine: boolean; state: 'waiting' | 'yes' | 'open' | 'not_now' | 'closed' | 'withdrawn'; note: string | null; met: Met | null; at: string; threadId: string | null };

/** One request, for the two men in it. To the man who asked, "Not now" and a block both still read "waiting"; `not_now` is only
 *  ever told to the man who said it. A yes stays a yes. */
export async function request(meId: string, id: string): Promise<TalkRequest | null> {
  if (!UUID.test(id)) return null;
  const op = getPool('operational');
  const r = (await op.query(
    `SELECT r.id, a.handle, r.from_id, r.to_id, r.from_id = $1 AS mine, r.note, r.status, r.asked_at AS at, (${MASKED}) AS live, (${REACHABLE}) AS reachable, t.id AS "threadId"
       FROM operational.talk_requests r JOIN operational.accounts a ON a.id = CASE WHEN r.from_id = $1 THEN r.to_id ELSE r.from_id END
       LEFT JOIN operational.dm_threads t ON t.a_id = LEAST(r.from_id, r.to_id) AND t.b_id = GREATEST(r.from_id, r.to_id)
      WHERE r.id = $2 AND $1 IN (r.from_id, r.to_id)`, [meId, id])).rows[0];
  if (!r) return null;
  if (!r.mine) await op.query(`UPDATE operational.notifications SET read_at = now() WHERE account_id = $1 AND why = 'talk_ask' AND ref = $2 AND read_at IS NULL`, [meId, id]);
  const state = r.threadId ? (r.status === 'yes' ? 'yes' : 'open') : r.mine ? (r.status === 'withdrawn' ? 'withdrawn' : r.live ? 'waiting' : 'closed')
    : r.live && r.reachable ? (r.status as 'waiting' | 'not_now') : 'closed';
  const live = state === 'waiting' || state === 'not_now';
  return { id: r.id, handle: r.handle, mine: r.mine, state, note: live ? r.note : null, at: r.at, met: live && !r.mine ? await metKind(r.from_id, r.to_id) : null, threadId: r.threadId ?? null };
}

/** The waiting ones, for the top of his inbox: asked of him first, then his own. */
export async function requests(meId: string): Promise<{ id: string; handle: string; mine: boolean; at: string }[]> {
  await sweepTalk(meId);
  return (await getPool('operational').query(
    `SELECT r.id, a.handle, r.from_id = $1 AS mine, r.asked_at AS at FROM operational.talk_requests r JOIN operational.accounts a ON a.id = CASE WHEN r.from_id = $1 THEN r.to_id ELSE r.from_id END
      WHERE ((r.from_id = $1 AND ${MASKED}) OR (r.to_id = $1 AND ${WAITING} AND ${REACHABLE}))
        AND NOT EXISTS (SELECT 1 FROM operational.dm_threads t WHERE t.a_id = LEAST(r.from_id, r.to_id) AND t.b_id = GREATEST(r.from_id, r.to_id))
      ORDER BY (r.from_id = $1), r.asked_at DESC LIMIT 50`, [meId])).rows;
}

/** Yes or Not now, by the man who was asked (a Not now may still become a yes); Withdraw, by the man who asked, which works
 *  the same whatever the other man did. */
export async function answer(meId: string, id: string, say: 'yes' | 'not_now' | 'withdrawn'): Promise<{ ok: true; threadId?: string } | { ok: false; reason: string }> {
  if (!UUID.test(id)) return { ok: false, reason: 'not_found' };
  const side = say === 'withdrawn' ? 'from_id' : 'to_id';
  const done = await inTx(async (q) => {
    const r = (await q.query(`SELECT r.from_id, r.to_id, r.note, r.asked_at, r.status, (${MASKED}) AS live, (${REACHABLE}) AS reachable FROM operational.talk_requests r WHERE r.id = $1 AND r.${side} = $2 FOR UPDATE OF r`, [id, meId])).rows[0];
    if (!r) return { ok: false as const, reason: 'not_found' };
    const thread = async () => (await q.query(`SELECT id FROM operational.dm_threads WHERE a_id = LEAST($1::uuid, $2::uuid) AND b_id = GREATEST($1::uuid, $2::uuid)`, [r.from_id, r.to_id])).rows[0]?.id as string | undefined;
    if (r.status === say) return { ok: true as const, threadId: say === 'yes' ? await thread() : undefined }; // the same tap again after a lost answer
    if (!r.live || (say === 'yes' && !r.reachable)) return { ok: false as const, reason: 'closed' };
    await q.query(`UPDATE operational.talk_requests SET status = $2, ended_at = now(), note = CASE WHEN $2 = 'not_now' THEN note END WHERE id = $1`, [id, say]);
    await q.query(`DELETE FROM operational.notifications WHERE account_id = $1 AND why = 'talk_ask' AND ref = $2`, [r.to_id, id]); // answered or taken back: the line has done its work
    if (say !== 'yes') return { ok: true as const };
    const t = (await q.query(
      `INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1)
       ON CONFLICT (a_id, b_id) DO UPDATE SET last_at = now() RETURNING id`, [r.from_id, r.to_id])).rows[0].id as string;
    if (r.note) await q.query(`INSERT INTO operational.dm_messages (thread_id, sender_id, body, created_at, read_at, delivered_at, read_shown)
       VALUES ($1, $2, $3, $4, now(), now(), NOT EXISTS (SELECT 1 FROM operational.message_settings WHERE account_id IN ($2, $5) AND NOT read_receipts))`, [t, r.from_id, r.note, r.asked_at, r.to_id]); // he read it on the request
    return { ok: true as const, threadId: t, tell: r.from_id as string };
  });
  if (!done.ok) return done;
  if ('tell' in done && done.tell) {
    await auditEvent(meId, 'dm.thread_opened', { threadId: done.threadId, requestId: id });
    const me = await account('id', meId);
    void notify(done.tell, 'Mentions', lines.talkYes(me?.handle ?? 'A brother'), done.threadId ?? null, 'talk_yes'); // also from a man he muted since: it answers his own ask
  }
  return done.threadId ? { ok: true, threadId: done.threadId } : { ok: true };
}

/** s23: his own side of it, in the same words as the page, so a copy can't show a block or a "Not now". */
export async function talkExport(accountId: string) {
  return (await getPool('operational').query(
    `SELECT CASE WHEN r.from_id = $1 THEN 'you asked' ELSE 'asked you' END AS direction, a.handle AS "otherMan",
            CASE WHEN r.status = 'yes' THEN 'yes' WHEN r.from_id = $1 THEN CASE WHEN r.status = 'withdrawn' THEN 'withdrawn' WHEN ${MASKED} THEN 'waiting' ELSE 'closed' END
                 WHEN r.status = 'not_now' THEN 'you said not now' WHEN ${WAITING} AND ${REACHABLE} THEN 'waiting' ELSE 'closed' END AS status,
            CASE WHEN r.from_id = $1 OR (${WAITING} AND ${REACHABLE}) THEN r.note END AS note, r.asked_at AS at
       FROM operational.talk_requests r JOIN operational.accounts a ON a.id = CASE WHEN r.from_id = $1 THEN r.to_id ELSE r.from_id END
      WHERE $1 IN (r.from_id, r.to_id) ORDER BY r.asked_at`, [accountId])).rows;
}
