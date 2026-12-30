import { getPool } from './db';
import { auditEvent } from './audit';
import { decryptField, encryptField } from './crypto';
import { lines, notify } from './notifications';
import { manOfReport } from './report-detail';
import { MODERATORS } from './reports';
import { tellAsker } from './tell-asker';

/**
 * PR-54 (F218) — a professional hears, in words a moderator writes, that something about him was reported, and gives his side once.
 * He is never told who reported it, when, or the reporter's own words: he may see only a few men, so any of those could name one.
 * Nothing about him changes by itself. OPERATIONAL store, both texts encrypted.
 */
export const WHAT_MOST = 300, ANSWER_MOST = 2000;
type Staff = { accountId: string; role: string };
export type AskNo = 'forbidden' | 'bad_request' | 'own' | 'not_found' | 'not_a_professional' | 'names_him' | 'already';

export async function askHisSide(me: Staff, reportId: string, words: string): Promise<{ ok: true } | { ok: false; reason: AskNo }> {
  const what = words.trim(), op = getPool('operational');
  if (!MODERATORS.has(me.role)) return { ok: false, reason: 'forbidden' };
  if (!what || what.length > WHAT_MOST) return { ok: false, reason: 'bad_request' };
  const pro = await manOfReport(reportId);
  if (!pro) return { ok: false, reason: 'not_found' };
  if (pro === me.accountId) return { ok: false, reason: 'own' };
  if (!(await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'expert' AND deletion_requested_at IS NULL`, [pro])).rowCount) return { ok: false, reason: 'not_a_professional' };
  // the one slip a program can catch: the name of the man who reported it
  if ((await op.query(`SELECT 1 FROM operational.reports r JOIN operational.accounts a ON a.id = r.reporter_account_id WHERE r.id = $1 AND position(lower(a.handle) IN lower($2)) > 0`, [reportId, what])).rowCount) return { ok: false, reason: 'names_him' };
  const made = await op.query('INSERT INTO operational.report_accounts (account_id, report_id, asked_by, what_enc) VALUES ($1, $2, $3, $4) ON CONFLICT (report_id) DO NOTHING RETURNING id', [pro, reportId, me.accountId, encryptField(what)]);
  if (!made.rowCount) return { ok: false, reason: 'already' };
  await auditEvent(me.accountId, 'report.side_asked', { reportId }); // ids only
  void notify(pro, 'System', lines.sideAsked(), made.rows[0].id, 'side_asked');
  return { ok: true };
}

export interface MySide { id: string; what: string; askedAt: string; answer: string | null; answeredAt: string | null; state: 'waiting' | 'given' | 'closed'; /** F356: once it is decided: did it change something of his? null: not decided, or not known any more */ changed: boolean | null }
/** his own only; no report id, no date of the report, nothing about who */
export async function mySides(me: string): Promise<MySide[]> {
  const { rows } = await getPool('operational').query(
    `SELECT s.id, s.what_enc, s.asked_at, s.answer_enc, s.answered_at, COALESCE(r.status, 'gone') AS status,
            EXISTS (SELECT 1 FROM operational.staff_notices n WHERE n.derived_from = s.report_id::text AND n.account_id = s.account_id) AS changed FROM operational.report_accounts s LEFT JOIN operational.reports r ON r.id = s.report_id
      WHERE s.account_id = $1 ORDER BY s.asked_at DESC LIMIT 50`, [me]);
  return rows.map((r) => ({ id: r.id, what: decryptField(r.what_enc), askedAt: r.asked_at.toISOString(), answer: r.answer_enc ? decryptField(r.answer_enc) : null, answeredAt: r.answered_at?.toISOString() ?? null,
    state: r.status !== 'open' ? 'closed' : r.answered_at ? 'given' : 'waiting',
    changed: r.status === 'open' || r.status === 'gone' ? null : r.changed }));
}

/** Once, while it is open. The same words again (a lost answer) are the same yes. */
export async function giveMySide(me: string, id: string, words: string): Promise<{ ok: true } | { ok: false; reason: 'bad_request' | 'closed' | 'given' }> {
  const answer = words.trim(), op = getPool('operational');
  if (!answer || answer.length > ANSWER_MOST) return { ok: false, reason: 'bad_request' };
  const r = await op.query(
    `UPDATE operational.report_accounts s SET answer_enc = $3, answered_at = now() FROM operational.reports r
      WHERE s.id::text = $2 AND s.account_id = $1 AND s.answer_enc IS NULL AND r.id = s.report_id AND r.status = 'open' RETURNING s.report_id, s.asked_by`, [me, id, encryptField(answer)]);
  if (r.rowCount) {
    await auditEvent(me, 'report.side_given', { reportId: r.rows[0].report_id });
    void tellAsker(r.rows[0].asked_by, 'moderator', lines.sideGiven(), r.rows[0].report_id, 'side_given').catch(() => {});
    return { ok: true };
  }
  const mine = (await mySides(me)).find((s) => s.id === id);
  if (mine?.answer === answer) return { ok: true };
  return { ok: false, reason: mine?.state === 'given' ? 'given' : 'closed' };
}

/** for the moderator who reads the report; opening it is already written in the professional's own log (report_review) */
export async function hisSide(reportId: string): Promise<{ what: string; askedAt: string; answer: string | null; answeredAt: string | null } | null> {
  const s = (await getPool('operational').query('SELECT what_enc, asked_at, answer_enc, answered_at FROM operational.report_accounts WHERE report_id = $1', [reportId])).rows[0];
  return s ? { what: decryptField(s.what_enc), askedAt: s.asked_at.toISOString(), answer: s.answer_enc ? decryptField(s.answer_enc) : null, answeredAt: s.answered_at?.toISOString() ?? null } : null;
}

/** the report is decided: he is told that it is over, whatever was decided */
export async function tellSideClosed(reportId: string): Promise<void> {
  const s = (await getPool('operational').query('SELECT id, account_id FROM operational.report_accounts WHERE report_id = $1', [reportId])).rows[0];
  if (s) await notify(s.account_id, 'System', lines.sideClosed(), s.id, 'side_asked');
}
