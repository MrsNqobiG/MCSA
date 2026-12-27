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
 * Reaching him (HP-06, PR-12; operator, 19 Oct): the one holding the worry can ask him, once, "Someone from MCSA would like to check
 * in. Open to it?". It ships OFF (askOn). Only his yes opens a private thread (care.ts), after his consent is stored; "not now" ends
 * it. He is never told there was a worry. His side has its own id for the question, so no log or page of his names the case.
 *
 * NOT built: the same question after a rally request or an unasked ticket; what a professional does when he does not answer
 * (the plan's guess, writing to him in the thread, would be contact without his yes: for the clinician); reminders; how urgent a worry is.
 */
import { randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import cfg from '../../../config/worried.v0.json';
import { getPool } from './db';
import { seal, open } from './crypto';
import { auditEvent } from './audit';
import { beforeDecrypt, worriesLocked } from './decrypt-guard';
import { canonicalHandle } from './handle';
import { repeatRef } from './care';
import { recordOnceConsent } from './identity';
import { lines, notify } from './notifications';
import { log } from './log';
import { roster, tellOfRequests, tellStaff, tellThem, whoHears, type Tell } from './on-call';
import { CHECK_IN, auditRaised, checkInLeaseSeconds, insertTicket, type Raised } from './triage';

const NOTE = 'worry.note.content';
const CLOSE = 'worry.close.content';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WAITING = `closed_at IS NULL AND (claimed_by IS NULL OR claimed_until <= now())`;
const HIS = `closed_at IS NULL AND claimed_by = $2 AND claimed_until > now()`;

const isOnCall = async (accountId: string) => (await roster()).some((r) => r.id === accountId);
const isVerified = async (accountId: string) => UUID.test(accountId) && Boolean((await getPool('operational').query(
  `SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [accountId])).rowCount);

/** staff: a reviewer's "Invite him to talk" (PR-10). No daily limit, and only decideReview sends it. */
export type SentAs = 'brother' | 'grootman' | 'crew' | 'staff';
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

  const ref = input.clientRef && UUID.test(input.clientRef) ? repeatRef(input.clientRef, about, input.accountId, note) : null;
  let stored: StoredWorry;
  const cl = await getPool('clinical').connect();
  try {
    await cl.query('BEGIN');
    // one at a time per man who sends, so several sent together can't each see room under the limit
    await cl.query(`SELECT pg_advisory_xact_lock(hashtext('worry:' || $1::text))`, [input.accountId]);
    const n = (await cl.query(
      `SELECT count(*) FILTER (WHERE client_ref = $2)::int AS same, count(*) FILTER (WHERE at > now() - interval '24 hours')::int AS today
         FROM clinical.worry_reports WHERE raised_by = $1 AND sent_as <> 'staff'`, [input.accountId, ref])).rows[0] as { same: number; today: number };
    if (n.same || (input.from !== 'staff' && n.today >= cfg.perDay)) {
      await cl.query('ROLLBACK');
      return n.same ? { ok: true, onDuty } : { ok: false, reason: 'limit' };
    }
    stored = await addWorry(cl, { by: input.accountId, about, note, from: input.from, ref });
    await cl.query('COMMIT');
  } catch (e) {
    await cl.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { cl.release(); }

  await worryStored(input.accountId, stored, tell);
  return { ok: true, onDuty };
}

export type StoredWorry = { worryId: string; holder: string | null };
/** The report itself, inside the caller's transaction: with the open case about him, or a new one. */
export async function addWorry(cl: PoolClient, r: { by: string; about: string; note: string; from: SentAs; ref: string | null }): Promise<StoredWorry> {
  const id = randomUUID();
  // DO UPDATE takes the row's lock, so the case can't be closed while this report is added
  const c = (await cl.query(
    `INSERT INTO clinical.worries AS w (id, about_ref) VALUES ($1, $2)
     ON CONFLICT (about_ref) WHERE closed_at IS NULL DO UPDATE SET about_ref = w.about_ref
     RETURNING id, CASE WHEN claimed_until > now() THEN claimed_by END AS holder`, [randomUUID(), r.about])).rows[0];
  await cl.query(
    `INSERT INTO clinical.worry_reports (id, worry_id, raised_by, sent_as, note_enc, client_ref) VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, c.id, r.by, r.from, r.note ? seal(NOTE, id, r.note) : null, r.ref]);
  return { worryId: c.id, holder: c.holder };
}
/** After that transaction. One that is held: its holder is told. One that waits: everyone on call, unless they were told of it lately. */
export async function worryStored(by: string, w: StoredWorry, tell: Tell = tellStaff): Promise<void> {
  await auditEvent(by, 'worry.raised', { worryId: w.worryId });
  if (w.holder) await tellThem([w.holder], tell);
  else await alertWaiting(tell, { id: w.worryId });
}

/**
 * A waiting worry never sits with nobody told. A round (a line in the app, and their phones) is due when there was none yet, its claim ran
 * out since, the last is alertAgainHours old, or everyone whose phone took it has gone off call. When no phone took it, only the phones are
 * tried again, every alertRetryMinutes. One alert to each professional however many wait, never about himself. Never throws.
 */
export async function alertWaiting(tell: Tell = tellStaff, only: { id?: string; not?: string } = {}): Promise<void> {
  try {
    const cl = getPool('clinical');
    const rows = (await cl.query(
      `SELECT id, about_ref AS about, told_to AS phones, (told_at IS NULL OR told_at < claimed_until OR told_at <= now() - make_interval(hours => $1)) AS round,
              tried_at <= now() - make_interval(mins => $3) AS retry
         FROM clinical.worries WHERE ${WAITING} AND ($2::uuid IS NULL OR id = $2)`, [cfg.alertAgainHours, only.id ?? null, cfg.alertRetryMinutes])).rows as { id: string; about: string; phones: string[]; round: boolean | null; retry: boolean | null }[];
    if (!rows.length) return;
    const on = await roster(), there = new Set(on.map((r) => r.id));
    const hears = (d: (typeof rows)[number]) => ({ id: d.id, who: whoHears(on, [d.about, only.not ?? null]) });
    const isRound = (d: (typeof rows)[number]) => d.round || (d.phones.length > 0 && !d.phones.some((x) => there.has(x)));
    await tellAbout(rows.filter(isRound).map(hears), tell, false);
    await tellAbout(rows.filter((d) => !isRound(d) && !d.phones.length && d.retry).map(hears), tell, true);
  } catch { log.warn('worry_alert_failed', { count: 0 }); }
}
async function tellAbout(due: { id: string; who: string[] }[], tell: Tell, again: boolean): Promise<void> {
  const all = [...new Set(due.flatMap((d) => d.who))];
  if (!all.length) return;
  const { told, phones } = await tellThem(all, tell, again);
  // nobody was told at all: nothing is kept, so the next check tries the whole round again
  for (const d of due) if (d.who.some((x) => told.includes(x))) await getPool('clinical').query(
    `UPDATE clinical.worries SET told_at = CASE WHEN $3 THEN told_at ELSE now() END, tried_at = now(), told_to = $2::uuid[] WHERE id = $1`, [d.id, d.who.filter((x) => phones.includes(x)), again]);
  if (!phones.length) log.warn('worry_alert_no_phone', { count: due.length });
}

/** He has just gone on call: he is told if a worry or a request for help waits, whoever was told before him. Never throws. */
export async function tellNewOnCall(expertId: string, tell: Tell = tellStaff): Promise<void> {
  try {
    const cl = getPool('clinical');
    const ids = (await cl.query(`SELECT id FROM clinical.worries WHERE ${WAITING} AND about_ref <> $1`, [expertId])).rows.map((r) => r.id);
    // a request for help that waits, too: one given back while nobody else was on call has alerted nobody
    const asks = (await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE status IN ('open', 'broadcast', 'fallback') AND raised_by IS DISTINCT FROM $1 LIMIT 1`, [expertId])).rowCount;
    if (!ids.length && !asks) return;
    const { told, phones } = await tellThem([expertId], tell);
    if (told.length) await cl.query(`UPDATE clinical.worries SET told_at = COALESCE(told_at, now()), tried_at = now(), told_to = array_remove(told_to, $3::uuid) || $2::uuid[] WHERE id = ANY($1::uuid[])`, [ids, phones, expertId]);
  } catch { log.warn('worry_alert_failed', { count: 0 }); }
}

/** For the admins: worries that wait while no phone of anyone on call has taken the alert. A number and a time, nothing about anyone. */
export async function worriesUnheard(): Promise<{ count: number; since: Date | null }> {
  return (await getPool('clinical').query(`SELECT count(*)::int AS count, min(opened_at) AS since FROM clinical.worries WHERE ${WAITING} AND told_to = '{}'`)).rows[0];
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
export type AskStatus = { sentAt: Date; seenAt: Date | null; answer: 'yes' | 'no' | null; ticketId: string | null };
export async function myClaimedWorries(expertId: string): Promise<{ id: string; since: Date; until: Date; unread: boolean; ask: AskStatus | null }[]> {
  if (!(await isVerified(expertId))) return [];
  const { rows } = await getPool('clinical').query(
    `SELECT w.id, w.opened_at AS since, w.claimed_until AS until, w.asked_at, w.seen_at, w.answer, w.ticket_id,
            w.read_at IS NULL OR EXISTS (SELECT 1 FROM clinical.worry_reports r WHERE r.worry_id = w.id AND r.at > w.read_at) AS unread
       FROM clinical.worries w WHERE w.closed_at IS NULL AND w.claimed_by = $1 AND w.claimed_until > now() ORDER BY w.claimed_at, w.id`, [expertId]);
  return rows.map((r) => ({ id: r.id, since: r.since, until: r.until, unread: r.unread,
    ask: r.asked_at ? { sentAt: r.asked_at, seenAt: r.seen_at, answer: r.answer, ticketId: r.ticket_id } : null }));
}

/** First to claim, as a help request. 'gone' = not waiting, or not his to claim. 'lockdown': worries nobody holds stay closed until it ends (operator, 25 Dec). */
export async function claimWorry(id: string, expertId: string): Promise<'won' | 'yours' | 'taken' | 'gone' | 'lockdown'> {
  if (!UUID.test(id) || !(await isOnCall(expertId))) return 'gone';
  const cl = getPool('clinical');
  const locked = await worriesLocked();
  const { rowCount } = locked ? { rowCount: 0 } : await cl.query(
    `UPDATE clinical.worries SET claimed_by = $2, claimed_at = now(), claimed_until = now() + make_interval(hours => $3), read_at = NULL, told_to = '{}'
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

/** F311: everything he holds waits for the others again: he is leaving, or is no professional here any more. The next check (alertWaiting) tells them. */
export async function putBackAll(expertId: string): Promise<string[]> {
  const ids = (await getPool('clinical').query(
    `UPDATE clinical.worries SET claimed_by = NULL, claimed_at = NULL, claimed_until = NULL, read_at = NULL, told_at = NULL, told_to = '{}'
      WHERE closed_at IS NULL AND claimed_by = $1 AND claimed_until > now() RETURNING id`, [expertId])).rows.map((r) => r.id as string);
  for (const id of ids) await auditEvent(expertId, 'worry.put_back', { worryId: id, reason: 'left' });
  return ids;
}
/** F311: as sweepLeavers does for requests for help (F293, triage.ts). If the accounts can't be read it throws, and nothing is taken from anybody. */
export async function sweepWorryLeavers(): Promise<number> {
  const by = (await getPool('clinical').query(`SELECT DISTINCT claimed_by AS id FROM clinical.worries WHERE closed_at IS NULL AND claimed_until > now()`)).rows.map((r) => r.id as string);
  if (!by.length) return 0;
  const stay = new Set((await getPool('operational').query(
    `SELECT id FROM operational.accounts WHERE id = ANY($1::uuid[]) AND role = 'expert' AND expert_status = 'verified' AND deletion_requested_at IS NULL`, [by])).rows.map((r) => r.id as string));
  let n = 0;
  for (const id of by) if (!stay.has(id)) n += (await putBackAll(id)).length;
  return n;
}

/** He gives it back (he knows the man, or his shift ends). It waits for the others again. */
export async function putBackWorry(id: string, expertId: string, tell: Tell = tellStaff): Promise<boolean> {
  if (!UUID.test(id)) return false;
  const { rowCount } = await getPool('clinical').query(
    `UPDATE clinical.worries SET claimed_by = NULL, claimed_at = NULL, claimed_until = NULL, read_at = NULL, told_at = NULL, told_to = '{}' WHERE id = $1 AND ${HIS}`, [id, expertId]);
  if (rowCount) {
    await auditEvent(expertId, 'worry.put_back', { worryId: id });
    await alertWaiting(tell, { id, not: expertId });
  }
  return Boolean(rowCount);
}

/** HP-06: the one holding it asks him, once per worry, and only after reading it. 'too_soon': he was asked lately about another. */
export async function askHim(input: { id: string; expertId: string }): Promise<{ ok: true } | { ok: false; reason: 'off' | 'not_yours' | 'unread' | 'already_asked' | 'too_soon' | 'gone' }> {
  if (!cfg.askOn) return { ok: false, reason: 'off' };
  if (!UUID.test(input.id) || !(await isVerified(input.expertId))) return { ok: false, reason: 'not_yours' };
  const cl = getPool('clinical');
  const w = (await cl.query(`SELECT about_ref, read_at, asked_at FROM clinical.worries WHERE id = $1 AND ${HIS}`, [input.id, input.expertId])).rows[0];
  if (!w) return { ok: false, reason: 'not_yours' };
  if (!w.read_at) return { ok: false, reason: 'unread' };
  if (w.asked_at) return { ok: false, reason: 'already_asked' };
  if (!(await getPool('operational').query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND deletion_requested_at IS NULL`, [w.about_ref])).rowCount) return { ok: false, reason: 'gone' };
  if ((await cl.query(`SELECT 1 FROM clinical.worries WHERE about_ref = $1 AND id <> $3 AND asked_at > now() - make_interval(days => $2)`, [w.about_ref, cfg.askAgainDays, input.id])).rowCount) return { ok: false, reason: 'too_soon' };
  // one open case per man, so this one row is the whole race
  const { rowCount } = await cl.query(`UPDATE clinical.worries SET ask_id = $3, asked_at = now() WHERE id = $1 AND ${HIS} AND asked_at IS NULL`, [input.id, input.expertId, randomUUID()]);
  if (!rowCount) return { ok: false, reason: 'already_asked' };
  await auditEvent(input.expertId, 'worry.asked', { worryId: input.id });
  await notify(w.about_ref, 'System', lines.checkIn(), null, 'check_in');
  return { ok: true };
}

/** The question waiting for him, for his page; null = none. Showing it marks it seen, so call it only when he opens that page. */
export async function myCheckInAsk(accountId: string): Promise<{ id: string; at: Date; question: string } | null> {
  if (!cfg.askOn || !UUID.test(accountId)) return null;
  const r = (await getPool('clinical').query(
    `UPDATE clinical.worries SET seen_at = COALESCE(seen_at, now()) WHERE about_ref = $1 AND closed_at IS NULL AND asked_at IS NOT NULL AND answer IS NULL
     RETURNING ask_id, asked_at`, [accountId])).rows[0];
  return r ? { id: r.ask_id, at: r.asked_at, question: cfg.ask.question } : null;
}

export type CheckInAnswer = { ok: true; answer: 'yes' | 'no'; ticketId: string | null } | { ok: false; reason: 'gone' | 'try_again' };
/**
 * His answer. Yes: his consent is stored first, then one thread opens, with the professional holding the worry now, or in the
 * queue when nobody does. Not now: nothing opens, and he may still say yes while the case is open. A yes is ended by him, in the thread.
 * The page shows the help numbers whatever this answers.
 */
export async function answerCheckIn(input: { accountId: string; id: string; answer: 'yes' | 'no' }, tell: Tell = tellStaff): Promise<CheckInAnswer> {
  if (!cfg.askOn || !UUID.test(input.id) || !UUID.test(input.accountId)) return { ok: false, reason: 'gone' };
  const open = `ask_id = $1 AND about_ref = $2 AND closed_at IS NULL`;
  const pool = getPool('clinical');
  if (!(await pool.query(`SELECT 1 FROM clinical.worries WHERE ${open}`, [input.id, input.accountId])).rowCount) return { ok: false, reason: 'gone' };
  if (input.answer === 'yes') {
    try { await recordOnceConsent(input.accountId, 'check_in_yes', input.id, null); } catch { return { ok: false, reason: 'try_again' }; }
  }
  let raised: Raised | null = null, holder: string | null = null;
  const cl = await pool.connect();
  try {
    await cl.query('BEGIN');
    const w = (await cl.query(
      `SELECT id, answer, ticket_id, CASE WHEN claimed_until > now() THEN claimed_by END AS holder FROM clinical.worries WHERE ${open} FOR UPDATE`, [input.id, input.accountId])).rows[0];
    if (!w || w.answer === 'yes' || w.answer === input.answer) {
      await cl.query('ROLLBACK');
      return w ? { ok: true, answer: w.answer, ticketId: w.ticket_id } : { ok: false, reason: 'gone' };
    }
    if (input.answer === 'yes') {
      raised = await insertTicket(cl, { raisedBy: input.accountId, source: 'manual', hint: 'check_in_yes', clientRef: input.id });
      holder = w.holder;
      await cl.query(
        `UPDATE clinical.crisis_tickets SET derived_from = $2, status = CASE WHEN $3::uuid IS NULL THEN status ELSE 'claimed' END, claimed_by = $3::uuid,
                claimed_at = CASE WHEN $3::uuid IS NULL THEN NULL ELSE now() END, lease_until = CASE WHEN $3::uuid IS NULL THEN NULL ELSE now() + make_interval(secs => $4) END
          WHERE id = $1`, [raised.ticketId, CHECK_IN, holder, checkInLeaseSeconds()]);
      if (holder) await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'claimed', $2)`, [raised.ticketId, JSON.stringify({ expertId: holder })]);
    }
    await cl.query(`UPDATE clinical.worries SET answer = $2, answered_at = now(), ticket_id = $3 WHERE id = $1`, [w.id, input.answer, raised?.ticketId ?? null]);
    await cl.query('COMMIT');
  } catch (e) {
    await cl.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { cl.release(); }
  // his own entry never names the case: his log is his to read
  await auditEvent(input.accountId, 'check_in.answered', raised ? { ticketId: raised.ticketId } : {});
  if (!raised) return { ok: true, answer: 'no', ticketId: null };
  await auditRaised(input.accountId, raised);
  if (holder) {
    await auditEvent(holder, 'ticket.claimed', { ticketId: raised.ticketId });
    await tellThem([holder], tell);
  } else await tellOfRequests([raised.ticketId], tell);
  return { ok: true, answer: 'yes', ticketId: raised.ticketId };
}

/** For his download (s23): each time he was asked, and what he said. Nothing of the worry behind it. */
export async function checkInsOffered(accountId: string): Promise<{ askedAt: Date; openedAt: Date | null; answer: string | null; answeredAt: Date | null }[]> {
  return (await getPool('clinical').query(
    `SELECT asked_at AS "askedAt", seen_at AS "openedAt", answer, answered_at AS "answeredAt" FROM clinical.worries WHERE about_ref = $1 AND asked_at IS NOT NULL ORDER BY asked_at`, [accountId])).rows;
}

/** MD-14: does an open worry exist about this man? Staff moderators only, and only yes or no. null = not his to ask, himself included. */
export async function worryOpen(aboutId: string, staff: { accountId: string; role: string }): Promise<boolean | null> {
  if (staff.role !== 'moderator' || staff.accountId === aboutId || !UUID.test(aboutId)) return null;
  return Boolean((await getPool('clinical').query(`SELECT 1 FROM clinical.worries WHERE about_ref = $1 AND closed_at IS NULL`, [aboutId])).rowCount);
}

/** His own, for his download (s23): who he was worried about, when, and his words. */
export async function worriesSentBy(accountId: string): Promise<{ about: string | null; at: Date; note: string | null }[]> {
  const { rows } = await getPool('clinical').query(
    `SELECT r.id, r.at, r.note_enc, w.about_ref FROM clinical.worry_reports r JOIN clinical.worries w ON w.id = r.worry_id WHERE r.raised_by = $1 AND r.sent_as <> 'staff' ORDER BY r.at, r.id`, [accountId]);
  const names = new Map((await getPool('operational').query(
    `SELECT id, handle FROM operational.accounts WHERE id = ANY($1::uuid[])`, [rows.map((r) => r.about_ref)])).rows.map((r) => [r.id, r.handle as string]));
  return rows.map((r) => ({ about: names.get(r.about_ref) ?? null, at: r.at, note: r.note_enc ? open(NOTE, r.id, r.note_enc) : null }));
}
