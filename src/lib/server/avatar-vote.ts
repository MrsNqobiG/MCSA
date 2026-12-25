import cfg from '../../../config/avatar-vote.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { lines, notify } from './notifications';
import { notBlocked, notMuted } from './post-access';

/**
 * F199 (ON-21, ON-22, ON-23) — he asks the brothers for a new avatar; three different men say yes within 7 days (operator, 25 Dec 2026).
 * There is no "no", he never sees who said yes or how many, and a yes earns nobody anything. Blocks and mutes work as in the feed.
 * A yes stays his until he can use it: making a picture is not available (cfg.canMakeOne), and every page says so.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const OPEN = `k.ended_at IS NULL AND k.passed_at IS NULL AND k.closes_at > now()`;
const MEMBER = `a.role = 'member' AND a.deletion_requested_at IS NULL`;

export type MyAsk = { state: 'none' | 'open' | 'yes' | 'not_this_time'; closesAt: string | null; yesNeeded: number; days: number; canMakeOne: boolean };
export async function myAsk(accountId: string): Promise<MyAsk> {
  const k = (await getPool('operational').query(
    `SELECT closes_at, passed_at, closes_at <= now() AS over FROM operational.avatar_asks WHERE account_id = $1 ORDER BY asked_at DESC LIMIT 1`, [accountId])).rows[0];
  const state = !k ? 'none' : k.passed_at ? 'yes' : k.over ? 'not_this_time' : 'open';
  return { state, closesAt: state === 'open' ? k.closes_at.toISOString() : null, yesNeeded: cfg.yesNeeded, days: cfg.days, canMakeOne: cfg.canMakeOne };
}

export async function ask(accountId: string): Promise<{ ok: true } | { ok: false; reason: 'already' | 'forbidden' }> {
  const op = getPool('operational');
  await op.query(`UPDATE operational.avatar_asks SET ended_at = now() WHERE account_id = $1 AND ended_at IS NULL AND passed_at IS NULL AND closes_at <= now()`, [accountId]); // one whose days ran out makes room
  const r = await op.query(
    `INSERT INTO operational.avatar_asks (account_id, closes_at) SELECT a.id, now() + make_interval(days => $2) FROM operational.accounts a WHERE a.id = $1 AND ${MEMBER} ON CONFLICT DO NOTHING RETURNING id`, [accountId, cfg.days]);
  if (!r.rowCount) return { ok: false, reason: (await myAsk(accountId)).state === 'none' ? 'forbidden' : 'already' };
  await auditEvent(accountId, 'avatar.asked', {});
  return { ok: true };
}
/** He takes it back while it is open. The yeses go with it: a new ask starts again. */
export async function takeBack(accountId: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  const r = await getPool('operational').query(`DELETE FROM operational.avatar_asks k WHERE k.account_id = $1 AND ${OPEN}`, [accountId]);
  if (!r.rowCount) return { ok: false, reason: 'not_found' };
  await auditEvent(accountId, 'avatar.ask_taken_back', {});
  return { ok: true };
}

export type AskCard = { id: string; handle: string; avatarRecipe: Record<string, number>; saidYes: boolean };
const SEEN = `${OPEN} AND ${MEMBER} AND k.account_id <> $1 AND ${notBlocked('$1', 'k.account_id')}`;
/** The open ones he may answer, the one closing soonest first. No count, and no order of merit. */
export async function openAsks(accountId: string, after?: string): Promise<{ asks: AskCard[]; more: boolean }> {
  const { rows } = await getPool('operational').query(
    `SELECT k.id, a.handle, p.avatar_recipe, EXISTS (SELECT 1 FROM operational.avatar_yes y WHERE y.ask_id = k.id AND y.account_id = $1) AS said_yes
       FROM operational.avatar_asks k JOIN operational.accounts a ON a.id = k.account_id LEFT JOIN operational.profiles p ON p.account_id = a.id
      WHERE ${SEEN} AND ${notMuted('$1', 'k.account_id')}
        AND ($2::uuid IS NULL OR (k.closes_at, k.id) > (SELECT x.closes_at, x.id FROM operational.avatar_asks x WHERE x.id = $2::uuid))
      ORDER BY k.closes_at, k.id LIMIT 21`, [accountId, after && UUID.test(after) ? after : null]);
  return { asks: rows.slice(0, 20).map((r) => ({ id: r.id, handle: r.handle, avatarRecipe: r.avatar_recipe ?? {}, saidYes: r.said_yes })), more: rows.length > 20 };
}

/** One man, one yes. The ask is held while it is counted, so the third yes passes it once, however close together they come. */
export async function sayYes(accountId: string, askId: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'forbidden' }> {
  if (!UUID.test(askId)) return { ok: false, reason: 'not_found' };
  const client = await getPool('operational').connect();
  let man = '';
  try {
    await client.query('BEGIN');
    const me = (await client.query(`SELECT 1 FROM operational.accounts a WHERE a.id = $1 AND ${MEMBER}`, [accountId])).rowCount;
    if (!me) { await client.query('ROLLBACK'); return { ok: false, reason: 'forbidden' }; }
    const k = (await client.query(`SELECT k.account_id FROM operational.avatar_asks k JOIN operational.accounts a ON a.id = k.account_id WHERE k.id = $2 AND ${SEEN} FOR UPDATE OF k`, [accountId, askId])).rows[0];
    if (!k) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    await client.query(`INSERT INTO operational.avatar_yes (ask_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [askId, accountId]);
    const passed = await client.query(
      `UPDATE operational.avatar_asks SET passed_at = now() WHERE id = $1 AND passed_at IS NULL AND (SELECT count(*) FROM operational.avatar_yes WHERE ask_id = $1) >= $2`, [askId, cfg.yesNeeded]);
    if (passed.rowCount) man = k.account_id;
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  if (man) void notify(man, 'System', lines.avatarYes(), askId, 'avatar_vote'); // never who
  return { ok: true };
}

/** Hourly: the ones whose days ran out are closed, and he is told once, warmly. */
export async function endAsks(): Promise<number> {
  const { rows } = await getPool('operational').query(
    `UPDATE operational.avatar_asks SET ended_at = now() WHERE ended_at IS NULL AND passed_at IS NULL AND closes_at <= now() RETURNING id, account_id`);
  for (const r of rows) await notify(r.account_id, 'System', lines.avatarNotNow(), r.id, 'avatar_vote');
  return rows.length;
}
