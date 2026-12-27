/**
 * N15 to N18, HP-16 to HP-18 — his Net: up to five men he chose, each of whom said yes. Only his own button calls it.
 * It is not the crisis path: nothing here raises, reads or changes a request for help, and the numbers never depend on it.
 */
import cfg from '../../../config/net.v0.json';
import { getPool } from './db';
import { decryptField, encryptField } from './crypto';
import { account } from './dm';
import { inTx } from './one-turn';
import { lines, notify } from './notifications';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const op = () => getPool('operational');
const NOT_BLOCKED = `NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = n.owner_id AND b.blocked_id = n.member_id) OR (b.blocker_id = n.member_id AND b.blocked_id = n.owner_id))`;
const TODAY = `(date_trunc('day', now() AT TIME ZONE 'Africa/Johannesburg') AT TIME ZONE 'Africa/Johannesburg')`;

/** Open only when it is switched on and every limit has been decided. */
export const netOpen = (): boolean => cfg.on && [cfg.invitesPerDay, cfg.callsPerDay, cfg.alertsPerMemberPerWeek].every((n) => typeof n === 'number');

export type Mine = { members: { handle: string; state: 'in' | 'not_yet' }[]; asks: { handle: string }[]; nets: { handle: string }[] };
/** A no reads as "not yet": the man who asked learns only a yes. */
export async function mine(me: string): Promise<Mine> {
  const rows = (await op().query(
    `SELECT a.handle, n.owner_id = $1 AS own, n.status FROM operational.net_members n
       JOIN operational.accounts a ON a.id = CASE WHEN n.owner_id = $1 THEN n.member_id ELSE n.owner_id END AND a.deletion_requested_at IS NULL
      WHERE $1 IN (n.owner_id, n.member_id) AND NOT n.hidden AND ${NOT_BLOCKED} ORDER BY n.asked_at, a.handle`, [me])).rows as { handle: string; own: boolean; status: string }[];
  const his = rows.filter((r) => !r.own);
  return {
    members: rows.filter((r) => r.own).map((r) => ({ handle: r.handle, state: r.status === 'yes' ? 'in' : 'not_yet' })),
    asks: his.filter((r) => r.status === 'asked').map(({ handle }) => ({ handle })), nets: his.filter((r) => r.status === 'yes').map(({ handle }) => ({ handle }))
  };
}

export async function invite(me: string, handle: string): Promise<{ ok: true } | { ok: false; reason: 'closed' | 'not_found' | 'full' | 'limit' | 'already' }> {
  if (!netOpen()) return { ok: false, reason: 'closed' };
  const him = await account('handle', handle.trim());
  // one answer for no such man, himself, staff, and a block either way: it never says which
  if (!him || him.id === me || him.deleted || him.role !== 'member') return { ok: false, reason: 'not_found' };
  if ((await op().query(`SELECT 1 FROM operational.dm_blocks WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)`, [me, him.id])).rowCount) return { ok: false, reason: 'not_found' };
  const r = await inTx(async (tx) => {
    await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['net:' + me]);
    const row = (await tx.query(`SELECT hidden FROM operational.net_members WHERE owner_id = $1 AND member_id = $2`, [me, him.id])).rows[0];
    if (row && !row.hidden) return 'already' as const;
    const n = (await tx.query(`SELECT count(*) FILTER (WHERE NOT hidden)::int AS shown, count(*) FILTER (WHERE asked_at > now() - interval '1 day')::int AS today FROM operational.net_members WHERE owner_id = $1`, [me])).rows[0];
    if (n.shown >= cfg.max) return 'full' as const;
    // asked before, and taken back: it is shown again, and he is not told a second time
    if (row) { await tx.query(`UPDATE operational.net_members SET hidden = false, taken_back_at = NULL WHERE owner_id = $1 AND member_id = $2`, [me, him.id]); return 'again' as const; }
    if (n.today >= (cfg.invitesPerDay as unknown as number)) return 'limit' as const;
    await tx.query(`INSERT INTO operational.net_members (owner_id, member_id) VALUES ($1, $2)`, [me, him.id]);
    return 'asked' as const;
  });
  if (r === 'asked') await notify(him.id, 'System', lines.netAsk(), null, 'net_ask', me);
  return r === 'asked' || r === 'again' ? { ok: true } : { ok: false, reason: r };
}

export async function answer(me: string, ownerHandle: string, yes: boolean): Promise<boolean> {
  const o = await account('handle', ownerHandle);
  if (!o || (yes && !netOpen())) return false;
  const done = (await op().query(`UPDATE operational.net_members n SET status = $3, answered_at = now() WHERE owner_id = $1 AND member_id = $2 AND status = 'asked' AND NOT hidden AND ${NOT_BLOCKED}`, [o.id, me, yes ? 'yes' : 'no'])).rowCount === 1;
  if (done && yes) await notify(o.id, 'System', lines.netYes(), null, 'net_yes', me);
  return done;
}
/** Nobody is told, either way. */
export async function remove(me: string, memberHandle: string): Promise<boolean> {
  const m = await account('handle', memberHandle);
  if (!m) return false;
  if ((await op().query(`DELETE FROM operational.net_members WHERE owner_id = $1 AND member_id = $2 AND status = 'yes'`, [me, m.id])).rowCount) return true;
  return (await op().query(`UPDATE operational.net_members SET hidden = true, taken_back_at = now() WHERE owner_id = $1 AND member_id = $2 AND NOT hidden`, [me, m.id])).rowCount === 1;
}
export async function leave(me: string, ownerHandle: string): Promise<boolean> {
  const o = await account('handle', ownerHandle);
  return Boolean(o && (await op().query(`DELETE FROM operational.net_members WHERE owner_id = $1 AND member_id = $2 AND status = 'yes'`, [o.id, me])).rowCount);
}

type Called = { ok: true; to: number } | { ok: false; reason: 'closed' | 'empty' | 'limit' | 'nobody_now' };
/** `to`: how many of them it reached. Never that anybody has read it. */
export async function callNet(me: string, line: string, clientRef: string): Promise<Called> {
  if (!netOpen()) return { ok: false, reason: 'closed' };
  const words = line.replace(/\u0000/g, '').trim().slice(0, cfg.maxLine);
  const r = await inTx(async (tx): Promise<Called & { id?: string; who?: string[] }> => {
    await tx.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', ['net:' + me]);
    const same = (await tx.query(`SELECT (SELECT count(*)::int FROM operational.net_call_to t WHERE t.call_id = c.id) AS n FROM operational.net_calls c WHERE owner_id = $1 AND client_ref = $2`, [me, clientRef])).rows[0];
    if (same) return { ok: true, to: same.n };
    const all = (await tx.query(
      `SELECT n.member_id AS id, (SELECT count(*)::int FROM operational.net_call_to t WHERE t.member_id = n.member_id AND t.at > now() - interval '7 days') AS week
         FROM operational.net_members n JOIN operational.accounts a ON a.id = n.member_id AND a.deletion_requested_at IS NULL WHERE n.owner_id = $1 AND n.status = 'yes' AND ${NOT_BLOCKED}`, [me])).rows as { id: string; week: number }[];
    if (!all.length) return { ok: false, reason: 'empty' };
    if ((await tx.query(`SELECT count(*)::int AS n FROM operational.net_calls WHERE owner_id = $1 AND at > now() - interval '1 day'`, [me])).rows[0].n >= (cfg.callsPerDay as unknown as number)) return { ok: false, reason: 'limit' };
    const who = all.filter((m) => m.week < (cfg.alertsPerMemberPerWeek as unknown as number)).map((m) => m.id);
    if (!who.length) return { ok: false, reason: 'nobody_now' };
    const id = (await tx.query(`INSERT INTO operational.net_calls (owner_id, client_ref, line_enc) VALUES ($1, $2, $3) RETURNING id`, [me, clientRef, words ? encryptField(words) : null])).rows[0].id as string;
    await tx.query(`INSERT INTO operational.net_call_to (call_id, member_id) SELECT $1, unnest($2::uuid[])`, [id, who]);
    return { ok: true, to: who.length, id, who };
  });
  if (r.ok && r.who) await Promise.all(r.who.map((w) => notify(w, 'System', lines.netCall(), r.id as string, 'net_call')));
  return r.ok ? { ok: true, to: r.to } : r;
}
/** What a member sees, while both are still in it. No history of earlier calls. */
export async function incoming(me: string, callId: string): Promise<{ from: string; line: string | null; at: Date; back: boolean } | null> {
  if (!UUID.test(callId)) return null;
  const r = (await op().query(
    `SELECT a.handle, c.line_enc, c.at, t.stepped_back FROM operational.net_call_to t JOIN operational.net_calls c ON c.id = t.call_id JOIN operational.accounts a ON a.id = c.owner_id AND a.deletion_requested_at IS NULL
       JOIN operational.net_members n ON n.owner_id = c.owner_id AND n.member_id = t.member_id AND n.status = 'yes' AND ${NOT_BLOCKED} WHERE t.call_id = $1 AND t.member_id = $2`, [callId, me])).rows[0];
  return r ? { from: r.handle, line: r.line_enc ? decryptField(r.line_enc) : null, at: r.at, back: r.stepped_back } : null;
}
/** "I can't right now": kept for him only. The man who called is not told. */
export const stepBack = async (me: string, callId: string): Promise<void> => {
  if (UUID.test(callId)) await op().query(`UPDATE operational.net_call_to SET stepped_back = true WHERE call_id = $1 AND member_id = $2`, [callId, me]);
};
/** How many are in it, and the last call to ask about: from the next day, once. */
export async function callPage(me: string): Promise<{ members: number; ask: string | null }> {
  const r = (await op().query(`SELECT id, helped, at < ${TODAY} AS earlier FROM operational.net_calls WHERE owner_id = $1 ORDER BY at DESC LIMIT 1`, [me])).rows[0];
  return { members: (await mine(me)).members.filter((m) => m.state === 'in').length, ask: r && !r.helped && r.earlier ? r.id : null };
}
export type Helped = 'yes' | 'a_bit' | 'not_really' | 'skipped';
export const didHelp = async (me: string, callId: string, how: Helped): Promise<boolean> =>
  UUID.test(callId) && (await op().query(`UPDATE operational.net_calls SET helped = $3 WHERE id = $1 AND owner_id = $2 AND helped IS NULL`, [callId, me, how])).rowCount === 1;

/** s23: his Net, the Nets he is in, his calls with his own words, and when others called him (their words are theirs). */
export async function netExport(me: string) {
  const calls = (await op().query(`SELECT at, line_enc, helped FROM operational.net_calls WHERE owner_id = $1 ORDER BY at`, [me])).rows;
  const called = (await op().query(`SELECT at, stepped_back AS "youSaidNotNow" FROM operational.net_call_to WHERE member_id = $1 ORDER BY at`, [me])).rows;
  const old = (await op().query(
    `SELECT a.handle, n.owner_id = $1 AS own, n.asked_at AS "askedAt", n.answered_at AS "answeredAt" FROM operational.net_members n
       JOIN operational.accounts a ON a.id = CASE WHEN n.owner_id = $1 THEN n.member_id ELSE n.owner_id END
      WHERE (n.owner_id = $1 AND n.taken_back_at IS NOT NULL) OR (n.member_id = $1 AND n.status = 'no') ORDER BY n.asked_at, a.handle`, [me])).rows;
  // the one he took back may have said no: that is the other man's, and is not told. One that a block hid is not listed: he did not take it back
  const youTookBack = old.filter((r) => r.own).map(({ handle, askedAt }) => ({ handle, askedAt })), youSaidNo = old.filter((r) => !r.own).map(({ handle, askedAt, answeredAt }) => ({ handle, askedAt, answeredAt }));
  return { ...(await mine(me)), youTookBack, youSaidNo, calls: calls.map((r) => ({ at: r.at, line: r.line_enc ? decryptField(r.line_enc) : null, didItHelp: r.helped })), callsToYou: called };
}
