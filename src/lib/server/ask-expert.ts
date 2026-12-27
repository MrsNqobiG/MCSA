/**
 * "Ask an expert" — the server contract (operator, 19, 20 and 31 Oct). One question to one professional HE picked; that
 * professional answers it once. Not a chat, and not a way to reach help now: the pages (HP-20 to HP-23, PR-20, PR-21,
 * built elsewhere) must show the crisis numbers and say so.
 *
 * Held by the database (0053): at most 3 open, each to a different kind; one answer; nothing rewritten afterwards.
 * Held here, and asked live every time: his specific consent ('ask_expert'), and that the professional is still verified.
 * Taking the yes back, or asking for his account to be deleted, closes his questions to the professional at once.
 *
 * Words are sealed app-side to the row's id, in two v2-only purposes. The professional types no reason (operator, 31 Oct),
 * but every opening goes through beforeDecrypt: counted, logged first, and refused while he is held, in a lockdown, or
 * when nothing can be counted (this is not the crisis path). Too many different questions in an hour pauses questions only:
 * no hold, and his help-request reads are untouched. No question or answer reaches the audit log, a notification
 * or a server log. No AI and no lexicon reads them.
 *
 * NOT built: what a professional does when a question shows danger ⟦CLINICIAN-UNSIGNED⟧, how long an answer may take, and
 * how long questions are kept (config/retention.v0.json).
 */
import { randomUUID } from 'node:crypto';
import type pg from 'pg';
import cfg from '../../../config/ask-expert.v0.json';
import { getPool } from './db';
import { canOpen, seal, open, openOrSay } from './crypto';
import { auditEvent } from './audit';
import { beforeDecrypt } from './decrypt-guard';
import { canonicalHandle } from './handle';
import { hasConsent, recordConsent } from './identity';
import { lines, notify } from './notifications';
import { repeatRef } from './care';

const Q = 'expert.question.content';
const A = 'expert.answer.content';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TYPES: Record<string, string> = cfg.types;
const OPEN = 'answered_at IS NULL AND withdrawn_at IS NULL';

const words = (t: unknown): { text: string } | { reason: 'empty' | 'too_long' } => {
  const text = String(t ?? '').trim();
  return !text ? { reason: 'empty' } : text.length > cfg.maxLetters ? { reason: 'too_long' } : { text };
};

const isVerified = async (accountId: string) => UUID.test(accountId) && Boolean((await getPool('operational').query(
  `SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [accountId])).rowCount);

/** Of these men, the ones whose latest answer is still yes and who have not asked to be deleted. */
async function stillAgreed(ids: string[]): Promise<Set<string>> {
  const { rows } = await getPool('operational').query(
    `SELECT a.id FROM operational.accounts a WHERE a.id = ANY($1::uuid[]) AND a.deletion_requested_at IS NULL
        AND (SELECT c.granted FROM operational.consent_records c WHERE c.account_id = a.id AND c.purpose = 'ask_expert' ORDER BY c.id DESC LIMIT 1)`, [ids]);
  return new Set(rows.map((r) => r.id as string));
}

export type AskResult = { ok: true; id: string } | { ok: false; reason: 'empty' | 'too_long' | 'consent' | 'not_available' | 'one_open' | 'three_open' | 'withdrawn' };

/** He asks. A repeat of the same send (same ref, same words) is the same question. `consented` is his yes on this form. */
export async function askExpert(input: { accountId: string; expertHandle: string; text: string; consented: boolean; clientRef?: string }): Promise<AskResult> {
  const w = words(input.text);
  if ('reason' in w) return { ok: false, reason: w.reason };
  if (input.consented !== true) return { ok: false, reason: 'consent' };
  const pro = (await getPool('operational').query(
    `SELECT a.id, p.profession FROM operational.accounts a JOIN operational.expert_profiles p ON p.account_id = a.id
      WHERE lower(a.handle) = $1 AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`,
    [canonicalHandle(input.expertHandle)])).rows[0] as { id: string; profession: string } | undefined;
  const type = pro && Object.hasOwn(TYPES, pro.profession) ? TYPES[pro.profession] : null;
  if (!pro || !type || pro.id === input.accountId) return { ok: false, reason: 'not_available' };

  const cl = getPool('clinical');
  const ref = input.clientRef && UUID.test(input.clientRef) ? repeatRef(input.clientRef, pro.id, input.accountId, w.text) : null;
  const sent = async (): Promise<AskResult | null> => {
    const r = ref ? (await cl.query(`SELECT id, withdrawn_at FROM clinical.expert_questions WHERE asked_by = $1 AND client_ref = $2`, [input.accountId, ref])).rows[0] : null;
    return !r ? null : r.withdrawn_at ? { ok: false, reason: 'withdrawn' } : { ok: true, id: r.id };
  };
  const before = await sent();
  if (before) return before;
  // the limits first, so a question that can't be sent leaves no consent behind; the database decides a race
  const openTypes = (await cl.query(`SELECT pro_type FROM clinical.expert_questions WHERE asked_by = $1 AND ${OPEN}`, [input.accountId])).rows.map((r) => r.pro_type);
  // F70: the open one may be this very question, sent twice by his phone and stored since the look above
  if (openTypes.includes(type)) return (await sent()) ?? { ok: false, reason: 'one_open' };
  if (openTypes.length >= 3) return { ok: false, reason: 'three_open' };
  if (!(await hasConsent(input.accountId, 'ask_expert'))) await recordConsent(input.accountId, 'ask_expert', true);

  const id = randomUUID();
  try {
    await cl.query(
      `INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc, client_ref) VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, input.accountId, pro.id, type, seal(Q, id, w.text), ref]);
  } catch (e) {
    const c = (e as pg.DatabaseError).constraint;
    if (c === 'expert_questions_three_open') return { ok: false, reason: 'three_open' };
    if (c !== 'expert_questions_client_ref_idx' && c !== 'expert_questions_one_open_per_type') throw e;
    return (await sent()) ?? { ok: false, reason: 'one_open' };
  }
  await auditEvent(input.accountId, 'question.asked', { questionId: id });
  void notify(pro.id, 'System', lines.questionAsked(), null);
  return { ok: true, id };
}

export type MyQuestion = { id: string; expert: string | null; type: string; askedAt: Date; answeredAt: Date | null; question: string; answer: string | null };

/** His own questions with their answers, newest first. Ones he took back are gone. `expert` is null when that professional has left. */
export async function myQuestions(accountId: string): Promise<MyQuestion[]> {
  const { rows } = await getPool('clinical').query(
    `SELECT id, expert_ref, pro_type, asked_at, answered_at, question_enc, answer_enc FROM clinical.expert_questions
      WHERE asked_by = $1 AND withdrawn_at IS NULL ORDER BY asked_at DESC, id`, [accountId]);
  const names = new Map((await getPool('operational').query(
    `SELECT id, handle FROM operational.accounts WHERE id = ANY($1::uuid[]) AND expert_status = 'verified' AND deletion_requested_at IS NULL`,
    [rows.map((r) => r.expert_ref)])).rows.map((r) => [r.id, r.handle]));
  return rows.map((r) => ({ id: r.id, expert: names.get(r.expert_ref) ?? null, type: r.pro_type, askedAt: r.asked_at, answeredAt: r.answered_at,
    question: openOrSay(Q, r.id, r.question_enc), answer: r.answer_enc ? openOrSay(A, r.id, r.answer_enc) : null }));
}

/** He takes back a question that has no answer yet: its words are removed. False when there is nothing of his to take back. */
export async function withdrawQuestion(accountId: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const { rowCount } = await getPool('clinical').query(
    `UPDATE clinical.expert_questions SET withdrawn_at = now(), question_enc = NULL WHERE id = $1 AND asked_by = $2 AND ${OPEN}`, [id, accountId]);
  if (rowCount) await auditEvent(accountId, 'question.withdrawn', { questionId: id });
  return Boolean(rowCount);
}

/** s11(2)(b): he takes his yes back. The consent goes first, so if the second step fails nobody can open them all the same. */
export async function withdrawAskConsent(accountId: string): Promise<void> {
  await recordConsent(accountId, 'ask_expert', false);
  const { rows } = await getPool('clinical').query(
    `UPDATE clinical.expert_questions SET withdrawn_at = now(), question_enc = NULL WHERE asked_by = $1 AND ${OPEN} RETURNING id`, [accountId]);
  for (const r of rows) await auditEvent(accountId, 'question.withdrawn', { questionId: r.id });
}

/** The professional's list, oldest first: when each was asked. No words and nothing about the man. */
export async function questionsFor(expertId: string): Promise<{ id: string; askedAt: Date }[]> {
  if (!(await isVerified(expertId))) return [];
  // ponytail: a plain cap; page it when one professional really has 200 waiting
  const { rows } = await getPool('clinical').query(
    `SELECT id, asked_by, asked_at FROM clinical.expert_questions WHERE expert_ref = $1 AND ${OPEN} ORDER BY asked_at, id LIMIT 200`, [expertId]);
  const ok = await stillAgreed(rows.map((r) => r.asked_by));
  return rows.filter((r) => ok.has(r.asked_by)).map((r) => ({ id: r.id, askedAt: r.asked_at }));
}

/** The question, if it is this professional's and may still be opened. One answer for every "no", so an id tells him nothing. */
async function his(id: string, expertId: string): Promise<{ id: string; asked_by: string; question_enc: Buffer; answer_enc: Buffer | null; asked_at: Date } | null> {
  if (!UUID.test(id) || !(await isVerified(expertId))) return null;
  const r = (await getPool('clinical').query(
    `SELECT id, asked_by, question_enc, answer_enc, asked_at FROM clinical.expert_questions WHERE id = $1 AND expert_ref = $2 AND withdrawn_at IS NULL`, [id, expertId])).rows[0];
  return r && (await stillAgreed([r.asked_by])).has(r.asked_by) ? r : null;
}

export type OpenResult = { ok: true; askedAt: Date; question: string; answer: string | null } | { ok: false; reason: 'not_yours' | 'held' | 'lockdown' | 'paused' | 'try_later' | 'unreadable' };

/** The professional he picked opens it. Counted and logged before a word is shown. */
export async function openQuestion(input: { id: string; expertId: string }): Promise<OpenResult> {
  const q = await his(input.id, input.expertId);
  if (!q) return { ok: false, reason: 'not_yours' };
  if (!canOpen(Q, q.id, q.question_enc)) { await auditEvent(input.expertId, 'question.not_opened', { questionId: input.id }); return { ok: false, reason: 'unreadable' }; } // he read nothing, so it is not counted or shown to the man as a read
  const d = await beforeDecrypt({ accountId: input.expertId, role: 'expert' }, { kind: 'question', subject: input.id });
  if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  return { ok: true, askedAt: q.asked_at, question: open(Q, q.id, q.question_enc), answer: q.answer_enc ? openOrSay(A, q.id, q.answer_enc) : null };
}

export type AnswerResult = { ok: true } | { ok: false; reason: 'empty' | 'too_long' | 'not_yours' | 'answered' | 'unreadable' };

/** One answer. The same words sent again after a lost reply are the same answer; other words are refused. */
export async function answerQuestion(input: { id: string; expertId: string; text: string }): Promise<AnswerResult> {
  const w = words(input.text);
  if ('reason' in w) return { ok: false, reason: w.reason };
  const q = await his(input.id, input.expertId);
  if (!q) return { ok: false, reason: 'not_yours' };
  if (!canOpen(Q, q.id, q.question_enc)) return { ok: false, reason: 'unreadable' }; // nobody answers words he could not read
  const cl = getPool('clinical');
  const { rowCount } = await cl.query(
    `UPDATE clinical.expert_questions SET answer_enc = $3, answered_at = now() WHERE id = $1 AND expert_ref = $2 AND ${OPEN}`,
    [input.id, input.expertId, seal(A, q.id, w.text)]);
  if (!rowCount) {
    const now = (await cl.query(`SELECT answer_enc FROM clinical.expert_questions WHERE id = $1 AND withdrawn_at IS NULL`, [input.id])).rows[0];
    if (!now?.answer_enc) return { ok: false, reason: 'not_yours' }; // he took it back a moment ago
    return openOrSay(A, q.id, now.answer_enc) === w.text ? { ok: true } : { ok: false, reason: 'answered' };
  }
  await auditEvent(input.expertId, 'question.answered', { questionId: input.id });
  void notify(q.asked_by, 'System', lines.questionAnswered(), null);
  return { ok: true };
}
