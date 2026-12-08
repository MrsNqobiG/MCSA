import type pg from 'pg';
import { runOnce } from './run-once';
import retention from '../../../config/retention.v0.json';
import { getPool } from './db';
import { decryptField, open as openField } from './crypto';
import { openMood } from './mood-cipher';
import { auditEvent } from './audit';
import { log } from './log';
import { grootmanExport, withdrawAllShares } from './grootman';

/** L402 gate 8 (operator 8 Dec, "Keep, id removed"): the marker that replaces a deleted man's account id on his lines in a
 *  kept help request's care thread (sender_ref is NOT NULL). No account can have it: uuids are generated v4. */
export const NIL_REF = '00000000-0000-0000-0000-000000000000';

/**
 * Data-subject rights (POPIA s23 access, s24 deletion; NODE C3). A reasoned engineering
 * reading, not legal advice. Every rule that is really a legal decision lives in
 * config/retention.v0.json, marked LEGAL-UNSIGNED.
 */
export const deletionGraceDays = (): number => retention.deletionGraceDays;
/** Tests only: the settings object the purge reads (to prove the hold path does what it says). */
export const _retentionSettings = (): { holds: { openCrisisTicket: boolean } } => retention as unknown as { holds: { openCrisisTicket: boolean }; inFlightHelp: string };
/** L402 (operator 6 Dec): the sources of HIS OWN help requests, kept unlinked at the purge. Refuses to start without them. */
const KEEP_SOURCES: string[] = (retention as unknown as { inFlightHelpSources: unknown }).inFlightHelpSources as string[];
if (!Array.isArray(KEEP_SOURCES) || !KEEP_SOURCES.length || !KEEP_SOURCES.every((x) => typeof x === 'string'))
  throw new Error('REFUSING TO START: config/retention.v0.json inFlightHelpSources must list the help-request sources kept at deletion');
// L402 gate 7: one behaviour only, the operator's (29 Nov "let it complete"; 6 Dec "Only his own help requests"). The build
// had added a "delete_all" value nobody asked for that erased his open help requests; any value but this one refuses.
if ((retention as unknown as { inFlightHelp: unknown }).inFlightHelp !== 'keep_unlinked')
  throw new Error('REFUSING TO START: config/retention.v0.json inFlightHelp must be "keep_unlinked" (operator 29 Nov / 6 Dec)');

/** s23 — everything we hold about him, in plain form, for HIM. Never secrets. */
export async function exportData(accountId: string) {
  const op = getPool('operational');
  const cl = getPool('clinical');

  const account = (await op.query(
    `SELECT handle, role, expert_status, created_at, deletion_requested_at FROM operational.accounts WHERE id = $1`, [accountId])).rows[0];
  const profile = (await op.query(`SELECT avatar_recipe, updated_at FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const consentHistory = (await op.query(
    // L133: a once-only Yes is labelled as such (one request, asked in the moment), never read as a standing consent
    `SELECT r.purpose, r.granted, r.at, r.captured_at AS said_at, CASE WHEN r.purpose = 'crisis_request_once' THEN 'asked in the moment, for one help request; not a setting' ELSE NULL END AS note, w.wording FROM operational.consent_records r
       JOIN operational.consent_wordings w ON w.version = r.wording_version
      WHERE r.account_id = $1 ORDER BY r.id`, [accountId])).rows;
  const rooms = (await op.query(`SELECT room_id, joined_at FROM operational.room_members WHERE account_id = $1`, [accountId])).rows;
  // L607: his room settings (A18)
  // L618: his Fireside requests: his own words and the reason he was given
  const firesideRequests = (await op.query(
    `SELECT name, purpose, language, status, reason, created_at AS at, decided_at AS "decidedAt" FROM operational.fireside_requests WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;
  // L608: stickers he sent (the post id, never the post's words)
  const stickers = (await op.query(
    `SELECT post_id AS "postId", category, number, created_at AS at FROM operational.post_stickers WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;
  const roomSettings = (await op.query(
    `SELECT room_id AS "roomId", notify, mood_ring AS "moodRing", show_on_profile AS "showOnProfile", updated_at AS "updatedAt" FROM operational.room_prefs WHERE account_id = $1 ORDER BY room_id`, [accountId])).rows;
  const posts = (await op.query(
    `SELECT id, room_id, body, created_at, deleted_at FROM operational.posts WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;

  const expertProfile = (await op.query(`SELECT profession, years_band, languages, registration_number_enc, submitted_at FROM operational.expert_profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const expertFile = expertProfile ? {
    profession: expertProfile.profession, years: expertProfile.years_band, languages: expertProfile.languages,
    registration: expertProfile.registration_number_enc ? decryptField(expertProfile.registration_number_enc) : null, submittedAt: expertProfile.submitted_at,
    credentials: (await op.query(`SELECT kind, mime, bytes, uploaded_at FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows,
    decisions: (await op.query(`SELECT decision, note, decided_at FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at`, [accountId])).rows
  } : null;
  const reactions = (await op.query(
    `SELECT post_id AS "postId", kind, created_at AS at FROM operational.reactions WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;

  // clinical fields are decrypted here for the data subject himself — counted and logged
  const checkRows = (await cl.query(`SELECT at, mood_enc FROM clinical.checkins WHERE account_ref = $1 ORDER BY at`, [accountId])).rows;
  const checkIns = checkRows.map((r) => ({ at: r.at, mood: openMood(r.mood_enc) }));
  const ticketRows = (await cl.query(
    `SELECT id, created_at, source, status, content_enc FROM clinical.crisis_tickets WHERE raised_by = $1 ORDER BY created_at`, [accountId])).rows;
  // L394 (gate): how each of his closed requests was closed (the clinical outcome is his information; it lives only here)
  const closes = new Map((await cl.query(
    `SELECT ticket_id, meta->>'outcome' AS outcome, at FROM clinical.ticket_events WHERE kind = 'closed' AND ticket_id = ANY($1::uuid[])`,
    [ticketRows.map((t) => t.id)])).rows.map((e) => [e.ticket_id, { outcome: e.outcome, at: e.at }]));
  const helpRequests = ticketRows.map((r) => ({ id: r.id, at: r.created_at, source: r.source, status: r.status, text: r.content_enc ? decryptField(r.content_enc) : null, closed: closes.get(r.id) ?? null }));
  // #44: the care thread of every ticket he raised — his lines AND the expert's replies to him, labelled by role, never the
  // expert's identity. The whole thread is deleted with his ticket (s24), so the whole thread is his to see (s23).
  // ⟦LAWYER: confirm the s23 scope of a counsellor's replies⟧
  const careRows = (await cl.query(
    `SELECT m.id, m.ticket_id, m.sender_role, m.created_at, m.body_enc
       FROM clinical.care_messages m JOIN clinical.crisis_tickets t ON t.id = m.ticket_id
      WHERE t.raised_by = $1 ORDER BY m.created_at, m.id`, [accountId])).rows;
  const careMessages = careRows.map((r) => ({ ticketId: r.ticket_id, from: r.sender_role === 'member' ? 'you' : 'the on-call expert', at: r.created_at, text: openField('care.message.content', r.id, r.body_enc) }));
  const reviewed = (await cl.query(
    `SELECT post_ref, created_at, categories, status FROM clinical.review_items WHERE account_ref = $1 ORDER BY created_at`, [accountId])).rows;

  // "Every access to your data is logged and you can read that log" (the design's S2 copy)
  const refs = [accountId, ...ticketRows.map((t) => t.id)];
  const accessLog = (await getPool('audit').query(
    // L378 (gate LEGAL-1): for his OWN refused staff attempts, the route and method the entry holds (never another's meta).
    // L402 gate 8 (#27; operator 29 Nov: "keep every event but de-dup in the VIEW, not the log"): every member can add
    // refusals without limit, so the export groups HIS refusals by route, method and day with a count (`times`), latest
    // first; nothing is cut (the counts add up to every entry). Every other entry is listed on its own (times = 1).
    `SELECT at, event_type, by_you, route, method, times FROM (
       SELECT id, at, event_type, (actor = $1) AS by_you, NULL::text AS route, NULL::text AS method, 1 AS times
         FROM audit.log
        WHERE (actor = $1 OR meta->>'ticketId' = ANY($2) OR meta->>'accountRef' = $1)
          AND NOT (actor = $1 AND event_type = 'staff.area_refused')
       UNION ALL
       SELECT max(id), max(at), 'staff.area_refused', true, meta->>'route', meta->>'method', count(*)::int
         FROM audit.log
        WHERE actor = $1 AND event_type = 'staff.area_refused'
        GROUP BY meta->>'route', meta->>'method', (at AT TIME ZONE 'Africa/Johannesburg')::date
     ) l ORDER BY id DESC`, [accountId, refs])).rows; // L380 gate: his own record is never cut

  const grootman = await grootmanExport(accountId); // L433 — his mentorship and the goals he chose to share (s23)

  await auditEvent(accountId, 'subject.access_export', { checkIns: checkIns.length, helpRequests: helpRequests.length, careMessages: careMessages.length });
  return {
    generatedAt: new Date().toISOString(),
    notice: 'This is everything Men’s Conference SA holds about this handle. Analytics are de-identified when captured, so there is nothing of yours to list there.',
    account, profile, consentHistory, rooms, roomSettings, posts, reactions, stickers, firesideRequests, checkIns, helpRequests, careMessages,
    postsShownToAReviewer: reviewed, grootman,
    accessLog
  };
}

/**
 * s24 step 1 — the request: recorded, every session revoked at once. L402 gate 8 (operator 8 Dec): a second request
 * keeps the FIRST due date (it never moves a marked purge or restarts the grace period), and every goal he shares is
 * withdrawn now ("Stop sharing at once"; "Stay stopped on cancel").
 */
export async function requestDeletion(accountId: string): Promise<void> {
  const op = getPool('operational');
  await op.query(`UPDATE operational.accounts SET deletion_requested_at = COALESCE(deletion_requested_at, now()) WHERE id = $1`, [accountId]);
  await withdrawAllShares(accountId);
  await op.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]);
  await auditEvent(accountId, 'subject.deletion_requested', { graceDays: retention.deletionGraceDays });
}

/**
 * Cancels a pending deletion. L402 gate 7: only a deletion still pending and not yet begun is cancelled ('cancelled',
 * audited); once the purge has marked the account ('started') it always finishes; with nothing pending, nothing changes.
 * Never audited as a cancellation that did not happen.
 */
export async function cancelDeletion(accountId: string): Promise<'cancelled' | 'nothing_pending' | 'started'> {
  const r = await getPool('operational').query(
    `UPDATE operational.accounts SET deletion_requested_at = NULL
      WHERE id = $1 AND deletion_requested_at IS NOT NULL AND purge_started_at IS NULL RETURNING id`, [accountId]);
  if (r.rowCount) {
    await auditEvent(accountId, 'subject.deletion_cancelled', {});
    return 'cancelled';
  }
  // read-only: why not (the purge has begun and will finish, or nothing was pending)
  const why = await getPool('operational').query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND purge_started_at IS NOT NULL`, [accountId]);
  return why.rowCount ? 'started' : 'nothing_pending';
}

/**
 * s24 step 2 — the purge, run by the server's housekeeping interval. Eligibility check
 * first (NODE C3), then a documented cascade: clinical rows by pseudonymous ref, then the
 * account row, whose ON DELETE CASCADE removes sessions, recovery codes, consent records,
 * profile, room memberships and posts. Analytics hold no identifier by construction, so
 * there is nothing to find there. The audit log is append-only and keeps only events
 * against a now-meaningless uuid. Deletion is irreversible — hence the gate.
 */
export async function purgeDueDeletions(now: Date = new Date()): Promise<{ purged: string[]; held: string[]; failed: string[] }> {
  // L96: one purge at a time across every process (the run-once lock on the operational store).
  // L376: inside that lock, each account is purged ON ITS OWN, so a failure never leaves a store half-deleted and
  // unaudited: its clinical rows (idempotent), then its account row (one statement on the pool, committed alone), then its
  // own audit entry. Before, every account row was deleted inside the lock's one transaction and audited after it
  // committed, so one error rolled back the whole batch's identities while their clinical rows were already gone.
  const run = await runOnce('operational', 'deletion-purge', (lock) => purgeOnce(lock, now));
  if (!run.ran) return { purged: [], held: [], failed: [] };
  const { purged, held, failed } = run.result;
  if (purged.length || held.length || failed.length) log.info('deletion_sweep', { count: purged.length });
  if (failed.length) log.error('deletion_sweep_failed', { count: failed.length });
  return { purged, held, failed };
}

async function purgeOnce(lock: pg.PoolClient, now: Date): Promise<{ purged: string[]; held: string[]; failed: string[] }> {
  const cl = getPool('clinical');
  const op = getPool('operational'); // NOT the lock's client: each account's delete commits on its own
  const cutoff = new Date(now.getTime() - retention.deletionGraceDays * 24 * 60 * 60 * 1000);
  const due = (await lock.query(
    `SELECT id FROM operational.accounts WHERE deletion_requested_at IS NOT NULL AND deletion_requested_at <= $1`, [cutoff])).rows;
  const purged: string[] = [], held: string[] = [], failed: string[] = [];
  for (const { id } of due) {
    let step = 'connect';
    // L402 gate 7: the account row is locked and re-checked, then MARKED (purge_started_at) and committed before any of
    // his records is touched. A cancellation that lands before the mark wins (nothing is deleted); one that lands after
    // it is refused (cancelDeletion), so a later failure can never leave him a live account with half his records gone:
    // every sweep finishes a marked account. Getting the connection is inside the try, so a full pool or a restart fails
    // THIS account (audited, retried next sweep) and the loop goes on to the next one.
    let opc: pg.PoolClient | undefined;
    try {
      opc = await op.connect();
      step = 'hold_check';
      await opc.query('BEGIN');
      const still = await opc.query(
        `SELECT purge_started_at IS NOT NULL AS started FROM operational.accounts
          WHERE id = $1 AND deletion_requested_at IS NOT NULL AND deletion_requested_at <= $2 FOR UPDATE`, [id, cutoff]);
      if (!still.rowCount) { await opc.query('ROLLBACK'); continue; } // cancelled meanwhile: nothing touched
      if (retention.holds.openCrisisTicket && !still.rows[0].started) {
        const live = await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1 AND status <> 'closed' LIMIT 1`, [id]);
        if (live.rowCount) {
          await opc.query('ROLLBACK');
          held.push(id);
          await auditEvent('system', 'subject.deletion_held', { accountRef: id, reason: 'open_crisis_ticket' });
          continue;
        }
      }
      step = 'mark';
      await opc.query(`UPDATE operational.accounts SET purge_started_at = COALESCE(purge_started_at, now()) WHERE id = $1`, [id]);
      await opc.query('COMMIT');
      step = 'sessions';
      // no live session of his can add a row while his clinical records are purged (committed at once)
      await op.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [id]);
      step = 'clinical';
      // L402 gate 7: no 'tickets_unlinked {accountRef, count}' event: it told the permanent log how many open help
      // requests this account still had. subject.deleted already records the deletion.
      await purgeClinical(id);
      // L402 gate 8 (operator 8 Dec, "Refuse sign-in"): from the mark on, no sign-in, recovery or session works for him,
      // but a request that read his session just before the mark can still commit a clinical row after the pass above.
      // A final pass, right before the account row goes, takes it; while either pass fails the account stays due.
      step = 'clinical_final';
      await purgeClinical(id);
      step = 'identity';
      await op.query(`DELETE FROM operational.accounts WHERE id = $1 AND purge_started_at IS NOT NULL`, [id]);
      purged.push(id);
      await auditEvent('system', 'subject.deleted', { accountRef: id });
    } catch {
      await opc?.query('ROLLBACK').catch(() => {});
      // ids and the step only: never the error text (it can carry values) and never content. The account stays due,
      // so the next sweep finishes it; the clinical deletes are safe to repeat.
      failed.push(id);
      await auditEvent('system', 'subject.deletion_failed', { accountRef: id, step });
    } finally {
      opc?.release();
    }
  }
  return { purged, held, failed };
}

/**
 * His clinical records, in ONE clinical transaction with his ticket rows locked first (L402 gate: under READ COMMITTED a
 * close committing during a single snapshot statement could be judged wrongly). L381 (operator 29 Nov, "let it
 * complete") + L402 (operator 6 Dec, "Only his own help requests"): his own help requests that are not closed live on,
 * UNLINKED (raised_by NULL, as a signed-out request is), so an expert still gets them; every other ticket of his goes,
 * with its events. The audit log still holds his account uuid beside a kept ticket's id
 * (append-only: not erased there; HONESTY_REPORT).
 */
async function purgeClinical(id: string): Promise<void> {
  const c = await getPool('clinical').connect();
  try {
    await c.query('BEGIN');
    // L402 gate 7: each pass is ONE statement under one snapshot: his ticket rows locked, his own open help requests kept
    // unlinked, every other row of his deleted; the keep test is IS TRUE / IS NOT TRUE, so a NULL can never leave a row
    // neither kept nor deleted (data-modifying CTEs run whether or not the SELECT reads them). A row added while it ran
    // (by a session that was still live) is caught by the next pass; if rows still appear after four passes, the step
    // fails and the account stays due for the next sweep.
    for (let pass = 0; ; pass++) {
      const r = (await c.query(
        `WITH ci AS (DELETE FROM clinical.checkins WHERE account_ref = $1 RETURNING 1),
              ri AS (DELETE FROM clinical.review_items WHERE account_ref = $1 RETURNING 1),
              mine AS (SELECT id, status, source FROM clinical.crisis_tickets WHERE raised_by = $1 FOR UPDATE),
              k AS (UPDATE clinical.crisis_tickets t SET raised_by = NULL FROM mine
                     WHERE t.id = mine.id AND (mine.status <> 'closed' AND mine.source = ANY($2)) IS TRUE RETURNING t.id),
              -- L402 gate 8 (operator 8 Dec, "Keep, id removed"): his lines in ANY thread still naming him (a kept request's,
              -- or one already unlinked by an earlier pass) stay for the expert, with the nil marker for his account id
              cm AS (UPDATE clinical.care_messages SET sender_ref = $3::uuid
                      WHERE sender_role = 'member' AND sender_ref = $1 RETURNING 1),
              d AS (DELETE FROM clinical.crisis_tickets t USING mine
                     WHERE t.id = mine.id AND (mine.status <> 'closed' AND mine.source = ANY($2)) IS NOT TRUE RETURNING t.id)
         SELECT ((SELECT count(*) FROM ci) + (SELECT count(*) FROM ri) + (SELECT count(*) FROM mine) + (SELECT count(*) FROM cm))::int AS touched`,
        [id, KEEP_SOURCES, NIL_REF])).rows[0];
      if (r.touched === 0) break; // nothing of his was left at this pass's snapshot
      if (pass === 3) throw new Error('purge_not_settled');
    }
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
