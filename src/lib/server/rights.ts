import type pg from 'pg';
import { runOnce } from './run-once';
import retention from '../../../config/retention.v0.json';
import { getPool } from './db';
import { decryptField, open as openField } from './crypto';
import { openMood } from './mood-cipher';
import { auditEvent } from './audit';
import { log } from './log';
import { grootmanExport } from './grootman';
import { myQuestions } from './ask-expert';
import { worriesSentBy } from './worried';

/**
 * Data-subject rights (POPIA s23 access, s24 deletion; NODE C3). A reasoned engineering
 * reading, not legal advice. Every rule that is really a legal decision lives in
 * config/retention.v0.json, marked LEGAL-UNSIGNED.
 */
export const deletionGraceDays = (): number => retention.deletionGraceDays;

/** s23 — everything we hold about him, in plain form, for HIM. Never secrets. */
export async function exportData(accountId: string) {
  const op = getPool('operational');
  const cl = getPool('clinical');

  const account = (await op.query(
    `SELECT handle, role, expert_status, created_at, deletion_requested_at FROM operational.accounts WHERE id = $1`, [accountId])).rows[0];
  const profile = (await op.query(`SELECT avatar_recipe, province, updated_at FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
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
  // U9: posts he saved (A17): the post id and when, never the post's words (as stickers)
  const saved = (await op.query(
    `SELECT post_id AS "postId", saved_at AS at FROM operational.saved_posts WHERE account_id = $1 ORDER BY saved_at`, [accountId])).rows;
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
  // SG4: phones he added for staff alerts (never the push address, which could be used to send to it)
  const staffAlerts = {
    phones: (await op.query(`SELECT label, created_at AS "addedAt", sent_at AS "lastAlertAt", accepted_at AS "acceptedAt", shown_at AS "shownAt", opened_at AS "openedAt", gone_at AS "stoppedAt" FROM operational.staff_alert_devices WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows,
    sms: (await op.query(`SELECT phone_enc FROM operational.staff_alert_phones WHERE account_id = $1`, [accountId])).rows.map((r) => decryptField(r.phone_enc))[0] ?? null
  };
  const reactions = (await op.query(
    `SELECT post_id AS "postId", kind, created_at AS at FROM operational.reactions WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;

  // clinical fields are decrypted here for the data subject himself — counted and logged
  const checkRows = (await cl.query(`SELECT at, mood_enc, on_map FROM clinical.checkins WHERE account_ref = $1 ORDER BY at`, [accountId])).rows;
  const checkIns = checkRows.map((r) => ({ at: r.at, mood: openMood(r.mood_enc), countedOnMap: r.on_map }));
  const ticketRows = (await cl.query(
    `SELECT id, created_at, source, status, content_enc FROM clinical.crisis_tickets WHERE raised_by = $1 ORDER BY created_at`, [accountId])).rows;
  const helpRequests = ticketRows.map((r) => ({ id: r.id, at: r.created_at, source: r.source, status: r.status, text: r.content_enc ? decryptField(r.content_enc) : null }));
  // #44: the care thread of every ticket he raised — his lines AND the expert's replies to him, labelled by role, never the
  // expert's identity. The whole thread is deleted with his ticket (s24), so the whole thread is his to see (s23).
  // ⟦LAWYER: confirm the s23 scope of a counsellor's replies⟧
  const careRows = (await cl.query(
    `SELECT m.id, m.ticket_id, m.sender_role, m.created_at, m.body_enc
       FROM clinical.care_messages m JOIN clinical.crisis_tickets t ON t.id = m.ticket_id
      WHERE t.raised_by = $1 ORDER BY m.created_at, m.id`, [accountId])).rows;
  const careMessages = careRows.map((r) => ({ ticketId: r.ticket_id, from: r.sender_role === 'member' ? 'you' : 'the on-call expert', at: r.created_at, text: openField('care.message.content', r.id, r.body_enc) }));
  const expertQuestions = await myQuestions(accountId); // his questions and the answers he was given (s23)
  const worriesYouSent = await worriesSentBy(accountId);
  const reviewed = (await cl.query(
    `SELECT post_ref, created_at, categories, status FROM clinical.review_items WHERE account_ref = $1 ORDER BY created_at`, [accountId])).rows;

  // "Every access to your data is logged and you can read that log" (the design's S2 copy)
  const refs = [accountId, ...ticketRows.map((t) => t.id)];
  const accessLog = (await getPool('audit').query(
    `SELECT at, event_type, (actor = $1) AS by_you FROM audit.log
      WHERE actor = $1 OR meta->>'ticketId' = ANY($2) OR meta->>'accountRef' = $1
      ORDER BY id DESC LIMIT 500`, [accountId, refs])).rows;

  const grootman = await grootmanExport(accountId); // L433 — his mentorship and the goals he chose to share (s23)

  await auditEvent(accountId, 'subject.access_export', { checkIns: checkIns.length, helpRequests: helpRequests.length, careMessages: careMessages.length, expertQuestions: expertQuestions.length, worriesYouSent: worriesYouSent.length });
  return {
    generatedAt: new Date().toISOString(),
    notice: 'This is what Men’s Conference SA holds about this handle, except what notListed describes. Analytics are de-identified when captured, so there is nothing of yours to list there.',
    account, profile, consentHistory, rooms, roomSettings, posts, reactions, stickers, saved, firesideRequests, checkIns, helpRequests, careMessages, expertQuestions, worriesYouSent,
    // the same words for every man, so they say nothing about him: naming a worry here could show him who sent it ⟦LAWYER-UNSIGNED: s23⟧ ⟦COPY-UNREVIEWED⟧
    notListed: 'If someone told our on-call team he was worried about you, that is not listed here, to protect the man who told us. This note is the same for everyone.',
    postsShownToAReviewer: reviewed, grootman, expertFile, staffAlerts,
    accessLog
  };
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
export async function purgeDueDeletions(now: Date = new Date()): Promise<{ purged: string[]; held: string[] }> {
  // L96: one purge at a time across every process. The lock is held by the OPERATIONAL transaction while the clinical
  // rows are removed on their own pool (two stores, two credentials); audit entries follow the commit, once each.
  const run = await runOnce('operational', 'deletion-purge', (op) => purgeOnce(op, now));
  if (!run.ran) return { purged: [], held: [] };
  const { purged, held } = run.result;
  for (const id of held) await auditEvent('system', 'subject.deletion_held', { accountRef: id, reason: 'open_crisis_ticket' });
  for (const id of purged) await auditEvent('system', 'subject.deleted', { accountRef: id });
  if (purged.length || held.length) log.info('deletion_sweep', { count: purged.length });
  return { purged, held };
}

async function purgeOnce(op: pg.PoolClient, now: Date): Promise<{ purged: string[]; held: string[] }> {
  const cl = getPool('clinical');
  const cutoff = new Date(now.getTime() - retention.deletionGraceDays * 24 * 60 * 60 * 1000);
  const due = (await op.query(
    `SELECT id FROM operational.accounts WHERE deletion_requested_at IS NOT NULL AND deletion_requested_at <= $1`, [cutoff])).rows;
  const purged: string[] = [], held: string[] = [];
  for (const { id } of due) {
    if (retention.holds.openCrisisTicket) {
      const live = await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1 AND status <> 'closed' LIMIT 1`, [id]);
      if (live.rowCount) {
        held.push(id);
        continue;
      }
    }
    await cl.query(`DELETE FROM clinical.checkins WHERE account_ref = $1`, [id]);
    await cl.query(`DELETE FROM clinical.review_items WHERE account_ref = $1`, [id]);
    await cl.query(`DELETE FROM clinical.expert_questions WHERE asked_by = $1`, [id]);
    await cl.query(`DELETE FROM clinical.worry_reports WHERE raised_by = $1`, [id]); // his words go; a worry he sent about another man stays open
    await cl.query(`DELETE FROM clinical.worries WHERE about_ref = $1`, [id]); // its reports cascade
    await cl.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [id]); // ticket_events cascade
    await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [id]);
    purged.push(id);
  }
  return { purged, held };
}
