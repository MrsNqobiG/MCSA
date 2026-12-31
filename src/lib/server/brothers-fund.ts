import { randomUUID } from 'node:crypto';
import cfg from '../../../config/better-man-more.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { canSeal, goneForGood, mustOpen, openOrLost, openOrSay, seal, wouldOpen } from './crypto';
import { notify, lines } from './notifications';
import { recordStaffRead } from './staff-read';
import { whoCanIThank } from './shoutouts';

/**
 * F15 — the brother's fund (BM-45, BM-46, AD-17; operator 24 and 29 Oct). Sponsors pay in; a PERSON decides every request.
 * Only an admin sees who asked, who was named and by whom. A man who was named hears only of a yes, and never that anyone
 * named him; the man who named him is told only that staff have looked. OPERATIONAL store; what he and the admin write is encrypted.
 */
const rules = cfg.brothersFund;
export type FundFor = 'ticket' | 'course';
type Money = { query(q: string, v?: unknown[]): Promise<{ rows: { rand: number }[] }> };
const balance = async (c: Money = getPool('operational')) => (await c.query('SELECT coalesce(sum(rand), 0)::int AS rand FROM operational.fund_money')).rows[0].rand;

/** He sees whether there is money, never how much. */
export const fundHasMoney = async () => (await balance()) > 0;
/** The brothers he may name: his crew mates and his grootman or the man he walks with, as for a shoutout. */
export const whoCanIName = async (accountId: string) => (await whoCanIThank(accountId)).people;

/** One at a time under this name, in one transaction. */
async function inTurn<T>(name: string, work: (c: import('pg').PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [name]);
    const out = await work(client);
    await client.query('COMMIT');
    return out;
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
}
/** Money in, a correction, and every yes wait for each other, so the balance never goes below zero. */
const withMoney = <T>(work: (c: import('pg').PoolClient, have: number) => Promise<T>) => inTurn('brothers-fund', async (c) => work(c, await balance(c)));

export async function askFund(me: string, a: { what: FundFor; note: string; brother?: string }): Promise<{ ok: true } | { ok: false; reason: 'empty_fund' | 'not_allowed' | 'already_asked' | 'too_many' }> {
  if (!(await fundHasMoney())) return { ok: false, reason: 'empty_fund' };
  let nominee: string | null = null;
  if (a.brother !== undefined) {
    if (!(await whoCanIName(me)).includes(a.brother)) return { ok: false, reason: 'not_allowed' };
    nominee = (await getPool('operational').query('SELECT id FROM operational.accounts WHERE handle = $1', [a.brother])).rows[0]?.id ?? null;
    if (!nominee) return { ok: false, reason: 'not_allowed' };
  }
  const note = a.note.trim();
  const id = await inTurn('fund-ask:' + me, async (c) => {
    if (nominee) {
      const waiting = (await c.query('SELECT nominee_id FROM operational.fund_requests WHERE asker_id = $1 AND nominee_id IS NOT NULL AND outcome IS NULL', [me])).rows;
      if (waiting.some((r) => r.nominee_id === nominee)) return null;
      if (waiting.length >= rules.maxNamed) return 'too_many' as const;
    }
    const newId = randomUUID(); // chosen here so his note is sealed to this row
    const { rows } = await c.query(
      `INSERT INTO operational.fund_requests (id, asker_id, nominee_id, what, note_enc) VALUES ($5, $1, $2, $3, $4)
       ON CONFLICT (asker_id, COALESCE(nominee_id, asker_id)) WHERE outcome IS NULL DO NOTHING RETURNING id`, [me, nominee, a.what, note ? seal('fund.request.note', newId, note) : null, newId]);
    return (rows[0] ?? null) as { id: string } | null;
  });
  if (id === null) return { ok: false, reason: 'already_asked' };
  if (id === 'too_many') return { ok: false, reason: id };
  await auditEvent(me, 'fund.asked', { requestId: id.id }); // never whom he named, never the note
  return { ok: true };
}

/** His own requests, the brothers he named (never how it ended), and a yes he got because a brother named him (never who). */
export async function myFund(me: string) {
  const { rows } = await getPool('operational').query(
    `SELECT r.id, r.asker_id = $1 AS mine, n.handle AS named, r.what, r.outcome, r.note_enc, r.answer_enc, r.captured_at FROM operational.fund_requests r LEFT JOIN operational.accounts n ON n.id = r.nominee_id
      WHERE r.asker_id = $1 OR (r.nominee_id = $1 AND r.outcome = 'funded') ORDER BY r.captured_at DESC LIMIT 50`, [me]);
  // L942: nobody can answer a note that does not open, so he is told, and whether it still may. Not counted: this page asks at every view
  const lost = (r: { id: string; mine: boolean; outcome: string | null; note_enc: Buffer | null }) => {
    const note = r.mine && !r.outcome ? r.note_enc : null;
    return { lost: !!note && !wouldOpen('fund.request.note', r.id, note), forGood: !!note && goneForGood('fund.request.note', r.id, note) };
  };
  return {
    asks: rows.filter((r) => !(r.mine && r.named)).map((r) => ({ id: r.mine ? (r.id as string) : null, what: r.what as FundFor, outcome: r.outcome as 'funded' | 'declined' | null, answer: r.answer_enc ? openOrSay('fund.request.answer', r.id, r.answer_enc) : null, open: r.mine && !r.outcome, ...lost(r) })),
    named: rows.filter((r) => r.mine && r.named).map((r) => ({ id: r.id as string, what: r.what as FundFor, brother: r.named as string, open: !r.outcome, ...lost(r) }))
  };
}

/** He changes his mind before a person has decided: the request is deleted. */
export async function takeBackFund(me: string, id: string): Promise<boolean> {
  const r = await getPool('operational').query('DELETE FROM operational.fund_requests WHERE id = $1 AND asker_id = $2 AND outcome IS NULL', [id, me]);
  if (r.rowCount) await auditEvent(me, 'fund.taken_back', { requestId: id });
  return !!r.rowCount;
}

/** Requests a person can still answer: not those of, or about, a man whose account is on its way out. */
const WAITING = `JOIN operational.accounts a ON a.id = r.asker_id LEFT JOIN operational.accounts n ON n.id = r.nominee_id
      WHERE r.outcome IS NULL AND a.deletion_requested_at IS NULL AND n.deletion_requested_at IS NULL`;
export const fundWaiting = async () => (await getPool('operational').query(`SELECT count(*)::int AS n FROM operational.fund_requests r ${WAITING}`)).rows[0].n as number;

/** L942: marked when they do not open, so the page offers no "yes" to words nobody read. */
function words(r: { id: string; note_enc: Buffer | null }): { note: string | null; lost: boolean } {
  const n = r.note_enc ? openOrLost('fund.request.note', r.id, r.note_enc) : null;
  return { note: n?.text ?? null, lost: n?.lost ?? false };
}
/** AD-17. Oldest first. Each asker sees in his own log that staff read it; naming a brother is not shown to the brother. */
export async function fundDesk(admin: { accountId: string; role: string }) {
  const { rows } = await getPool('operational').query(
    `SELECT r.id, r.asker_id, a.handle, n.handle AS named, r.what, r.note_enc, r.captured_at FROM operational.fund_requests r
       ${WAITING} ORDER BY r.captured_at LIMIT 100`);
  const requests = rows.map((r) => ({ id: r.id as string, from: r.handle as string, named: r.named as string | null, what: r.what as FundFor, ...words(r), at: (r.captured_at as Date).toISOString() }));
  for (const lost of [false, true]) await recordStaffRead(admin, rows.filter((_, i) => requests[i].lost === lost).map((r) => r.asker_id), lost ? 'fund_request_lost' : 'fund_request');
  const entries = (await getPool('operational').query('SELECT rand, captured_at FROM operational.fund_money ORDER BY captured_at DESC LIMIT 10')).rows;
  return { balance: await balance(), entries: entries.map((e) => ({ rand: e.rand as number, at: (e.captured_at as Date).toISOString() })), requests };
}

/** A sponsor's money in, or a correction out. `ref` is the page's own: the same entry sent twice counts once. */
export async function enterMoney(admin: string, rand: number, ref: string): Promise<{ ok: true; balance: number } | { ok: false; reason: 'below_zero' } | { ok: false; reason: 'already'; rand: number }> {
  const r = await withMoney(async (c, have) => {
    const before = (await c.query('SELECT rand FROM operational.fund_money WHERE client_ref = $1', [ref])).rows[0];
    if (before) return before.rand === rand ? { ok: true as const, balance: have, again: true } : { ok: false as const, reason: 'already' as const, rand: before.rand as number };
    if (have + rand < 0) return { ok: false as const, reason: 'below_zero' as const };
    await c.query('INSERT INTO operational.fund_money (rand, entered_by, client_ref) VALUES ($1, $2, $3)', [rand, admin, ref]);
    return { ok: true as const, balance: have + rand, again: false };
  });
  if (!r.ok) return r;
  if (!r.again) await auditEvent(admin, 'fund.money', { rand });
  return { ok: true, balance: r.balance };
}

/** One answer only, by a person; a yes takes its cost from the balance in the same step. */
export async function decideFund(admin: string, id: string, d: { outcome: 'funded'; rand: number; answer: string } | { outcome: 'declined'; answer: string }): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'not_enough' | 'needs_words' | 'no_key' }> {
  const res = await withMoney(async (c, have) => {
    const cost = d.outcome === 'funded' ? d.rand : 0;
    if (cost > have) return 'not_enough' as const;
    const about = (await c.query('SELECT id, note_enc, nominee_id FROM operational.fund_requests WHERE id = $1 AND outcome IS NULL', [id])).rows[0];
    if (!about) return 'not_found' as const;
    // no money moves on words nobody could read. A no to him tells him to ask again; a no about a man he named reaches nobody, so
    // it would only look like an answer to him: that one stays his to take back (myFund tells him)
    if (about.note_enc && (d.outcome === 'funded' || about.nominee_id)) mustOpen('fund.request.note', about.id, about.note_enc);
    const heard = d.outcome === 'funded' || !about.nominee_id; // nobody hears of a no to a man who was named: no words are asked for or kept
    if (heard && !d.answer.trim()) return 'needs_words' as const;
    if (heard && !canSeal()) return 'no_key' as const; // L942: certain that nothing was saved, and that trying again can't help
    const r = (await c.query(
      `UPDATE operational.fund_requests SET outcome = $2, answer_enc = $3, decided_by = $4, decided_at = now()
        WHERE id = $1 AND outcome IS NULL RETURNING asker_id, nominee_id`, [id, d.outcome, heard ? seal('fund.request.answer', id.toLowerCase(), d.answer) : null, admin])).rows[0];
    if (!r) return 'not_found' as const;
    if (cost) await c.query('INSERT INTO operational.fund_money (rand, entered_by) VALUES ($1, $2)', [-cost, admin]);
    return r as { asker_id: string; nominee_id: string | null };
  });
  if (typeof res === 'string') return { ok: false, reason: res };
  await auditEvent(admin, 'fund.decided', { requestId: id, outcome: d.outcome });
  // a brother who was named hears of a yes only; whoever named him is told nothing
  const tell = res.nominee_id ? (d.outcome === 'funded' ? res.nominee_id : null) : res.asker_id;
  if (tell) void notify(tell, 'Mentions', lines.fund(), null, 'fund').catch(() => {});
  return { ok: true };
}

/** The man who named a brother is leaving (rights.ts): the yes his brother got stays, as his brother's own, with nothing of the other man's. */
export const keepYesesOf = (c: { query(q: string, v: unknown[]): Promise<unknown> }, leaving: string) => c.query(
  `UPDATE operational.fund_requests SET asker_id = nominee_id, nominee_id = NULL, note_enc = NULL WHERE asker_id = $1 AND nominee_id IS NOT NULL AND outcome = 'funded'`, [leaving]);

/** s23. A man who was named sees a yes, never that a request about him is waiting, refused or whose it was (for the lawyer: LEDGER F15). */
export async function fundExport(me: string) {
  const { rows } = await getPool('operational').query(
    `SELECT r.id, r.asker_id = $1 AS mine, n.handle AS named, r.what, r.note_enc, r.outcome, r.answer_enc, r.captured_at FROM operational.fund_requests r LEFT JOIN operational.accounts n ON n.id = r.nominee_id
      WHERE r.asker_id = $1 OR (r.nominee_id = $1 AND r.outcome = 'funded') ORDER BY r.captured_at`, [me]);
  return rows.map((r) => {
    const own = r.mine && !r.named;
    return {
      for: own || !r.mine ? 'you' : (r.named as string), what: r.what as FundFor,
      ...(r.mine ? { note: r.note_enc ? openOrSay('fund.request.note', r.id, r.note_enc) : null, askedAt: r.captured_at } : {}),
      ...(own || !r.mine ? { outcome: r.outcome, answer: r.answer_enc ? openOrSay('fund.request.answer', r.id, r.answer_enc) : null } : { staffHaveLooked: r.outcome !== null })
    };
  });
}
