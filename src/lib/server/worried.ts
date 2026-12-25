/**
 * "I'm worried about him" — the server contract (operator, 19 Oct, 25 Oct and 23 Dec; screens MJ-14, MS-16, MS-17, PR-11, MD-14,
 * built elsewhere). Any signed-in man can tell the on-call professionals he is worried about another man. It is care, never a
 * report: nothing here reaches the moderators' queue, and nothing here decides anything about him.
 *
 * Who learns what:
 *  - a professional ON CALL sees that a worry waits (when, how many reports), with no name;
 *  - the one who CLAIMS it reads who it is about and the notes, with a typed reason, logged first. Not who sent them;
 *  - a staff moderator learns only that one is open. Room moderators have no function here and must get none;
 *  - the man it is about is never told who sent it. His download says, in the same words for every man, that this is not listed.
 *
 * One open case per man (0056): later worries join it, and a case with a report its holder has not read can't be closed. A claim
 * runs out (claimHours), so a professional who goes quiet never keeps a man from being seen.
 *
 * The page that sends one must keep the help numbers on screen, whatever this answers, the daily limit included. No AI, no lexicon.
 *
 * NOT built: the notice that asks him "Open to it?" and the care thread after his yes (HP-06), so today a professional can read
 * a worry and record what he decided, but can't reach the man here; reminders while a worry waits; the clinician's word on how urgent one is.
 */
import { randomUUID } from 'node:crypto';
import cfg from '../../../config/worried.v0.json';
import { getPool } from './db';
import { seal, open } from './crypto';
import { auditEvent } from './audit';
import { beforeDecrypt, worriesLocked } from './decrypt-guard';
import { canonicalHandle } from './handle';
import { repeatRef } from './care';
import { lines, notify } from './notifications';
import { pushTo } from './staff-push';
import { log } from './log';

const NOTE = 'worry.note.content';
const CLOSE = 'worry.close.content';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WAITING = `closed_at IS NULL AND (claimed_by IS NULL OR claimed_until <= now())`;
const HIS = `closed_at IS NULL AND claimed_by = $2 AND claimed_until > now()`;

const isVerified = async (accountId: string) => UUID.test(accountId) && Boolean((await getPool('operational').query(
  `SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [accountId])).rowCount);

/** The professionals on call now, the backups last. */
async function roster(): Promise<{ id: string; backup: boolean }[]> {
  return (await getPool('operational').query(
    `SELECT o.account_id AS id, o.is_backup AS backup FROM operational.on_call o JOIN operational.accounts a ON a.id = o.account_id
      WHERE o.active AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL ORDER BY o.is_backup`)).rows;
}
const isOnCall = async (accountId: string) => (await roster()).some((r) => r.id === accountId);

type Tell = (who: string, line: string) => Promise<unknown>;
const tellStaff: Tell = async (who, line) => { await Promise.all([notify(who, 'System', lines.worryWaiting(), null), pushTo(who, line, 'worry')]); };

export type SentAs = 'brother' | 'grootman' | 'crew';
/** onDuty: is any professional on call to see it now? The page says so honestly; the worry is kept either way. */
export type RaiseResult = { ok: true; onDuty: boolean } | { ok: false; reason: 'too_long' | 'not_found' | 'yourself' | 'limit' };

/** He sends one. A repeat of the same send (same ref, same words) is the same report, and is never refused by the limit. */
export async function raiseWorry(input: { accountId: string; aboutHandle: string; note?: string; from: SentAs; clientRef?: string }, tell: Tell = tellStaff): Promise<RaiseResult> {
  const note = String(input.note ?? '').trim();
  if (note.length > cfg.maxLetters) return { ok: false, reason: 'too_long' };
  const about = (await getPool('operational').query(
    `SELECT id FROM operational.accounts WHERE lower(handle) = $1 AND deletion_requested_at IS NULL`, [canonicalHandle(input.aboutHandle)])).rows[0]?.id as string | undefined;
  if (!about) return { ok: false, reason: 'not_found' };
  if (about === input.accountId) return { ok: false, reason: 'yourself' };
  const onCall = (await roster()).filter((r) => r.id !== about); // never the man himself, if he is a professional
  const onDuty = onCall.length > 0;

  const id = randomUUID();
  const ref = input.clientRef && UUID.test(input.clientRef) ? repeatRef(input.clientRef, about, input.accountId, note) : null;
  let stored: { worryId: string; fresh: boolean; holder: string | null };
  const cl = await getPool('clinical').connect();
  try {
    await cl.query('BEGIN');
    // one at a time per man who sends, so several sent together can't each see room under the limit
    await cl.query(`SELECT pg_advisory_xact_lock(hashtext('worry:' || $1::text))`, [input.accountId]);
    const n = (await cl.query(
      `SELECT count(*) FILTER (WHERE client_ref = $2)::int AS same, count(*) FILTER (WHERE at > now() - interval '24 hours')::int AS today
         FROM clinical.worry_reports WHERE raised_by = $1`, [input.accountId, ref])).rows[0] as { same: number; today: number };
    if (n.same || n.today >= cfg.perDay) {
      await cl.query('ROLLBACK');
      return n.same ? { ok: true, onDuty } : { ok: false, reason: 'limit' };
    }
    // the open case about him, or a new one. DO UPDATE takes the row's lock, so it can't be closed while this report is added
    const caseId = randomUUID();
    const c = (await cl.query(
      `INSERT INTO clinical.worries AS w (id, about_ref) VALUES ($1, $2)
       ON CONFLICT (about_ref) WHERE closed_at IS NULL DO UPDATE SET about_ref = w.about_ref
       RETURNING id, CASE WHEN claimed_until > now() THEN claimed_by END AS holder`, [caseId, about])).rows[0];
    await cl.query(
      `INSERT INTO clinical.worry_reports (id, worry_id, raised_by, sent_as, note_enc, client_ref) VALUES ($1, $2, $3, $4, $5, $6)`,
      [id, c.id, input.accountId, input.from, note ? seal(NOTE, id, note) : null, ref]);
    await cl.query('COMMIT');
    stored = { worryId: c.id, fresh: c.id === caseId, holder: c.holder };
  } catch (e) {
    await cl.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { cl.release(); }

  await auditEvent(input.accountId, 'worry.raised', { worryId: stored.worryId });
  // a new case: everyone on call (the backups only when nobody else is). One that is held: its holder. One already waiting: they know
  const first = onCall.filter((r) => !r.backup);
  const who = stored.holder ? [stored.holder] : stored.fresh ? (first.length ? first : onCall).map((r) => r.id) : [];
  const told = await Promise.allSettled(who.map((x) => tell(x, cfg.alertText)));
  if (told.some((t) => t.status === 'rejected')) log.warn('worry_alert_failed', { count: told.length });
  return { ok: true, onDuty };
}

/** What waits, oldest first, for a professional on call. No name and no words before a claim, and never one about himself. */
export async function waitingWorries(expertId: string): Promise<{ id: string; since: Date; reports: number }[]> {
  if (!(await isOnCall(expertId))) return [];
  // ponytail: a plain cap; page it when 200 really wait
  return (await getPool('clinical').query(
    `SELECT w.id, w.opened_at AS since, (SELECT count(*)::int FROM clinical.worry_reports r WHERE r.worry_id = w.id) AS reports
       FROM clinical.worries w WHERE ${WAITING} AND w.about_ref <> $1 ORDER BY w.opened_at, w.id LIMIT 200`, [expertId])).rows;
}

/** The ones he holds now. `unread`: a report came in since he last read it. */
export async function myClaimedWorries(expertId: string): Promise<{ id: string; since: Date; until: Date; unread: boolean }[]> {
  if (!(await isVerified(expertId))) return [];
  return (await getPool('clinical').query(
    `SELECT w.id, w.opened_at AS since, w.claimed_until AS until,
            w.read_at IS NULL OR EXISTS (SELECT 1 FROM clinical.worry_reports r WHERE r.worry_id = w.id AND r.at > w.read_at) AS unread
       FROM clinical.worries w WHERE w.closed_at IS NULL AND w.claimed_by = $1 AND w.claimed_until > now() ORDER BY w.claimed_at, w.id`, [expertId])).rows;
}

/** First to claim, as a help request. 'gone' = not waiting, or not his to claim. 'lockdown': worries nobody holds stay closed until it ends (operator, 25 Dec). */
export async function claimWorry(id: string, expertId: string): Promise<'won' | 'yours' | 'taken' | 'gone' | 'lockdown'> {
  if (!UUID.test(id) || !(await isOnCall(expertId))) return 'gone';
  const cl = getPool('clinical');
  const locked = await worriesLocked();
  const { rowCount } = locked ? { rowCount: 0 } : await cl.query(
    `UPDATE clinical.worries SET claimed_by = $2, claimed_at = now(), claimed_until = now() + make_interval(hours => $3), read_at = NULL
      WHERE id = $1 AND about_ref <> $2 AND ${WAITING}`, [id, expertId, cfg.claimHours]);
  if (rowCount) {
    await auditEvent(expertId, 'worry.claimed', { worryId: id });
    return 'won';
  }
  const now = (await cl.query(`SELECT claimed_by AS by, claimed_until > now() AS live FROM clinical.worries WHERE id = $1 AND about_ref <> $2 AND closed_at IS NULL`, [id, expertId])).rows[0];
  if (locked && now && !now.live) return 'lockdown';
  return !now?.by ? 'gone' : now.by === expertId ? 'yours' : 'taken';
}

export type OpenWorry = { ok: true; about: string | null; reports: { at: Date; from: SentAs; note: string | null }[] }
  | { ok: false; reason: 'reason_required' | 'not_yours' | 'held' | 'lockdown' | 'paused' | 'try_later' };

/** Who it is about and what was written, for the professional holding it. Counted and logged before a word is shown. */
export async function openWorry(input: { id: string; expertId: string; reason: string }): Promise<OpenWorry> {
  const reason = String(input.reason ?? '').trim();
  if (!reason) return { ok: false, reason: 'reason_required' };
  const cl = getPool('clinical');
  const his = async (): Promise<Date | null> => UUID.test(input.id) && (await isVerified(input.expertId))
    ? (await cl.query(`SELECT claimed_at FROM clinical.worries WHERE id = $1 AND ${HIS}`, [input.id, input.expertId])).rows[0]?.claimed_at ?? null : null;
  const since = await his();
  if (!since) return { ok: false, reason: 'not_yours' };
  const d = await beforeDecrypt({ accountId: input.expertId, role: 'expert' }, { kind: 'worry', subject: input.id, reason: reason.slice(0, 200), claimed: true, claimedSince: since });
  if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  // marked read first: a report that arrives after this is newer than read_at, so it can't be closed unread
  const w = (await cl.query(`UPDATE clinical.worries SET read_at = clock_timestamp() WHERE id = $1 AND ${HIS} RETURNING about_ref`, [input.id, input.expertId])).rows[0];
  if (!w) return { ok: false, reason: 'not_yours' };
  const { rows } = await cl.query(`SELECT id, at, sent_as, note_enc FROM clinical.worry_reports WHERE worry_id = $1 ORDER BY at, id`, [input.id]);
  const about = (await getPool('operational').query(`SELECT handle FROM operational.accounts WHERE id = $1`, [w.about_ref])).rows[0]?.handle ?? null;
  return { ok: true, about, reports: rows.map((r) => ({ at: r.at, from: r.sent_as, note: r.note_enc ? open(NOTE, r.id, r.note_enc) : null })) };
}

/** He records that nothing more is needed, and why. Refused while there is a report he has not read. */
export async function closeWorry(input: { id: string; expertId: string; reason: string }): Promise<{ ok: true } | { ok: false; reason: 'reason_required' | 'too_long' | 'not_yours' | 'unread' }> {
  const reason = String(input.reason ?? '').trim();
  if (!reason) return { ok: false, reason: 'reason_required' };
  if (reason.length > cfg.maxLetters) return { ok: false, reason: 'too_long' };
  if (!UUID.test(input.id) || !(await isVerified(input.expertId))) return { ok: false, reason: 'not_yours' };
  const cl = await getPool('clinical').connect();
  try {
    await cl.query('BEGIN');
    // the row's lock first, then a fresh look at the reports: one being added right now is seen, or waits and opens a new case
    const w = (await cl.query(`SELECT read_at FROM clinical.worries WHERE id = $1 AND ${HIS} FOR UPDATE`, [input.id, input.expertId])).rows[0];
    const unread = w && (!w.read_at || (await cl.query(
      `SELECT 1 FROM clinical.worry_reports r JOIN clinical.worries c ON c.id = r.worry_id WHERE c.id = $1 AND r.at > c.read_at LIMIT 1`, [input.id])).rowCount);
    if (!w || unread) {
      await cl.query('ROLLBACK');
      return { ok: false, reason: w ? 'unread' : 'not_yours' };
    }
    await cl.query(`UPDATE clinical.worries SET closed_at = now(), close_reason_enc = $2 WHERE id = $1`, [input.id, seal(CLOSE, input.id, reason)]);
    await cl.query('COMMIT');
  } catch (e) {
    await cl.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { cl.release(); }
  await auditEvent(input.expertId, 'worry.closed', { worryId: input.id });
  return { ok: true };
}

/** He gives it back (he knows the man, or his shift ends). It waits for the others again. */
export async function putBackWorry(id: string, expertId: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const { rowCount } = await getPool('clinical').query(
    `UPDATE clinical.worries SET claimed_by = NULL, claimed_at = NULL, claimed_until = NULL, read_at = NULL WHERE id = $1 AND ${HIS}`, [id, expertId]);
  if (rowCount) await auditEvent(expertId, 'worry.put_back', { worryId: id });
  return Boolean(rowCount);
}

/** MD-14: does an open worry exist about this man? Staff moderators only, and only yes or no. null = not his to ask, himself included. */
export async function worryOpen(aboutId: string, staff: { accountId: string; role: string }): Promise<boolean | null> {
  if (staff.role !== 'moderator' || staff.accountId === aboutId || !UUID.test(aboutId)) return null;
  return Boolean((await getPool('clinical').query(`SELECT 1 FROM clinical.worries WHERE about_ref = $1 AND closed_at IS NULL`, [aboutId])).rowCount);
}

/** His own, for his download (s23): who he was worried about, when, and his words. */
export async function worriesSentBy(accountId: string): Promise<{ about: string | null; at: Date; note: string | null }[]> {
  const { rows } = await getPool('clinical').query(
    `SELECT r.id, r.at, r.note_enc, w.about_ref FROM clinical.worry_reports r JOIN clinical.worries w ON w.id = r.worry_id WHERE r.raised_by = $1 ORDER BY r.at, r.id`, [accountId]);
  const names = new Map((await getPool('operational').query(
    `SELECT id, handle FROM operational.accounts WHERE id = ANY($1::uuid[])`, [rows.map((r) => r.about_ref)])).rows.map((r) => [r.id, r.handle as string]));
  return rows.map((r) => ({ about: names.get(r.about_ref) ?? null, at: r.at, note: r.note_enc ? open(NOTE, r.id, r.note_enc) : null }));
}
