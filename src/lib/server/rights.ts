import { createHash } from 'node:crypto';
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
import retention from '../../../config/retention.v0.json';
import { getPool } from './db';
import { decryptField, open as openField } from './crypto';
import { openMood } from './mood-cipher';
import { auditEvent } from './audit';
import { log } from './log';
import { grootmanExport } from './grootman';
import { myQuestions } from './ask-expert';
import { forgetPapers } from './experts';

/**
 * Data-subject rights (POPIA s23 access, s24 deletion; NODE C3). A reasoned engineering
 * reading, not legal advice. Every rule that is really a legal decision lives in
 * config/retention.v0.json, marked LEGAL-UNSIGNED.
 */
export const deletionGraceDays = (): number => retention.deletionGraceDays;

/** How long it waited on his phone before it reached us: the staff see it, so his own copy says it. Never the rest of what is kept beside it. */
const waitOf = (late: { seconds?: number | null; unknown?: boolean | null } | null) =>
  late?.unknown ? { waitedOnYourPhone: 'yes, we do not know for how long' } : late?.seconds ? { waitedOnYourPhone: `${late.seconds} seconds` } : {};

/** which button it came from, in his words. The staff read the same reason ⟦COPY-UNREVIEWED⟧ */
const PRESSED: Record<string, string> = { not_safe: 'You pressed "I\'m not safe right now".', other_danger: 'You said that somebody else is in danger.', heavy: 'You chose the heaviest face in a check-in.' };

/** When he said yes to a request he had pressed on an earlier visit: the staff see that too. -1: his phone could not say. */
const saidYes = (at: Date, ago?: number | null) =>
  typeof ago !== 'number' ? {} : { youSaidYesToSendingIt: ago < 0 ? 'we do not know when' : new Date(at.getTime() - ago * 1000).toISOString() };
const pressedAgain = (at: Date, ago?: number | null) =>
  typeof ago !== 'number' ? {} : { youPressedAgain: ago < 0 ? 'we do not know when' : new Date(at.getTime() - ago * 1000).toISOString() };

/** presses that came once the team had the request already: the staff see them, so he does */
const pressedLater = (again: (string | null)[] | null) => (again ? { youPressedAgainOnceWeHadIt: again.map((t) => (t ? new Date(t).toISOString() : 'we do not know when')) } : {});

/** s23 — everything we hold about him, in plain form, for HIM. Never secrets. */
export async function exportData(accountId: string) {
  const op = getPool('operational');
  const cl = getPool('clinical');

  const account = (await op.query(
    `SELECT handle, role, expert_status, created_at, deletion_requested_at FROM operational.accounts WHERE id = $1`, [accountId])).rows[0];
  const profile = (await op.query(`SELECT avatar_recipe, scene, shown_province AS "provinceOnProfile", province AS "provinceForTheMap", languages, updated_at FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const consentHistory = (await op.query(
    // L133: a once-only Yes is labelled as such (one request, asked in the moment), never read as a standing consent
    `SELECT r.purpose, r.granted, r.at, CASE WHEN r.derived_from LIKE '%wait not known%' OR r.source LIKE '%time not known' THEN NULL ELSE r.captured_at END AS said_at, concat_ws('; ', CASE WHEN r.purpose = 'crisis_request_once' THEN 'asked in the moment, for one help request; not a setting' END, CASE WHEN r.derived_from LIKE '%wait not known%' OR r.source LIKE '%time not known' THEN 'we do not know when you said this: it waited on your phone' END, CASE WHEN concat(r.derived_from, r.source) LIKE '%words on his phone not known%' THEN 'these are our words of that day: we do not know which words your phone showed' END) AS note, w.wording FROM operational.consent_records r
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
    readingPaused: await rowsOf(`SELECT held_at AS "from", released_at AS "until", 'many protected records (help requests or registration numbers) were opened from this account in a short time' AS "why", reads_in_window AS "readInThatTime" FROM operational.staff_holds WHERE account_id = $1 ORDER BY held_at`)
  };

  // clinical fields are decrypted here for the data subject himself — counted and logged
  const checkRows = (await cl.query(`SELECT at, mood_enc, on_map, captured_at, derived_from FROM clinical.checkins WHERE account_ref = $1 ORDER BY at`, [accountId])).rows;
  const checkIns = checkRows.map((r) => ({ at: r.at, mood: openMood(r.mood_enc), countedOnMap: r.on_map, ...waitOf(r.derived_from ? { unknown: r.derived_from.includes('wait not known'), seconds: Math.round((r.at - r.captured_at) / 1000) } : null) }));
  const ticketRows = (await cl.query(
    `SELECT id, created_at, source, status, content_enc, (SELECT jsonb_build_object('seconds', coalesce(e.meta->'attemptedSeconds', e.meta->'queuedSeconds'), 'unknown', e.meta->'ageUnknown', 'yes', e.meta->'yesSeconds', 'pressed', e.meta->'pressedSeconds', 'hint', e.meta->'hint') FROM clinical.ticket_events e WHERE e.ticket_id = crisis_tickets.id AND e.kind = 'created' ORDER BY e.id LIMIT 1) AS late,
            (SELECT jsonb_agg(CASE WHEN (p.meta->>'pressedSeconds')::int >= 0 THEN p.at - make_interval(secs => (p.meta->>'pressedSeconds')::int) END ORDER BY p.id) FROM clinical.ticket_events p WHERE p.ticket_id = crisis_tickets.id AND p.kind = 'pressed_again') AS again
       FROM clinical.crisis_tickets WHERE raised_by = $1 ORDER BY created_at`, [accountId])).rows;
  const helpRequests = ticketRows.map((r) => ({ id: r.id, at: r.created_at, source: r.source, status: r.status, text: r.content_enc ? decryptField(r.content_enc) : null, ...(PRESSED[r.late?.hint] ? { why: PRESSED[r.late.hint] } : {}), ...waitOf(r.late), ...saidYes(r.created_at, r.late?.yes), ...pressedAgain(r.created_at, r.late?.pressed), ...pressedLater(r.again) }));
  // #44: the care thread of every ticket he raised — his lines AND the expert's replies to him, labelled by role, never the
  // expert's identity. The whole thread is deleted with his ticket (s24), so the whole thread is his to see (s23).
  // ⟦LAWYER: confirm the s23 scope of a counsellor's replies⟧
  const careRows = (await cl.query(
    `SELECT m.id, m.ticket_id, m.sender_role, m.created_at, m.body_enc
       FROM clinical.care_messages m JOIN clinical.crisis_tickets t ON t.id = m.ticket_id
      WHERE t.raised_by = $1 ORDER BY m.created_at, m.id`, [accountId])).rows;
  const careMessages = careRows.map((r) => ({ ticketId: r.ticket_id, from: r.sender_role === 'member' ? 'you' : 'the on-call expert', at: r.created_at, text: openField('care.message.content', r.id, r.body_enc) }));
  const expertQuestions = await myQuestions(accountId); // his questions and the answers he was given (s23)
  const reviewed = (await cl.query(
    `SELECT post_ref, created_at, categories, status FROM clinical.review_items WHERE account_ref = $1 ORDER BY created_at`, [accountId])).rows;

  // F35: the same list as "Who has seen your record" (N33), so the file and the page can't differ: role, why and when, never a name
  const whoHasSeenYourRecord = (await accessLogFor(accountId)).map(({ at, who, purpose }) => ({ at, line: `${who} ${purpose}.` }));
  // what the audit log holds that he did himself, or that happened to his help requests
  const refs = [accountId, ...ticketRows.map((t) => t.id)];
  const accessLog = (await getPool('audit').query(
    `SELECT at, event_type, (actor = $1) AS by_you FROM audit.log
      WHERE actor = $1 OR meta->>'ticketId' = ANY($2) OR meta->>'accountRef' = $1
      ORDER BY id DESC LIMIT 500`, [accountId, refs])).rows;

  const grootman = await grootmanExport(accountId); // L433 — his mentorship and the goals he chose to share (s23)

  await auditEvent(accountId, 'subject.access_export', { checkIns: checkIns.length, helpRequests: helpRequests.length, careMessages: careMessages.length, expertQuestions: expertQuestions.length });
  return {
    generatedAt: new Date().toISOString(),
    notice: 'This is a copy of what Men’s Conference SA holds about this handle, with some of it left out. Of each request for a person we don’t write out how urgent our rules marked it, though its status and the list called accessLog show if it went to every on-call professional at once, and when somebody took it. If a request for a person went without your name, it is not in this copy, and it is not deleted with your account, because it is not kept under your handle. Left out as well: which professional took it, which professionals were alerted, the reason a professional typed before reading it, what they noted about how far they had got, and whether it was marked as one of many from the same connection. What staff decided about a report you made is left out. The lists accessLog and whoHasSeenYourRecord go back over the newest 500 entries only. Your passphrase, your recovery codes, your two-step secret, the keys to your open sign-ins and, for staff, the address that phone alerts go to are left out, because anyone with this file could use them. If your reading as staff was ever paused, the note a colleague wrote when it was allowed again, and who that was, are left out. The numbers we count hold no name, handle or number of yours, so we cannot list them here. One of them is that a request for a person had waited on a phone: the kind of phone, about how long it had waited, and the quarter of an hour. If another man told staff something that involves you, that part is left out to protect him. Private messages other men wrote to you are in your inbox, not in this copy. If a man blocks or mutes another, that is in his own copy and never in the other man’s.', // ⟦COPY-UNREVIEWED⟧ ⟦LAWYER⟧ what is left out (31 Dec): may it be, and must he be able to ask for it; and the two sentences about the numbers we count (28 Dec)
    account, profile, consentHistory, rooms, roomSettings, posts, postEdits, reactions, stickers, saved, wins, winsTried, answersMarkedHelpful, shoutouts, welcomeCard, welcomes, planCosigns, brothersFund, whatYouWroteToTheTeam, talkRequests, timeYouBooked: bookings, messagesYouWrote, messagesBeforeEdits, messagesYouDeleted, conversationsRemoved, readReceipts, countsShownOnNewPosts, menYouMuted, menYouBlocked, crews, manPower, challenges, daysShowedUp, milestones, staffNotices, firesideRequests, checkIns, helpRequests, careMessages, expertQuestions,
    questionsAskedOnce: await askedExport(accountId),
    reportsYouMade, lessons, ralliesYouAskedFor, notifications, signIn, staffDuty,
    postsShownToAReviewer: reviewed, grootman, expertFile, staffAlerts,
    whoHasSeenYourRecord, accessLog
  };
}

/** s24 step 1 — the request: recorded, every session revoked at once. Asking again keeps his first date (F34). */
export async function requestDeletion(accountId: string, ref?: string): Promise<void> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN'); // F36: the deletion, his phone's code and the end of his sessions are one change
    await client.query(`UPDATE operational.accounts SET deletion_requested_at = COALESCE(deletion_requested_at, now()), deletion_ref_hash = COALESCE($2, deletion_ref_hash) WHERE id = $1`, [accountId, ref ? refHash(ref) : null]);
    await client.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { client.release(); }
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

/** false: too late, the purge got there first (it holds the row's lock while it works, so this waits for it and then finds no row) */
export async function cancelDeletion(accountId: string): Promise<boolean> {
  const r = await getPool('operational').query(`UPDATE operational.accounts SET deletion_requested_at = NULL, deletion_ref_hash = NULL WHERE id = $1`, [accountId]);
  if (!r.rowCount) return false;
  await auditEvent(accountId, 'subject.deletion_cancelled', {});
  return true;
}

/**
 * s24 step 2 — the purge, run by the server's housekeeping interval. Eligibility check
 * first (NODE C3), then a documented cascade: clinical rows by pseudonymous ref, then the
 * account row, whose ON DELETE CASCADE removes sessions, recovery codes, consent records,
 * profile, room memberships and posts. Analytics hold no identifier by construction, so
 * nothing there can be looked up by who he is (a stuck-request line could still be guessed at by its quarter of an hour, L945). The audit log is append-only and keeps only events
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
    `SELECT id FROM operational.accounts WHERE deletion_requested_at IS NOT NULL AND deletion_requested_at <= $1 FOR UPDATE`, [cutoff])).rows;
  const purged: string[] = [], held: string[] = [];
  for (const { id } of due) {
    if (retention.holds.openCrisisTicket) {
      const live = await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1 AND status <> 'closed' LIMIT 1`, [id]);
      if (live.rowCount) {
        held.push(id);
        continue;
      }
    }
    // F231: his papers first. If the disk refuses, nothing of his is deleted yet and the next run tries again: his row is the only thing that knows where they are
    try { forgetPapers(id); } catch { log.error('papers_not_deleted', { count: 1 }); continue; }
    await cl.query(`DELETE FROM clinical.checkins WHERE account_ref = $1`, [id]);
    await cl.query(`DELETE FROM clinical.review_items WHERE account_ref = $1`, [id]);
    await cl.query(`DELETE FROM clinical.expert_questions WHERE asked_by = $1`, [id]);
    await cl.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [id]); // ticket_events cascade
    // F7: a crew he asked for that never opened goes with him; an open one carries on without the line he wrote
    await op.query(`DELETE FROM operational.crews WHERE requested_by = $1 AND status IN ('requested', 'declined')`, [id]);
    await op.query(`UPDATE operational.crews SET extra_line = NULL WHERE requested_by = $1`, [id]);
    await keepYesesOf(op, id); // F15
    await forgetBookingNotices(op, id); // F21
    await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [id]);
    purged.push(id);
  }
  return { purged, held };
}
