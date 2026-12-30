import { randomUUID } from 'node:crypto';
import cfg from '../../../config/journal-share.v0.json';
import { auditEvent } from './audit';
import { open, seal } from './crypto';
import { getPool } from './db';
import { beforeDecrypt } from './decrypt-guard';
import { recordConsent } from './identity';
import { lines, notify } from './notifications';
import { inCare } from './pro-task';

/**
 * F361 — PR-48 ask for journal entries, PR-49 read them; BM-33, BM-34 the man's side. The journal itself is only on his phone and is never read from here.
 *  - A professional may ask a man in his care, one open ask at a time and once in `askAgainDays`. A grootman has no way to ask.
 *  - The man says no without a reason, or sends the entries, or parts of them, that he picks. Each send records his yes with the words he saw ('journal_share').
 *  - The copy is for that one professional, while the man is in his care and has not stopped it. Every opening goes through the decryption guard, which logs it first.
 *  - He stops: nobody may ask, and every copy is closed to every professional, also if he says yes again later (as F139).
 *  - No moderator or admin has a page that reads one. No word of it reaches a log or a notice. Nobody screens it.
 * NOT decided: how long a copy is kept ⟦LAWYER-UNSIGNED⟧.
 */
const WHY = 'journal.ask', BODY = 'journal.copy', UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const SHARE = cfg;
const cl = () => getPool('clinical'), op = () => getPool('operational');
export interface Sent { at: string; prompt: string | null; text: string }
interface Copy { id: string; ask_id: string; man_ref: string; pro_ref: string; body_enc: Buffer; entries: number; sent_at: Date }
/** His last answer about sharing, and when he last said no. */
const his = async (men: string[]) => new Map((await op().query(
  `SELECT a.id::text, (SELECT c.granted FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'journal_share' ORDER BY c.id DESC LIMIT 1) AS yes,
          (SELECT max(c.captured_at) FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'journal_share' AND NOT c.granted) AS no
     FROM operational.accounts a WHERE a.id = ANY($1::uuid[]) AND a.deletion_requested_at IS NULL`, [men])).rows.map((r) => [r.id as string, r as { yes: boolean | null; no: Date | null }]));
const stands = (h: { yes: boolean | null; no: Date | null } | undefined, sentAt: Date) => Boolean(h?.yes && (!h.no || sentAt > h.no));
const names = async (ids: string[]) => new Map((await op().query('SELECT id::text, handle FROM operational.accounts WHERE id = ANY($1::uuid[]) AND deletion_requested_at IS NULL', [ids])).rows.map((r) => [r.id as string, r.handle as string]));

// ---- the professional ----
export interface Desk { men: { man: string; handle: string; state: 'can' | 'asked' | 'wait' | 'stopped'; from: Date | null; saidNo: boolean }[]; copies: { id: string; handle: string; at: Date; entries: number; man: string }[] }
export async function shareDesk(pro: string): Promise<Desk> {
  const men = await inCare('expert_account_id', pro); if (!men.length) return { men: [], copies: [] };
  const ids = men.map((m) => m.man), [say, asks, copies] = await Promise.all([his(ids),
    cl().query(`SELECT DISTINCT ON (man_ref) man_ref::text AS man, asked_at, answer FROM clinical.journal_asks WHERE pro_ref = $1 AND man_ref = ANY($2::uuid[]) ORDER BY man_ref, asked_at DESC`, [pro, ids]),
    cl().query(`SELECT id, man_ref::text AS man, entries, sent_at FROM clinical.journal_copies WHERE pro_ref = $1 AND man_ref = ANY($2::uuid[]) ORDER BY sent_at DESC, id`, [pro, ids])]);
  const last = new Map(asks.rows.map((r) => [r.man as string, r as { asked_at: Date; answer: 'sent' | 'no' | null }])), who = new Map(men.map((m) => [m.man, m.handle]));
  return {
    men: men.map((m) => { const a = last.get(m.man), from = a ? new Date(a.asked_at.getTime() + cfg.askAgainDays * 86_400_000) : null;
      return { man: m.man, handle: m.handle, saidNo: a?.answer === 'no', from, state: say.get(m.man)?.yes === false ? 'stopped' : a && !a.answer ? 'asked' : from && from > new Date() ? 'wait' : 'can' }; }),
    copies: copies.rows.filter((c) => stands(say.get(c.man), c.sent_at)).map((c) => ({ id: c.id, handle: who.get(c.man)!, at: c.sent_at, entries: c.entries, man: c.man }))
  };
}
export async function askJournal(pro: string, man: string, why: string): Promise<{ ok: true } | { ok: false; reason: 'none' | 'empty' | 'not_now' }> {
  const line = why.replace(/\s+/g, ' ').trim(); if (!line || [...line].length > cfg.maxWhy) return { ok: false, reason: 'empty' };
  const him = (await shareDesk(pro)).men.find((m) => m.man === man.toLowerCase()); if (!him) return { ok: false, reason: 'none' };
  if (him.state !== 'can') return { ok: false, reason: 'not_now' };
  const id = randomUUID();
  // one open ask: the database holds it. Nothing asked since the page was read: checked again in the same statement
  if (!(await cl().query(`INSERT INTO clinical.journal_asks (id, man_ref, pro_ref, why_enc) SELECT $1, $2, $3, $4 WHERE NOT EXISTS (SELECT 1 FROM clinical.journal_asks WHERE man_ref = $2 AND pro_ref = $3 AND asked_at > now() - make_interval(days => $5)) ON CONFLICT DO NOTHING`, [id, him.man, pro, seal(WHY, id, line), cfg.askAgainDays])).rowCount) return { ok: false, reason: 'not_now' };
  await auditEvent(pro, 'journal.asked', { askId: id }); // never the line
  void notify(him.man, 'System', lines.journalAsked(), null, 'journalAsked').catch(() => {}); return { ok: true };
}
const copyFor = async (pro: string, id: string): Promise<(Copy & { handle: string }) | null> => {
  const c = UUID.test(id) ? ((await cl().query('SELECT *, man_ref::text, pro_ref::text FROM clinical.journal_copies WHERE id = $1 AND pro_ref = $2', [id, pro])).rows[0] as Copy | undefined) : undefined; if (!c) return null;
  const him = (await inCare('expert_account_id', pro)).find((m) => m.man === c.man_ref); return him && stands((await his([c.man_ref])).get(c.man_ref), c.sent_at) ? { ...c, handle: him.handle } : null;
};
export async function copyDoor(pro: string, id: string): Promise<{ handle: string; at: Date; entries: number; man: string } | null> { const c = await copyFor(pro, id); return c && { handle: c.handle, at: c.sent_at, entries: c.entries, man: c.man_ref }; }
export async function openCopy(pro: string, id: string): Promise<{ ok: true; handle: string; sent: Sent[] } | { ok: false; reason: 'none' | 'held' | 'lockdown' | 'paused' | 'try_later' }> {
  const first = await copyFor(pro, id); if (!first) return { ok: false, reason: 'none' };
  const d = await beforeDecrypt({ accountId: pro, role: 'expert' }, { kind: 'note', subject: first.man_ref, reason: 'journal' }); if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  const c = await copyFor(pro, id); if (!c) return { ok: false, reason: 'none' }; // he may have stopped it while it was being logged
  return { ok: true, handle: c.handle, sent: JSON.parse(open(BODY, c.id, c.body_enc)) as Sent[] };
}

// ---- the man ----
export interface MyShare { asks: { id: string; by: string; why: string; at: string }[]; sent: { id: string; to: string | null; at: string; entries: Sent[]; open: boolean }[]; stopped: boolean }
export async function myShare(man: string): Promise<MyShare> {
  const [asks, copies, care, say] = await Promise.all([cl().query(`SELECT id, pro_ref::text AS pro, why_enc, asked_at FROM clinical.journal_asks WHERE man_ref = $1 AND answered_at IS NULL ORDER BY asked_at, id`, [man]),
    cl().query(`SELECT *, pro_ref::text FROM clinical.journal_copies WHERE man_ref = $1 ORDER BY sent_at DESC, id`, [man]), inCare('member_account_id', man), his([man])]);
  const pros = new Map(care.map((p) => [p.pro, p.by])), who = await names((copies.rows as Copy[]).map((c) => c.pro_ref)), h = say.get(man);
  return { stopped: h?.yes === false,
    // an ask stands only while the care does, and not once he has stopped
    asks: h?.yes === false ? [] : asks.rows.filter((a) => pros.has(a.pro)).map((a) => ({ id: a.id, by: pros.get(a.pro)!, why: open(WHY, a.id, a.why_enc), at: a.asked_at.toISOString() })),
    sent: (copies.rows as Copy[]).map((c) => ({ id: c.id, to: who.get(c.pro_ref) ?? null, at: c.sent_at.toISOString(), entries: JSON.parse(open(BODY, c.id, c.body_enc)) as Sent[], open: stands(h, c.sent_at) && pros.has(c.pro_ref) })) };
}
/** Send what he picked. His yes, the copy and the answer to the ask: the copy is written only after the yes is kept, and one ask takes one copy. */
export async function sendEntries(man: string, askId: string, entries: Sent[]): Promise<{ ok: true } | { ok: false; reason: 'none' | 'empty' }> {
  const sent = entries.map((e) => ({ at: e.at, prompt: e.prompt, text: e.text.trim() })).filter((e) => e.text);
  if (!sent.length || sent.length > cfg.mostEntries || sent.some((e) => [...e.text].length > cfg.maxLetters)) return { ok: false, reason: 'empty' };
  if (!UUID.test(askId) || !(await myShare(man)).asks.some((a) => a.id === askId)) return { ok: false, reason: 'none' };
  await recordConsent(man, 'journal_share', true);
  const id = randomUUID(), c = await cl().connect(); let pro: string | undefined;
  try {
    await c.query('BEGIN');
    pro = (await c.query(`UPDATE clinical.journal_asks SET answered_at = now(), answer = 'sent' WHERE id = $1 AND man_ref = $2 AND answered_at IS NULL RETURNING pro_ref::text AS pro`, [askId, man])).rows[0]?.pro;
    // clock_timestamp: after the yes recorded just above, whatever the order of the transactions
    if (pro) await c.query(`INSERT INTO clinical.journal_copies (id, ask_id, man_ref, pro_ref, body_enc, entries, sent_at) VALUES ($1, $2, $3, $4, $5, $6, clock_timestamp())`, [id, askId, man, pro, seal(BODY, id, JSON.stringify(sent)), sent.length]);
    await c.query(pro ? 'COMMIT' : 'ROLLBACK');
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  if (!pro) return { ok: false, reason: 'none' };
  await auditEvent(man, 'journal.sent', { copyId: id, entries: sent.length }); void notify(pro, 'System', lines.journalAnswer(), null, 'journalAnswer').catch(() => {}); return { ok: true };
}
export async function sayNo(man: string, askId: string): Promise<{ ok: true } | { ok: false; reason: 'none' }> {
  const r = UUID.test(askId) ? (await cl().query(`UPDATE clinical.journal_asks SET answered_at = now(), answer = 'no' WHERE id = $1 AND man_ref = $2 AND answered_at IS NULL RETURNING pro_ref::text AS pro`, [askId, man])).rows[0] : undefined; if (!r) return { ok: false, reason: 'none' };
  await auditEvent(man, 'journal.no', {}); void notify(r.pro, 'System', lines.journalAnswer(), null, 'journalAnswer').catch(() => {}); return { ok: true };
}
/** Stop: his no is kept, and from then nobody may ask or open. Yes again: they may ask again, and what was closed stays closed. */
export const mayAsk = (man: string, yes: boolean) => recordConsent(man, 'journal_share', yes);

/** s23 */
export async function journalShareExport(man: string) { const s = await myShare(man); return { asked: s.asks.map(({ by, why, at }) => ({ by, why, at })), sent: s.sent.map(({ to, at, entries, open: o }) => ({ to, at, entries, openToThem: o })), youStoppedIt: s.stopped }; }
/** s24: with the man's account, and with the professional's: a copy was for that one person only, and the man's own words are still on his phone. */
export const forgetJournalShare = async (id: string): Promise<void> => { await cl().query('DELETE FROM clinical.journal_asks WHERE $1::uuid IN (man_ref, pro_ref)', [id]); };
