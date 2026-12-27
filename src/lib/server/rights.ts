import { createHash, randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { netExport } from './net';
import { practiceOf } from './practice';
import { accessLogFor } from './access-log';
import { countsDefault, mutedMen } from './mutes';
import { askedExport, bookingsExport, forgetBookingNotices } from './booking-followups';
import { backersExport } from './plan-backers';
import { talkExport } from './talk';
import { listBlocked, receiptsOn } from './dm';
import { myNotes } from './contact';
import { fundExport, keepYesesOf } from './brothers-fund';
import type pg from 'pg';
import { runOnce } from './run-once';
import { handBackAll } from './triage';
import { tellOfRequests } from './on-call';
import retention from '../../../config/retention.v0.json';
import { getPool } from './db';
import { decryptField, open as openField } from './crypto';
import { openMood } from './mood-cipher';
import { auditEvent } from './audit';
import { log } from './log';
import { recordFailOpen } from './metrics';
import { grootmanExport } from './grootman';
import { myQuestions } from './ask-expert';
import { forgetPapers } from './experts';
import { alertWaiting, checkInsOffered, putBackAll, worriesSentBy } from './worried';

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
  const profile = (await op.query(`SELECT avatar_recipe, scene, shown_province AS "provinceOnProfile", province AS "provinceForTheMap", languages, updated_at FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const consentHistory = (await op.query(
    // L133: a once-only Yes is labelled as such (one request, asked in the moment), never read as a standing consent
    `SELECT r.purpose, r.granted, r.at, r.captured_at AS said_at, CASE WHEN r.purpose = 'crisis_request_once' THEN 'asked in the moment, for one help request; not a setting' WHEN r.purpose = 'check_in_yes' THEN 'asked in the moment, for one check-in; not a setting' ELSE NULL END AS note, w.wording FROM operational.consent_records r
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
    `SELECT id, room_id, body, visibility, created_at, edited_at, replies_closed, show_counts, rally_answer, rally_answered_at, rally_opened_at, rally_declined_at, deleted_at, wiped_at FROM operational.posts WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;

  // F1: his own earlier words, kept when he edited a post (shown to nobody but him and a staff moderator)
  const postEdits = (await op.query(
    `SELECT post_id AS "postId", old_body AS before, edited_at AS at FROM operational.post_edits WHERE account_id = $1 ORDER BY edited_at`, [accountId])).rows;

  // F2: what he posted on the walls beyond the post itself, and his shoutouts both ways (his words, and words written to him)
  const daysShowedUp = (await op.query(`SELECT day::text FROM operational.show_up_days WHERE account_id = $1 ORDER BY day`, [accountId])).rows.map((r) => r.day as string); // F3
  // F5: what moderators decided about him and what he asked back; who decided is never named, as on his own screens
  const staffNotices = (await op.query(
    `SELECT n.kind, n.target_kind AS "about", n.room_id AS "roomId", n.reason, n.note, n.until_at AS "until", n.created_at AS at, n.undone_at AS "undoneAt",
            l.created_at AS "secondLookAskedAt", l.answers, l.note AS "yourNote", l.outcome, l.outcome_reason AS "outcomeReason", l.decided_at AS "answeredAt"
       FROM operational.staff_notices n LEFT JOIN operational.second_looks l ON l.notice_id = n.id WHERE n.account_id = $1 ORDER BY n.created_at`, [accountId])).rows;
  // F7: his crews, in his own choices; never the other men in them
  const rowsOf = async (sql: string) => (await op.query(sql, [accountId])).rows;
  const crews = {
    joined: await rowsOf(`SELECT w.name, m.crew_id AS "crewId", m.agreed_at AS "agreedAt", m.charter_version AS "charterVersion", m.hide_row AS "hideRow", m.mute_nudges AS "muteNudges", m.awards_since AS "awardsOnSince", m.stay_until::text AS "stayAsWeAreUntil", m.wants_move_at AS "askedToMoveAt" FROM operational.crew_members m JOIN operational.crews w ON w.id = m.crew_id WHERE m.account_id = $1 ORDER BY m.agreed_at`),
    asked: await rowsOf(`SELECT name, theme, language, huddle_time AS "huddleTime", province, extra_line AS "extraLine", status, reason, captured_at AS at FROM operational.crews WHERE requested_by = $1 ORDER BY captured_at`),
    waiting: await rowsOf(`SELECT theme, language, huddle_time AS "huddleTime", province, captured_at AS at FROM operational.crew_waits WHERE account_id = $1`),
    goalsPicked: await rowsOf(`SELECT crew_id AS "crewId", week::text, goal FROM operational.crew_goals WHERE set_by = $1 ORDER BY week`),
    goalsDone: await rowsOf(`SELECT crew_id AS "crewId", week::text FROM operational.crew_goal_ticks WHERE account_id = $1 ORDER BY week`),
    huddles: await rowsOf(`SELECT crew_id AS "crewId", day::text, first_at AS "from", last_at AS "to" FROM operational.crew_huddle_presence WHERE account_id = $1 ORDER BY day`),
    huddlesNotOpened: await rowsOf(`SELECT crew_id AS "crewId", day::text FROM operational.crew_huddle_passes WHERE account_id = $1 ORDER BY day`),
    huddlesOpenedOrClosed: await rowsOf(`SELECT crew_id AS "crewId", day::text, opener_id = $1 AS "yourTurn", CASE WHEN closed_by = $1 THEN closed_at END AS "closedAt" FROM operational.crew_huddles WHERE $1 IN (opener_id, closed_by) ORDER BY day`),
    awards: await rowsOf(`SELECT crew_id AS "crewId", month::text, name FROM operational.crew_awards WHERE account_id = $1 ORDER BY month`),
    awardsSuggested: await rowsOf(`SELECT crew_id AS "crewId", month::text, name FROM operational.crew_award_picks WHERE from_id = $1 ORDER BY month`),
    missedYouSent: await rowsOf(`SELECT crew_id AS "crewId", week::text FROM operational.crew_nudges WHERE from_id = $1 ORDER BY week`)
  };
  const manPower = {
    switch: (await rowsOf(`SELECT is_on AS "on", changed_at AS "changedAt" FROM operational.man_power WHERE account_id = $1`))[0] ?? null,
    earned: await rowsOf(`SELECT day::text, kind, points, earned_at AS at FROM operational.man_power_earned WHERE account_id = $1 ORDER BY day, kind`)
  };
  const challenges = {
    parts: await rowsOf(`SELECT challenge_id AS "challengeId", part, CASE p.side WHEN 'from' THEN c.from_room ELSE c.to_room END AS "roomId", p.captured_at AS at FROM operational.challenge_parts p JOIN operational.fireside_challenges c ON c.id = p.challenge_id WHERE p.account_id = $1 ORDER BY p.captured_at`),
    sent: await rowsOf(`SELECT id AS "challengeId", from_room AS "fromRoomId", to_room AS "toRoomId", theme, sent_at AS at FROM operational.fireside_challenges WHERE sent_by = $1 ORDER BY sent_at`),
    accepted: await rowsOf(`SELECT id AS "challengeId", starts_at AS at FROM operational.fireside_challenges WHERE accepted_by = $1 ORDER BY starts_at`),
    letGo: await rowsOf(`SELECT challenge_id AS "challengeId", captured_at AS at FROM operational.challenge_hidden WHERE account_id = $1 ORDER BY captured_at`)
  };
  const milestones = (await op.query(`SELECT kind, reached_on::text AS "reachedOn" FROM operational.milestones WHERE account_id = $1 ORDER BY reached_on`, [accountId])).rows;
  const wins = (await op.query(
    `SELECT w.post_id AS "postId", w.theme, w.others_can_try AS "othersCanTry" FROM operational.post_wins w JOIN operational.posts p ON p.id = w.post_id WHERE p.account_id = $1 ORDER BY p.created_at`, [accountId])).rows;
  const winsTried = (await op.query(`SELECT post_id AS "postId", captured_at AS at FROM operational.win_tries WHERE account_id = $1 ORDER BY captured_at`, [accountId])).rows;
  const answersMarkedHelpful = (await op.query(`SELECT answer_id AS "postId", captured_at AS at FROM operational.helpful_marks WHERE marked_by = $1 ORDER BY captured_at`, [accountId])).rows;
  const shoutouts = (await op.query(
    `SELECT CASE WHEN s.from_id = $1 THEN 'sent' ELSE 'received' END AS direction, a.handle AS "otherMan", s.line, s.reason, s.shown_on AS "shownOn", s.created_at AS at
       FROM operational.shoutouts s JOIN operational.accounts a ON a.id = CASE WHEN s.from_id = $1 THEN s.to_id ELSE s.from_id END
      WHERE $1 IN (s.from_id, s.to_id) ORDER BY s.created_at`, [accountId])).rows;

  const welcomeCard = (await op.query(`SELECT show_rooms, shared_at, taken_back_at FROM operational.welcome_cards WHERE account_id = $1`, [accountId])).rows[0] ?? null; // F11
  const welcomes = (await op.query(
    `SELECT CASE WHEN s.from_id = $1 THEN 'sent' ELSE 'received' END AS direction, a.handle, s.said_at AS at FROM operational.welcome_says s
       JOIN operational.accounts a ON a.id = CASE WHEN s.from_id = $1 THEN s.to_id ELSE s.from_id END WHERE $1 IN (s.from_id, s.to_id) ORDER BY s.said_at`, [accountId])).rows;
  const planCosigns = await backersExport(accountId); // F12
  const whatYouWroteToTheTeam = await myNotes(accountId, null); // F38
  const brothersFund = await fundExport(accountId); // F15
  const talkRequests = await talkExport(accountId); // F17
  const bookings = await bookingsExport(accountId); // F21: these were missing from a copy that says it is everything
  const messagesYouWrote = (await op.query( // F17: his own words; what other men wrote to him is theirs, and stays in his inbox
    `SELECT m.id, a.handle AS "to", m.body, m.created_at AS at, m.edited_at AS "editedAt" FROM operational.dm_messages m JOIN operational.dm_threads t ON t.id = m.thread_id
       JOIN operational.accounts a ON a.id = CASE WHEN t.a_id = $1 THEN t.b_id ELSE t.a_id END WHERE m.sender_id = $1 AND m.deleted_at IS NULL ORDER BY m.created_at`, [accountId])).rows;
  const messagesBeforeEdits = (await op.query(`SELECT message_id AS "messageId", old_body AS before, edited_at AS at FROM operational.dm_edits WHERE account_id = $1 ORDER BY edited_at`, [accountId])).rows; // F18
  const messagesYouDeleted = (await op.query(`SELECT id, created_at AS at, deleted_at AS "deletedAt" FROM operational.dm_messages WHERE sender_id = $1 AND deleted_at IS NOT NULL ORDER BY deleted_at`, [accountId])).rows;
  const conversationsRemoved = (await op.query(
    `SELECT a.handle AS "with", d.removed_at AS "upTo" FROM operational.dm_removed d JOIN operational.dm_threads t ON t.id = d.thread_id
       JOIN operational.accounts a ON a.id = CASE WHEN t.a_id = $1 THEN t.b_id ELSE t.a_id END WHERE d.account_id = $1 ORDER BY d.removed_at`, [accountId])).rows;
  const readReceipts = await receiptsOn(accountId);
  const menYouMuted = await mutedMen(accountId); // F19
  const countsShownOnNewPosts = await countsDefault(accountId);
  const menYouBlocked = await listBlocked(accountId);
  const expertProfile = (await op.query(`SELECT profession, years_band, languages, registration_number_enc, submitted_at FROM operational.expert_profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const expertFile = expertProfile ? {
    profession: expertProfile.profession, years: expertProfile.years_band, languages: expertProfile.languages,
    registration: expertProfile.registration_number_enc ? decryptField(expertProfile.registration_number_enc) : null, submittedAt: expertProfile.submitted_at,
    credentials: (await op.query(`SELECT kind, original_name AS "fileName", mime, bytes, uploaded_at FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows,
    decisions: (await op.query(`SELECT decision, note, decided_at FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at`, [accountId])).rows
  } : null;
  // SG4: phones he added for staff alerts (never the push address, which could be used to send to it)
  const staffAlerts = {
    phones: (await op.query(`SELECT label, created_at AS "addedAt", sent_at AS "lastAlertAt", accepted_at AS "acceptedAt", shown_at AS "shownAt", opened_at AS "openedAt", gone_at AS "stoppedAt" FROM operational.staff_alert_devices WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows,
    sms: (await op.query(`SELECT phone_enc FROM operational.staff_alert_phones WHERE account_id = $1`, [accountId])).rows.map((r) => decryptField(r.phone_enc))[0] ?? null
  };
  const reactions = (await op.query(
    `SELECT post_id AS "postId", kind, created_at AS at FROM operational.reactions WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;

  // L805: these were missing from a file that says it is everything. A report is what HE said; what staff decided is not told here, as it is not told on his screens
  const reportsYouMade = await rowsOf(`SELECT target_kind AS "about", target_ref AS "which", room_id AS "roomId", reason AS "yourWords", created_at AS at FROM operational.reports WHERE reporter_account_id = $1 ORDER BY created_at`);
  const lessons = await rowsOf(`SELECT track_id AS "lesson", done, updated_at AS "updatedAt" FROM operational.lesson_progress WHERE account_id = $1 ORDER BY track_id`);
  const ralliesYouAskedFor = await rowsOf(`SELECT post_id AS "postId", created_at AS at FROM operational.rally_requests WHERE account_id = $1 ORDER BY created_at`);
  const notifications = await rowsOf(`SELECT kind, text, created_at AS at, read_at AS "readAt" FROM operational.notifications WHERE account_id = $1 ORDER BY created_at`);
  // that they are there, and when they were used: never the codes or the keys themselves
  const signIn = {
    twoStepSince: (await rowsOf(`SELECT mfa_enrolled_at AS at FROM operational.accounts WHERE id = $1`))[0]?.at ?? null,
    recoveryCodes: await rowsOf(`SELECT used_at AS "usedAt" FROM operational.recovery_codes WHERE account_id = $1 ORDER BY used_at NULLS LAST`),
    passkeys: await rowsOf(`SELECT label, created_at AS "addedAt", last_used_at AS "lastUsedAt" FROM operational.webauthn_credentials WHERE account_id = $1 ORDER BY created_at`)
  };
  const staffDuty = {
    // a professional's sessions, never whose they were: that a man booked one is his health information
    timeBookedWithYou: await rowsOf(`SELECT mode, day, time, starts_at AS "startsAt", status, created_at AS "askedAt", decided_at AS "decidedAt" FROM operational.bookings WHERE expert_account_id = $1 ORDER BY created_at`),
    onCall: (await rowsOf(`SELECT active, is_backup AS "backup" FROM operational.on_call WHERE account_id = $1`))[0] ?? null,
    readingPaused: await rowsOf(`SELECT held_at AS "from", released_at AS "until" FROM operational.staff_holds WHERE account_id = $1 ORDER BY held_at`)
  };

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
    `SELECT m.id, m.ticket_id, m.sender_role, m.created_at, m.body_enc, m.kind
       FROM clinical.care_messages m JOIN clinical.crisis_tickets t ON t.id = m.ticket_id
      WHERE t.raised_by = $1 ORDER BY m.created_at, m.id`, [accountId])).rows;
  const careMessages = careRows.map((r) => ({ ticketId: r.ticket_id, from: r.sender_role === 'member' ? 'you' : 'the on-call expert', at: r.created_at, kind: r.kind, text: openField('care.message.content', r.id, r.body_enc) }));
  const expertQuestions = await myQuestions(accountId); // his questions and the answers he was given (s23)
  const yourNet = await netExport(accountId);
  const practiceShifts = await practiceOf(accountId);
  const worriesYouSent = await worriesSentBy(accountId);
  const checkInsOfferedToYou = await checkInsOffered(accountId);
  // PR-18: that a note exists, and when. Its words are staff's words about him: whether they belong here is the lawyer's ⟦LAWYER-UNSIGNED: s23⟧
  const staffNotes = (await cl.query(
    `SELECT n.at, n.kind FROM clinical.ticket_notes n JOIN clinical.crisis_tickets t ON t.id = n.ticket_id WHERE t.raised_by = $1 ORDER BY n.at`, [accountId])).rows;
  const reviewed = (await cl.query(
    `SELECT post_ref, created_at, categories, status, outcome, outcome_note_enc IS NOT NULL AS note FROM clinical.review_items WHERE account_ref = $1 ORDER BY created_at`, [accountId])).rows;

  // F35: the same list as "Who has seen your record" (N33), so the file and the page can't differ: role, why and when, never a name
  const whoHasSeenYourRecord = (await accessLogFor(accountId)).map(({ at, who, purpose }) => ({ at, line: `${who} ${purpose}.` }));
  // what the audit log holds that he did himself, or that happened to his help requests
  const refs = [accountId, ...ticketRows.map((t) => t.id)];
  const accessLog = (await getPool('audit').query(
    `SELECT at, event_type, (actor = $1) AS by_you FROM audit.log
      WHERE actor = $1 OR meta->>'ticketId' = ANY($2) OR meta->>'accountRef' = $1
      ORDER BY id DESC LIMIT 500`, [accountId, refs])).rows;

  const grootman = await grootmanExport(accountId); // L433 — his mentorship and the goals he chose to share (s23)

  await auditEvent(accountId, 'subject.access_export', { checkIns: checkIns.length, helpRequests: helpRequests.length, careMessages: careMessages.length, expertQuestions: expertQuestions.length, worriesYouSent: worriesYouSent.length });
  return {
    generatedAt: new Date().toISOString(),
    notice: 'This is everything Men’s Conference SA holds about this handle. Analytics are de-identified when captured, so there is nothing of yours to list there. If another man told staff something that involves you, that part is left out to protect him. Private messages other men wrote to you are in your inbox, not in this copy. If a man blocks or mutes another, that is in his own copy and never in the other man’s.',
    yourNet, practiceShifts, account, profile, consentHistory, rooms, roomSettings, posts, postEdits, reactions, stickers, saved, wins, winsTried, answersMarkedHelpful, shoutouts, welcomeCard, welcomes, planCosigns, brothersFund, whatYouWroteToTheTeam, talkRequests, timeYouBooked: bookings, messagesYouWrote, messagesBeforeEdits, messagesYouDeleted, conversationsRemoved, readReceipts, countsShownOnNewPosts, menYouMuted, menYouBlocked, crews, manPower, challenges, daysShowedUp, milestones, staffNotices, firesideRequests, checkIns, helpRequests, careMessages, expertQuestions, worriesYouSent, checkInsOffered: checkInsOfferedToYou,
    questionsAskedOnce: await askedExport(accountId),
    reportsYouMade, lessons, ralliesYouAskedFor, notifications, signIn, staffDuty,
    // the same words for every man, so they say nothing about him: naming a worry here could show him who sent it ⟦LAWYER-UNSIGNED: s23⟧ ⟦COPY-UNREVIEWED⟧
    notListed: 'If someone told our on-call team he was worried about you, that is not listed here, to protect the man who told us. This note is the same for everyone.',
    notesStaffWroteAboutYourRequests: staffNotes, aboutThoseNotes: 'You see here that a note was written, not its words. Ask us if you want to read them.',
    postsShownToAReviewer: reviewed, grootman, expertFile, staffAlerts,
    whoHasSeenYourRecord, accessLog
  };
}

/** s24 step 1 — the request: recorded, every session revoked at once. Asking again keeps his first date (F34). */
export async function requestDeletion(accountId: string, ref?: string): Promise<void> {
  const client = await getPool('operational').connect();
  let back: Awaited<ReturnType<typeof handBackAll>> = [], worries: string[] = [];
  try {
    await client.query('BEGIN'); // F36: the deletion, his phone's code and the end of his sessions are one change
    const me = await client.query(`UPDATE operational.accounts SET deletion_requested_at = COALESCE(deletion_requested_at, now()), deletion_ref_hash = COALESCE($2, deletion_ref_hash) WHERE id = $1 RETURNING role`, [accountId, ref ? refHash(ref) : null]);
    await client.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]);
    // F293: before this is final, so a planned deletion never leaves a man with a professional who has gone. If it can't be done, no deletion
    // is planned; if the last step then fails, the requests are back with the team all the same
    if (me.rows[0]?.role === 'expert') { back = await handBackAll(accountId); worries = await putBackAll(accountId); } // F311: a worry about a man too
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
    await tellOfRequests(back.filter((b) => b.severity_tier !== 1).map((b) => b.id), undefined, { not: accountId }); // it never throws
    if (worries.length) await alertWaiting(undefined, { not: accountId }); // nor does this
  }
  await auditEvent(accountId, 'subject.deletion_requested', { graceDays: retention.deletionGraceDays });
}

const refHash = (ref: string) => createHash('sha256').update(ref).digest('hex');
/** F36 (ST-23): is a deletion made with this phone's code planned right now? Says nothing about whose. */
export async function deletionPlanned(ref: string): Promise<boolean> {
  return (await getPool('operational').query(`SELECT 1 FROM operational.accounts WHERE deletion_ref_hash = $1 AND deletion_requested_at IS NOT NULL`, [refHash(ref)])).rowCount === 1;
}

/** F34: when a deletion he asked for becomes final (null: none) */
export async function deletesOn(accountId: string): Promise<string | null> {
  const r = (await getPool('operational').query(
    `SELECT (deletion_requested_at + make_interval(days => $2))::text AS at FROM operational.accounts WHERE id = $1`, [accountId, retention.deletionGraceDays])).rows[0];
  return r?.at ?? null;
}

/** false: too late, the purge has begun or is done */
export async function cancelDeletion(accountId: string): Promise<boolean> {
  const r = await getPool('operational').query(`UPDATE operational.accounts SET deletion_requested_at = NULL, deletion_ref_hash = NULL WHERE id = $1 AND purge_started_at IS NULL`, [accountId]);
  if (!r.rowCount) return false;
  await auditEvent(accountId, 'subject.deletion_cancelled', {});
  return true;
}

/**
 * s24 step 2 — the purge, run by the server's housekeeping interval, on its day whatever is open (operator, 30 Nov: "Erase on
 * schedule"). A documented cascade: clinical rows by pseudonymous ref (purgeClinical says what stays, without his name), then the
 * account row, whose ON DELETE CASCADE removes sessions, recovery codes, consent records,
 * profile, room memberships and posts. Analytics hold no identifier by construction, so
 * there is nothing to find there. The audit log is append-only and keeps only events
 * against a now-meaningless uuid. Deletion is irreversible.
 */
/** F294: the server's own runs erase an account this long after its door was closed; without it (tests) the two follow each other at once. */
export const purgeSettleMinutes = (): number => retention.purgeSettleMinutes;
export async function purgeDueDeletions(now: Date = new Date(), settleMinutes = 0): Promise<{ purged: string[]; failed: number }> {
  // L96: one purge at a time across every process: the job's lock is held while each account goes on its own.
  const run = await runOnce('operational', 'deletion-purge', () => purgeOnce(now, settleMinutes));
  if (!run.ran) return { purged: [], failed: 0 };
  const { purged, failed, why } = run.result;
  if (purged.length) log.info('deletion_sweep', { count: purged.length });
  if (failed) { log.error('deletion_sweep_failed', { count: failed, reason: [...why].join(' ') }); recordFailOpen('deletion_sweep_failed'); } // tried again at the next run
  return { purged, failed };
}

/** What went wrong, for the log: the database's or the system's own code, else the error's class. Never its message: that can name him. */
const codeOf = (e: unknown) => { const c = (e as { code?: unknown })?.code ?? (e as Error)?.constructor?.name; return typeof c === 'string' && /^\w{1,40}$/.test(c) ? c : 'unknown'; };

/**
 * Each account on its own, so one that will not go never holds back the others. First the door is closed (purge_started_at: no sign-in, no
 * recovery, no keeping it), because from the next step on part of his records is gone. Then his clinical records, his papers, the account, and his
 * clinical records once more: a request that was already on its way when the door closed may have landed in between. F294: the server waits
 * between the door and the rest, so whatever was on its way has landed; the next run finishes it. Limit: one that takes longer than that wait
 * would stay under an id that no longer belongs to anybody.
 */
async function purgeOnce(now: Date, settleMinutes: number): Promise<{ purged: string[]; failed: number; why: Set<string> }> {
  const pool = getPool('operational'), cutoff = new Date(now.getTime() - retention.deletionGraceDays * 24 * 60 * 60 * 1000);
  const due = (await pool.query(`SELECT id FROM operational.accounts WHERE deletion_requested_at <= $1 ORDER BY deletion_requested_at, id`, [cutoff])).rows as { id: string }[];
  const purged: string[] = [];
  const why = new Set<string>();
  let failed = 0, noWords: string | undefined; // a hash of words nobody has: it can still be checked, so a sign-in that fails looks and takes the same
  for (const { id } of due) {
    try {
      // waits for a man who is keeping his account at this moment, and then leaves him alone
      // F313: with it go all his ways in, so an older version of the app, which does not know the mark, lets nobody in either. It can't be taken back from here
      const begun = await pool.query(`WITH shut AS (UPDATE operational.accounts SET purge_started_at = COALESCE(purge_started_at, now()), pass_hash = $4, mfa_totp_enc = NULL
          WHERE id = $1 AND deletion_requested_at <= $2 RETURNING id, purge_started_at <= now() - make_interval(mins => $3) AS settled),
        s AS (DELETE FROM operational.sessions WHERE account_id IN (SELECT id FROM shut)), r AS (DELETE FROM operational.recovery_codes WHERE account_id IN (SELECT id FROM shut)),
        k AS (DELETE FROM operational.webauthn_credentials WHERE account_id IN (SELECT id FROM shut)), c AS (DELETE FROM operational.webauthn_challenges WHERE account_id IN (SELECT id FROM shut))
        SELECT settled FROM shut`, [id, cutoff, settleMinutes, noWords ??= await argon2.hash(randomBytes(32), { type: argon2.argon2id })]);
      if (!begun.rows[0]?.settled) continue;
      await purgeClinical(id); // first: a disk that refuses never keeps his health records
      // F231: his papers go before his account row, the only thing that knows where they are. If the disk refuses, his closed account stays and the next run tries again
      try { forgetPapers(id); } catch (e) { log.error('papers_not_deleted', { count: 1 }); throw e; }
      await purgeAccount(id);
      purged.push(id);
      await auditEvent('system', 'subject.deleted', { accountRef: id });
    } catch (e) { failed++; why.add(codeOf(e)); }
  }
  return { purged, failed, why };
}

async function purgeAccount(id: string): Promise<void> {
  const op = await getPool('operational').connect();
  try {
    await op.query('BEGIN');
    // F7: a crew he asked for that never opened goes with him; an open one carries on without the line he wrote
    await op.query(`DELETE FROM operational.crews WHERE requested_by = $1 AND status IN ('requested', 'declined')`, [id]);
    await op.query(`UPDATE operational.crews SET extra_line = NULL WHERE requested_by = $1`, [id]);
    await keepYesesOf(op, id); // F15
    await forgetBookingNotices(op, id); // F21
    await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [id]);
    await purgeClinical(id); // once more, before this is final: if it fails, the account is still here and is tried again
    await op.query('COMMIT');
  } catch (e) {
    await op.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { op.release(); }
}

/** Stands where a deleted man's account id was on his lines in a kept request (operator, 8 Dec: "Keep, id removed"). No account can have it. */
export const NIL_REF = '00000000-0000-0000-0000-000000000000';
/** His own help requests (operator, 6 Dec) and his yes to a check-in, which is 'manual' (26 Dec). Everything else goes with him. */
const KEPT: string[] = retention.openHelp.sourcesKept;
if (!KEPT.length) throw new Error('REFUSING TO START: config/retention.v0.json openHelp.sourcesKept must list the help requests kept when an account is deleted');

/**
 * His clinical records, in one clinical transaction. His own open help requests stay with the team without his name; his lines in them
 * stay with a blank mark for his id; every other row of his goes. His requests are locked first, so one that is closed or written in
 * meanwhile is judged as it is then. Limits: the words he wrote stay in a kept request, and so do the professionals' notes on it
 * ⟦LAWYER-UNSIGNED⟧; the append-only audit log still holds his account id beside the request's id.
 */
async function purgeClinical(id: string): Promise<void> {
  const c = await getPool('clinical').connect();
  try {
    await c.query('BEGIN');
    const his = (await c.query(`SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1 ORDER BY id FOR UPDATE`, [id])).rows.map((r) => r.id as string);
    await c.query(`UPDATE clinical.care_messages SET sender_ref = $2 WHERE sender_ref = $1 AND sender_role = 'member'`, [id, NIL_REF]);
    await c.query(`UPDATE clinical.crisis_tickets SET raised_by = NULL, owner_gone_at = now(),
      phones_again_at = CASE WHEN status = 'open' AND phones_took_at IS NULL THEN COALESCE(phones_again_at, now()) END WHERE id = ANY($1::uuid[]) AND status <> 'closed' AND source = ANY($2)`, [his, KEPT]);
    await c.query(`DELETE FROM clinical.crisis_tickets WHERE id = ANY($1::uuid[]) AND raised_by IS NOT NULL`, [his]); // their events, messages and notes cascade
    await c.query(`DELETE FROM clinical.checkins WHERE account_ref = $1`, [id]);
    await c.query(`DELETE FROM clinical.review_items WHERE account_ref = $1`, [id]);
    await c.query(`DELETE FROM clinical.expert_questions WHERE asked_by = $1`, [id]);
    await c.query(`DELETE FROM clinical.worry_reports WHERE raised_by = $1`, [id]); // his words go; a worry he sent about another man stays open
    await c.query(`DELETE FROM clinical.worries WHERE about_ref = $1`, [id]); // its reports cascade
    await c.query('COMMIT');
  } catch (e) {
    await c.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { c.release(); }
}
