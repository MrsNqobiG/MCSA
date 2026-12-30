import cfg from '../../../config/quality-line.v0.json';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { getPool } from './db';
import { lines, notify } from './notifications';
import { tellAsker } from './tell-asker';

/**
 * F358 (PR-44, N112) — an admin asks a professional how it goes, and he answers once. One open question at a time. It changes nothing about him,
 * and he is told so. The line that brings a name up for an admin looks only at full groups of ten; no single man's answer is behind it.
 */
type Me = { accountId: string; role: string };
export const MOST = { ask: 500, answer: 2000 };
export interface CheckIn { id: string; ask: string; by: string | null; askedAt: Date; answer: string | null; answeredAt: Date | null }
const op = () => getPool('operational'), must = (me: Me, role: string) => { if (me.role !== role) throw new Error('forbidden'); };
const GOOD = `a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`;
const words = (r: { ask_enc: Buffer; answer_enc: Buffer | null }) => ({ ask: decryptField(r.ask_enc), answer: r.answer_enc ? decryptField(r.answer_enc) : null });

/** Who an admin should look at: the newest full ten of each checked professional, at or over the line. */
export async function overTheLine(me: Me): Promise<{ who: string; notGood: number; of: number }[]> {
  must(me, 'admin');
  return (await op().query(
    `SELECT who, not_good AS "notGood", men AS of FROM (SELECT DISTINCT ON (g.expert_account_id) a.handle AS who, g.not_good, g.men FROM operational.rating_groups g JOIN operational.accounts a ON a.id = g.expert_account_id WHERE ${GOOD} ORDER BY g.expert_account_id, g.captured_at DESC, g.id) t
      WHERE not_good * 10 >= $1::int * men ORDER BY not_good DESC, lower(who)`, [cfg.notGoodInTen])).rows;
}
export async function checkInDesk(me: Me): Promise<{ who: string[]; look: Awaited<ReturnType<typeof overTheLine>>; list: (CheckIn & { to: string })[]; total: number }> {
  must(me, 'admin');
  const [w, look, l, t] = await Promise.all([op().query(`SELECT a.handle FROM operational.accounts a WHERE ${GOOD} AND a.id <> $1 ORDER BY lower(a.handle) LIMIT 1000`, [me.accountId]), overTheLine(me),
    op().query(`SELECT q.id, q.ask_enc, q.answer_enc, q.asked_at AS "askedAt", q.answered_at AS "answeredAt", f.handle AS by, a.handle AS "to" FROM operational.quality_checkins q JOIN operational.accounts a ON a.id = q.account_id LEFT JOIN operational.accounts f ON f.id = q.asked_by ORDER BY q.asked_at DESC, q.id LIMIT 100`),
    op().query('SELECT count(*)::int AS n FROM operational.quality_checkins')]);
  await auditEvent(me.accountId, 'quality.desk_viewed', {});
  return { who: w.rows.map((r) => r.handle), look, total: t.rows[0].n, list: l.rows.map(({ ask_enc, answer_enc, ...r }) => ({ ...r, ...words({ ask_enc, answer_enc }) })) };
}
export async function askHow(me: Me, id: string, handle: string, text: string): Promise<{ ok: true } | { ok: false; reason: 'words' | 'who' | 'open' }> {
  must(me, 'admin'); const t = text.trim(); if (t.length < 3 || t.length > MOST.ask) return { ok: false, reason: 'words' };
  const to = (await op().query(`SELECT a.id FROM operational.accounts a WHERE lower(a.handle) = lower($1) AND a.id <> $2 AND ${GOOD}`, [handle, me.accountId])).rows[0]?.id as string | undefined; if (!to) return { ok: false, reason: 'who' };
  if (!(await op().query('INSERT INTO operational.quality_checkins (id, account_id, asked_by, ask_enc) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING', [id, to, me.accountId, encryptField(t)])).rowCount)
    return (await op().query('SELECT 1 FROM operational.quality_checkins WHERE id = $1 AND account_id = $2', [id, to])).rowCount ? { ok: true } : { ok: false, reason: 'open' };
  await auditEvent(me.accountId, 'quality.asked', { accountId: to }); void notify(to, 'System', lines.qualityAsked(), null, 'quality_asked'); return { ok: true };
}
export async function myCheckIns(id: string): Promise<CheckIn[]> {
  return (await op().query(`SELECT q.id, q.ask_enc, q.answer_enc, q.asked_at AS "askedAt", q.answered_at AS "answeredAt", f.handle AS by FROM operational.quality_checkins q LEFT JOIN operational.accounts f ON f.id = q.asked_by WHERE q.account_id = $1 ORDER BY q.asked_at DESC, q.id`, [id])).rows
    .map(({ ask_enc, answer_enc, ...r }) => ({ ...r, ...words({ ask_enc, answer_enc }) }));
}
export async function answerHow(me: Me, id: string, text: string): Promise<{ ok: true } | { ok: false; reason: 'words' | 'gone' | 'answered' }> {
  must(me, 'expert'); const t = text.trim(); if (!t || t.length > MOST.answer) return { ok: false, reason: 'words' };
  const r = (await op().query('UPDATE operational.quality_checkins SET answer_enc = $3, answered_at = now() WHERE id = $1 AND account_id = $2 AND answered_at IS NULL RETURNING asked_by', [id, me.accountId, encryptField(t)])).rows[0];
  if (!r) { const mine = (await myCheckIns(me.accountId)).find((q) => q.id === id); return !mine ? { ok: false, reason: 'gone' } : mine.answer === t ? { ok: true } : { ok: false, reason: 'answered' }; } // the same words again after a lost answer
  await auditEvent(me.accountId, 'quality.answered', { checkInId: id }); void tellAsker(r.asked_by, 'admin', lines.qualityAnswered(), null, 'quality_answered').catch(() => {}); return { ok: true };
}
