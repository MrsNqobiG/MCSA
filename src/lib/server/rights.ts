import type pg from 'pg';
import { runOnce } from './run-once';
import retention from '../../../config/retention.v0.json';
import { getPool } from './db';
import { decryptField } from './crypto';
import { auditEvent } from './audit';
import { log } from './log';

/**
 * Data-subject rights (POPIA s23 access, s24 deletion; NODE C3). A reasoned engineering
 * reading, not legal advice. Every rule that is really a legal decision lives in
 * config/retention.v0.json, marked LEGAL-UNSIGNED.
 */
export const deletionGraceDays = (): number => retention.deletionGraceDays;

/** s23 — everything we hold about him, in plain form, for HIM. Never secrets. */
async function exportHead(accountId: string) {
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
  const checkIns = checkRows.map((r) => ({ at: r.at, mood: decryptField(r.mood_enc) }));
  const ticketRows = (await cl.query(
    `SELECT id, created_at, source, status, content_enc FROM clinical.crisis_tickets WHERE raised_by = $1 ORDER BY created_at`, [accountId])).rows;
  const helpRequests = ticketRows.map((r) => ({ id: r.id, at: r.created_at, source: r.source, status: r.status, text: r.content_enc ? decryptField(r.content_enc) : null }));
  const reviewed = (await cl.query(
    `SELECT post_ref, created_at, categories, status FROM clinical.review_items WHERE account_ref = $1 ORDER BY created_at`, [accountId])).rows;

  // "Every access to your data is logged and you can read that log" (the design's S2 copy)
  const refs = [accountId, ...ticketRows.map((t) => t.id)];
  await auditEvent(accountId, 'subject.access_export', { checkIns: checkIns.length, helpRequests: helpRequests.length });
  return {
    head: {
      generatedAt: new Date().toISOString(),
      notice: EXPORT_NOTICE,
      account, profile, consentHistory, rooms, posts, reactions, checkIns, helpRequests,
      // L398 (gate: pre-existing since b6ecb37): an expert's own professional file was built here and then left out
      ...(expertFile ? { expertFile } : {}),
      postsShownToAReviewer: reviewed
    },
    refs
  };
}

/**
 * His access log, newest first, read in keyset pages (L395 gate CORR-B/CRISIS-2/ARCH-4: one unbounded query could time
 * out on a long history or hold it all in the server that also answers crisis requests). His own record is never cut:
 * every row is delivered, page by page. For his OWN refused staff attempts, the route and method the entry holds (L378
 * gate LEGAL-1, never another's meta), and for an hour past his 30 the count of the rest (L395).
 */
async function* accessLogPages(accountId: string, refs: string[], pageSize: number) {
  let last: string | null = null;
  for (;;) {
    // L398 (gate): each of the three ways an entry is his has its own index (migration 0041), so every page is three
    // short index reads, never a walk of the whole log under the 8 s statement limit
    const rows: Record<string, unknown>[] = (await getPool('audit').query(
      `WITH mine AS (
         (SELECT id FROM audit.log WHERE actor = $1 AND ($3::bigint IS NULL OR id < $3::bigint) ORDER BY id DESC LIMIT $4)
         UNION
         (SELECT id FROM audit.log WHERE meta ? 'ticketId' AND meta->>'ticketId' = ANY($2) AND ($3::bigint IS NULL OR id < $3::bigint) ORDER BY id DESC LIMIT $4)
         UNION
         (SELECT id FROM audit.log WHERE meta ? 'accountRef' AND meta->>'accountRef' = $1 AND ($3::bigint IS NULL OR id < $3::bigint) ORDER BY id DESC LIMIT $4)
       )
       SELECT l.id, COALESCE((l.meta->>'originalAt')::timestamptz, l.at) AS at, l.event_type, (l.actor = $1) AS by_you,
              CASE WHEN l.actor = $1 AND l.event_type = 'staff.area_refused' THEN l.meta->>'route' END AS route,
              CASE WHEN l.actor = $1 AND l.event_type = 'staff.area_refused' THEN l.meta->>'method' END AS method,
              CASE WHEN l.actor = $1 AND l.event_type = 'staff.area_refused_more' THEN (l.meta->>'count')::int END AS count,
              CASE WHEN l.actor = $1 AND l.event_type = 'staff.area_refused_more' THEN l.meta->>'from' END AS "from",
              CASE WHEN l.actor = $1 AND l.event_type = 'staff.area_refused_more' THEN l.meta->>'to' END AS "to"
         FROM audit.log l JOIN (SELECT id FROM mine ORDER BY id DESC LIMIT $4) m ON m.id = l.id
        ORDER BY l.id DESC`, [accountId, refs, last, pageSize])).rows;
    if (!rows.length) return;
    last = String(rows[rows.length - 1].id);
    yield rows.map(({ id: _id, ...r }) => r);
    if (rows.length < pageSize) return;
  }
}

const EXPORT_NOTICE = 'This is everything Men’s Conference SA holds about this handle. Analytics are de-identified when captured, so there is nothing of yours to list there. Each entry shows when it happened, even if it was written to the log later. Some recent entries may not show yet: ones the server is still waiting to write, and refused staff-page requests that are kept as an hourly count instead of one by one. If the server stopped suddenly, a few of these may be missing.'; // ⟦COPY-UNREVIEWED⟧ L395 (gate LEGAL-C), L401 (gate: both cases; a sudden stop can lose some)

/** s23 — everything we hold about him, in plain form, for HIM. Never secrets. Whole, in memory (tests and small callers). */
export async function exportData(accountId: string, { pageSize = 1000 } = {}) {
  const { head, refs } = await exportHead(accountId);
  const accessLog: Record<string, unknown>[] = [];
  for await (const page of accessLogPages(accountId, refs, pageSize)) accessLog.push(...page);
  return { ...head, accessLog };
}

/** The same JSON, streamed: the access log is written page by page, never held whole (the download route uses this). */
export async function exportStream(accountId: string, { pageSize = 1000 } = {}): Promise<ReadableStream<Uint8Array>> {
  const { head, refs } = await exportHead(accountId);
  const enc = new TextEncoder();
  const pages = accessLogPages(accountId, refs, pageSize);
  let first = true, started = false;
  return new ReadableStream<Uint8Array>({
    async pull(ctl) {
      if (!started) { started = true; ctl.enqueue(enc.encode(JSON.stringify(head, null, 2).replace(/\n}$/, ',\n  "accessLog": [\n'))); return; }
      try {
        const next = await pages.next();
        if (next.done) { ctl.enqueue(enc.encode('\n  ]\n}\n')); ctl.close(); return; }
        const text = next.value.map((r) => '    ' + JSON.stringify(r)).join(',\n');
        ctl.enqueue(enc.encode((first ? '' : ',\n') + text));
        first = false;
      } catch {
        log.error('export_stream_failed', {});
        ctl.error(new Error('export_stream_failed')); // a cut download is never a valid file that looks whole
      }
    },
    async cancel() { await pages.return(undefined); }
  });
}

/** s24 step 1 — the request: recorded, every session revoked at once. */
export async function requestDeletion(accountId: string): Promise<void> {
  const op = getPool('operational');
  await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [accountId]);
  await op.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]);
  await auditEvent(accountId, 'subject.deletion_requested', { graceDays: retention.deletionGraceDays });
}

export async function cancelDeletion(accountId: string): Promise<void> {
  await getPool('operational').query(`UPDATE operational.accounts SET deletion_requested_at = NULL WHERE id = $1`, [accountId]);
  await auditEvent(accountId, 'subject.deletion_cancelled', {});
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
    let step = 'hold_check';
    try {
      if (retention.holds.openCrisisTicket) {
        const live = await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1 AND status <> 'closed' LIMIT 1`, [id]);
        if (live.rowCount) {
          held.push(id);
          await auditEvent('system', 'subject.deletion_held', { accountRef: id, reason: 'open_crisis_ticket' });
          continue;
        }
      }
      step = 'clinical';
      await cl.query(`DELETE FROM clinical.checkins WHERE account_ref = $1`, [id]);
      await cl.query(`DELETE FROM clinical.review_items WHERE account_ref = $1`, [id]);
      await cl.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [id]); // ticket_events cascade
      step = 'identity';
      await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [id]);
      purged.push(id);
      await auditEvent('system', 'subject.deleted', { accountRef: id });
    } catch {
      // ids and the step only: never the error text (it can carry values) and never content. The account stays due,
      // so the next sweep finishes it; the clinical deletes are safe to repeat.
      failed.push(id);
      await auditEvent('system', 'subject.deletion_failed', { accountRef: id, step });
    }
  }
  return { purged, held, failed };
}
