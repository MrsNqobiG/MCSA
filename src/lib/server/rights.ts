import { lessonsExport, letGoOfPartners } from './pro-lessons';
import { talksExport } from './pro-talks';
import { thanksExport } from './staff-thanks';
import { rolesAskedFor } from './approvals';
import { staffStepBacks } from './staff-step-back';
import { NOBODY, myRoleEnded, stopStaffWork, tellLeft } from './role-removal';
import { myHuddleWords } from './staff-huddle';
import { myBans } from './bans';
import { noticeRead } from './staff-notice';
import { agreementsSigned } from './pro-agreement';
import { pausedSince } from './expert-pause';
import { eventsExport } from './events';
import { questionsExport } from './talk-questions';
import { createHash } from 'node:crypto';
import { accessLogFor } from './access-log';
import { countsDefault, mutedMen } from './mutes';
import { forgetNotes, notesAboutHim } from './session-notes';
import { myCheckIns } from './quality-checkin';
import { forgetHandovers, handoversExport } from './handover-note';
import { forgetJournalShare, journalShareExport } from './journal-share';
import { forgetStarts, startsExport } from './before-session';
import { forgetToolShares, toolSharesExport } from './tool-share';
import { forgetProTasks, proTasksExport } from './pro-task';
import { waitExport } from './session-pools';
import { askedExport, bookingsExport, forgetBookingNotices } from './booking-followups';
import { myWeekly } from './weekly-ask';
import { handoverExport } from './grootman-handover';
import { backersExport } from './plan-backers';
import { talkExport } from './talk';
import { listBlocked, receiptsOn } from './dm';
import { myNotes } from './contact';
import { choicesExport } from './staff-choices';
import { passOnExport } from './referrals';
import { askEditsExport } from './edit-asks';
import { againExport } from './look-again';
import { mySides } from './report-account';
import { fundExport, keepYesesOf } from './brothers-fund';
import { detailAsksExport } from './detail-asks';
import { detailsExport } from './share-details';
import { votesExport } from './course-votes';
import { sponsorExport } from './sponsor-codes';
import type pg from 'pg';
import { runOnce } from './run-once';
import retention from '../../../config/retention.v0.json';
import { getPool } from './db';
import { decryptField, open as openField } from './crypto';
import { openMood } from './mood-cipher';
import { auditEvent } from './audit';
import { log } from './log';
import { recordFailOpen } from './metrics';
import { grootmanExport } from './grootman';
import { shiftsExport } from './shifts';
import { recheckExport } from './staff-access';
import { partnerExport } from './partners';
import { studiesExport } from './studies';
import { putToHimExport, forgetAnswers, myAnswers } from './study-questions';
import { forgetFlags, supervisionExport } from './supervision';
import { looksExport } from './grootman-look';
import { warningsExport } from './grootman-warn';
import { roleEndedExport, stayAfterAll, stepBack, steppingBack } from './grootman-step-back';
import { leaveOffer, matchExport } from './grootman-match';
import { lines, notify } from './notifications';
import { checkInsExport } from './grootman-check-in';
import { rulesRead } from './grootman-rules';
import { tasksExport } from './grootman-task';
import { breaksExport } from './grootman-break';
import { placesExport } from './grootman-places';
import { grootAwardsExport } from './grootman-awards';
import { supportExport } from './grootman-support';
import { incidentExport } from './incidents';
import { rotaExport } from './rota';
import { swapsExport } from './rota-swaps';
import { rightsStepsExport } from './rights-requests';
import { myQuestions } from './ask-expert';
import { forgetPapers, topicWords } from './experts';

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
  const profile = (await op.query(`SELECT avatar_recipe, scene, shown_province AS "provinceOnProfile", province AS "provinceForTheMap", languages, aims AS "workingTowards", aims_for AS "workingTowardsSeenBy", notices_off AS "notificationsSwitchedOff", updated_at FROM operational.profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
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
    `SELECT id, room_id, body, card, visibility, created_at, edited_at, replies_closed, show_counts, rally_answer, rally_answered_at, rally_opened_at, rally_declined_at, deleted_at, wiped_at FROM operational.posts WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows;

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
  // F196: what a room rule held, and how it ended; who decided is not named
  const heldPosts = (await op.query(`SELECT h.post_id AS "postId", h.kind, h.held_at AS "heldAt", h.state, h.decided_at AS "decidedAt" FROM operational.post_holds h JOIN operational.posts p ON p.id = h.post_id WHERE p.account_id = $1 ORDER BY h.held_at`, [accountId])).rows;
  // F7: his crews, in his own choices; never the other men in them
  const rowsOf = async (sql: string) => (await op.query(sql, [accountId])).rows;
  const crews = {
    joined: await rowsOf(`SELECT w.name, m.crew_id AS "crewId", m.agreed_at AS "agreedAt", m.charter_version AS "charterVersion", m.hide_row AS "hideRow", m.mute_nudges AS "muteNudges", m.awards_since AS "awardsOnSince", m.stay_until::text AS "stayAsWeAreUntil", m.wants_move_at AS "askedToMoveAt", m.backup_since AS "backupSince" FROM operational.crew_members m JOIN operational.crews w ON w.id = m.crew_id WHERE m.account_id = $1 ORDER BY m.agreed_at`),
    asked: await rowsOf(`SELECT name, theme, language, huddle_time AS "huddleTime", province, extra_line AS "extraLine", status, reason, captured_at AS at FROM operational.crews WHERE requested_by = $1 ORDER BY captured_at`),
    waiting: await rowsOf(`SELECT theme, language, huddle_time AS "huddleTime", province, captured_at AS at FROM operational.crew_waits WHERE account_id = $1`),
    goalsPicked: await rowsOf(`SELECT crew_id AS "crewId", week::text, goal FROM operational.crew_goals WHERE set_by = $1 ORDER BY week`),
    goalsDone: await rowsOf(`SELECT crew_id AS "crewId", week::text FROM operational.crew_goal_ticks WHERE account_id = $1 ORDER BY week`),
    huddles: await rowsOf(`SELECT crew_id AS "crewId", day::text, first_at AS "from", last_at AS "to" FROM operational.crew_huddle_presence WHERE account_id = $1 ORDER BY day`),
    huddlesNotOpened: await rowsOf(`SELECT crew_id AS "crewId", day::text FROM operational.crew_huddle_passes WHERE account_id = $1 ORDER BY day`),
    huddlesOpenedOrClosed: await rowsOf(`SELECT crew_id AS "crewId", day::text, opener_id = $1 AS "yourTurn", CASE WHEN closed_by = $1 THEN closed_at END AS "closedAt" FROM operational.crew_huddles WHERE $1 IN (opener_id, closed_by) ORDER BY day`),
    awards: await rowsOf(`SELECT crew_id AS "crewId", month::text, name FROM operational.crew_awards WHERE account_id = $1 ORDER BY month`),
    awardsSuggested: await rowsOf(`SELECT crew_id AS "crewId", month::text, name FROM operational.crew_award_picks WHERE from_id = $1 ORDER BY month`),
    linkUpsSuggested: await rowsOf(`SELECT l.crew_id AS "crewId", l.starts_at AS "startsAt", l.off_at AS "offAt", l.post_id AS "postId" FROM operational.crew_linkups l JOIN operational.posts p ON p.id = l.post_id WHERE p.account_id = $1 ORDER BY l.starts_at`),
    linkUpsComing: await rowsOf(`SELECT l.crew_id AS "crewId", l.starts_at AS "startsAt", x.captured_at AS "saidOn", x.told_off_at AS "toldItWasOff" FROM operational.crew_linkup_coming x JOIN operational.crew_linkups l ON l.post_id = x.post_id WHERE x.account_id = $1 ORDER BY l.starts_at`),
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
  const courseVotes = await votesExport(accountId); // F55
  const sponsorCode = await sponsorExport(accountId); // F65
  const askedForNameAndArea = await detailAsksExport(accountId); // F445
  const nameAndAreaYouShared = await detailsExport(accountId); // F155
  const talkRequests = await talkExport(accountId); // F17
  const bookings = await bookingsExport(accountId); // F21: these were missing from a copy that says it is everything
  const messagesYouWrote = (await op.query( // F17: his own words; what other men wrote to him is theirs, and stays in his inbox
    `SELECT m.id, a.handle AS "to", m.body, m.card, m.created_at AS at, m.edited_at AS "editedAt" FROM operational.dm_messages m JOIN operational.dm_threads t ON t.id = m.thread_id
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
  const expertProfile = (await op.query(`SELECT profession, years_band, languages, registration_number_enc, submitted_at, announce, bio, how, session_modes, closed_times, topics, real_name, council, name_asked_at, name_checked_at, name_to_him, registration_shown, says_man FROM operational.expert_profiles WHERE account_id = $1`, [accountId])).rows[0] ?? null;
  const expertFile = expertProfile ? {
    profession: expertProfile.profession, years: expertProfile.years_band, languages: expertProfile.languages, aboutYou: expertProfile.bio, howYouWork: expertProfile.how, sessionsBy: expertProfile.session_modes, canHelpWith: topicWords(expertProfile.topics), hoursYouClosed: expertProfile.closed_times, shownAsNew: expertProfile.announce, nameMenSee: expertProfile.real_name ? { name: expertProfile.real_name, council: expertProfile.council, askedAt: expertProfile.name_asked_at, checkedAt: expertProfile.name_checked_at, writtenToYou: expertProfile.name_to_him, numberShown: expertProfile.registration_shown } : null, saidMenMayFindYouAsAMan: expertProfile.says_man, pausedSince: await pausedSince(accountId),
    registration: expertProfile.registration_number_enc ? decryptField(expertProfile.registration_number_enc) : null, submittedAt: expertProfile.submitted_at,
    credentials: (await op.query(`SELECT kind, original_name AS "fileName", mime, bytes, uploaded_at FROM operational.expert_credentials WHERE account_id = $1`, [accountId])).rows,
    decisions: (await op.query(`SELECT decision, note, to_him AS "toYou", decided_at FROM operational.verification_decisions WHERE account_id = $1 ORDER BY decided_at`, [accountId])).rows,
    secondLooks: (await op.query(`SELECT words, asked_at AS "askedAt", closed_at AS "closedAt" FROM operational.verification_second_looks WHERE account_id = $1 ORDER BY asked_at`, [accountId])).rows
  } : null;
  // SG4: phones he added for staff alerts (never the push address, which could be used to send to it)
  const staffAlerts = {
    phones: (await op.query(`SELECT label, created_at AS "addedAt", sent_at AS "lastAlertAt", accepted_at AS "acceptedAt", shown_at AS "shownAt", opened_at AS "openedAt", gone_at AS "stoppedAt" FROM operational.staff_alert_devices WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows,
    sms: (await op.query(`SELECT phone_enc FROM operational.staff_alert_phones WHERE account_id = $1`, [accountId])).rows.map((r) => decryptField(r.phone_enc))[0] ?? null
  };
  // F392: the phones he let MCSA tell, and when (never the push address)
  const reminders = {
    times: (await op.query(`SELECT to_char(make_interval(mins => at_minute), 'HH24:MI') AS "at", to_char(make_interval(mins => quiet_from), 'HH24:MI') AS "quietFrom", to_char(make_interval(mins => quiet_to), 'HH24:MI') AS "quietTo", last_day::text AS "lastDailyLine" FROM operational.my_reminders WHERE account_id = $1`, [accountId])).rows[0] ?? null,
    phones: (await op.query(`SELECT label, created_at AS "addedAt", gone_at AS "stoppedAt" FROM operational.my_reminder_phones WHERE account_id = $1 ORDER BY created_at`, [accountId])).rows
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
    `SELECT m.id, m.ticket_id, m.sender_role, m.created_at, m.body_enc
       FROM clinical.care_messages m JOIN clinical.crisis_tickets t ON t.id = m.ticket_id
      WHERE t.raised_by = $1 ORDER BY m.created_at, m.id`, [accountId])).rows;
  const careMessages = careRows.map((r) => ({ ticketId: r.ticket_id, from: r.sender_role === 'member' ? 'you' : 'the on-call expert', at: r.created_at, text: openField('care.message.content', r.id, r.body_enc) }));
  const expertQuestions = await myQuestions(accountId); // his questions and the answers he was given (s23)
  const reviewed = (await cl.query(
    `SELECT post_ref, created_at, categories, status FROM clinical.review_items WHERE account_ref = $1 ORDER BY created_at`, [accountId])).rows;

  // F35: the same list as "Who has seen your record" (N33), so the file and the page can't differ: role, why and when, never a name
  const whoHasSeenYourRecord = (await accessLogFor(accountId)).map(({ at, who, purpose }) => ({ at, line: `${who} ${purpose}.` }));
  // what the audit log holds that he did himself, or that happened to his help requests: all of it (F496), the copy is his whole record
  const refs = [accountId, ...ticketRows.map((t) => t.id)];
  const accessLog = (await getPool('audit').query(
    `SELECT at, event_type, (actor = $1) AS by_you FROM audit.log
      WHERE actor = $1 OR meta->>'ticketId' = ANY($2) OR meta->>'accountRef' = $1
      ORDER BY id DESC`, [accountId, refs])).rows;

  const staffNotice = await noticeRead(accountId), proNotice = await noticeRead(accountId, 'pro'); // MD-01, PR-01: when he read what is written down about him
  const grootman = { ...(await grootmanExport(accountId)), breaks: await breaksExport(accountId), places: await placesExport(accountId), asks: await matchExport(accountId), steppedBack: await steppingBack(accountId), roleEnded: await roleEndedExport(accountId), secondLooks: await looksExport(accountId), warnings: await warningsExport(accountId), checkIns: await checkInsExport(accountId), tasks: await tasksExport(accountId), whileHeWasAway: await handoverExport(accountId), weeklyCheckInsYouAskedFor: (await myWeekly(accountId)).map(({ startedOn, days, by }) => ({ planStartedOn: startedOn, daysTicked: days, grootman: by })), rulesRead: await rulesRead(accountId), supportTalks: await supportExport(accountId), awards: await grootAwardsExport(accountId) }; // L433 — his mentorship and the goals he chose to share (s23)

  await auditEvent(accountId, 'subject.access_export', { checkIns: checkIns.length, helpRequests: helpRequests.length, careMessages: careMessages.length, expertQuestions: expertQuestions.length });
  return {
    generatedAt: new Date().toISOString(),
    notice: 'This is everything Men’s Conference SA holds about this handle. Analytics are de-identified when captured, so there is nothing of yours to list there. If another man told staff something that involves you, that part is left out to protect him. Private messages other men wrote to you are in your inbox, not in this copy. If a man blocks or mutes another, that is in his own copy and never in the other man’s.',
    askedForNameAndArea, communityPartner: await partnerExport(accountId), studies: await studiesExport(accountId), studyAnswers: await myAnswers(accountId), studyQuestionsAsked: await putToHimExport(accountId), supervision: await supervisionExport(accountId), notesAboutYou: await notesAboutHim(accountId), handoverNotesAboutYou: await handoversExport(accountId), startedWithAProfessional: await startsExport(accountId), toolCountsYouSent: await toolSharesExport(accountId), journalEntriesYouSent: await journalShareExport(accountId), tasksFromProfessionals: await proTasksExport(accountId), whatTheTeamAskedYou: (await myCheckIns(accountId)).map(({ ask, by, askedAt, answer, answeredAt }) => ({ ask, by, askedAt, answer, answeredAt })), staffThanks: await thanksExport(accountId), liveTalksYouProposed: await talksExport(accountId), lessonsYouWrote: await lessonsExport(accountId), nameAndAreaYouShared, account, profile, consentHistory, rooms, roomSettings, posts, heldPosts, postEdits, reactions, stickers, saved, wins, winsTried, answersMarkedHelpful, shoutouts, welcomeCard, welcomes, planCosigns, brothersFund, courseVotes, sponsorCode, whatYouWroteToTheTeam, talkRequests, timeYouBooked: bookings, messagesYouWrote, messagesBeforeEdits, messagesYouDeleted, conversationsRemoved, readReceipts, countsShownOnNewPosts, menYouMuted, menYouBlocked, crews, manPower, challenges, daysShowedUp, milestones, staffNotices, firesideRequests, checkIns, helpRequests, careMessages, expertQuestions,
    passedOnToAnotherProfessional: await passOnExport(accountId), reportsYouWereAskedAbout: await mySides(accountId), secondReadingsOfDecisions: await againExport(accountId), earlierVersionsYouAskedFor: await askEditsExport(accountId), questionsForLiveTalks: await questionsExport(accountId), waitingForFreeCare: await waitExport(accountId), questionsAskedOnce: await askedExport(accountId), staffShifts: await shiftsExport(accountId), registrationChecks: await recheckExport(accountId), eventsHeIsComingTo: await eventsExport(accountId),
    reportsYouMade, lessons, ralliesYouAskedFor, notifications, signIn, staffDuty,
    postsShownToAReviewer: reviewed, grootman, reminders, staffNotice, proNotice, shiftsPlannedForYou: await rotaExport(accountId), shiftSwapsOfYours: await swapsExport(accountId), dataRequestStepsYouWrote: await rightsStepsExport(accountId), incidentStepsYouWrote: await incidentExport(accountId), agreementsYouSigned: await agreementsSigned(accountId), staffChoices: await choicesExport(accountId), staffHuddle: await myHuddleWords(accountId), bans: await myBans(accountId), staffRoleEnded: await myRoleEnded(accountId), staffRolesAskedFor: await rolesAskedFor(accountId), staffStepBacks: await staffStepBacks(accountId), expertFile, staffAlerts,
    // F362: when his own emergency access was looked at. That the admin wrote a line is said; the line is a colleague's, as with a reading pause
    emergencyAccessLookedAt: await rowsOf(`SELECT kind, uses, reviewed_at AS "lookedAt" FROM operational.break_glass_reviews WHERE actor_id = $1 ORDER BY reviewed_at`),
    whoHasSeenYourRecord, accessLog
  };
}

/** s24 step 1 — the request: recorded, every session revoked at once. Asking again keeps his first date (F34). */
export async function requestDeletion(accountId: string, ref?: string): Promise<void> {
  const client = await getPool('operational').connect(); let handle = '', left = NOBODY, tellGrootman = () => {};
  try {
    await client.query('BEGIN'); // F36: the deletion, his phone's code and the end of his sessions are one change
    const him = (await client.query('SELECT role, handle FROM operational.accounts WHERE id = $1 FOR UPDATE', [accountId])).rows[0];
    if (him && him.role !== 'member') { handle = him.handle; left = await stopStaffWork(client, accountId); } // F461: nobody waits for him, and the ones who counted on him are told. F470: before the date is set, which ends the clinical lead's job in the database
    await client.query('UPDATE operational.accounts SET deletion_requested_at = COALESCE(deletion_requested_at, now()), deletion_ref_hash = COALESCE($2, deletion_ref_hash) WHERE id = $1', [accountId, ref ? refHash(ref) : null]);
    await client.query(`DELETE FROM operational.sessions WHERE account_id = $1`, [accountId]);
    tellGrootman = await leaveOffer(client, accountId); // F467: it takes no grootman's place while he leaves
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally { client.release(); }
  if (handle) tellLeft(left, handle, accountId); tellGrootman();
  await stepBack(accountId, 'deletion').catch(() => { log.error('step_back_on_delete_failed', {}); }); // F462: his men are not left without a word. It never holds up his deletion; finishStepBacks tries again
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
  await stayAfterAll(accountId).catch(() => { log.error('step_back_undo_failed', {}); });
  await auditEvent(accountId, 'subject.deletion_cancelled', {});
  return true;
}

/**
 * s24 step 2 — the purge, run by the server's housekeeping interval. Eligibility check
 * first (NODE C3), then a documented cascade: clinical rows by pseudonymous ref, then the
 * account row, whose ON DELETE CASCADE removes sessions, recovery codes, consent records,
 * profile, room memberships and posts. Analytics hold no identifier by construction;
 * his answers to a study are found by his random number and deleted while it still exists (F395). The audit log is append-only and keeps only events
 * against a now-meaningless uuid. Deletion is irreversible — hence the gate.
 */
export async function purgeDueDeletions(now: Date = new Date()): Promise<{ purged: string[]; held: string[]; failed: string[] }> {
  // L96: one purge at a time across every process. The lock is held by the OPERATIONAL transaction while the clinical
  // rows are removed on their own pool (two stores, two credentials); audit entries follow the commit, once each.
  const run = await runOnce('operational', 'deletion-purge', (op) => purgeOnce(op, now));
  if (!run.ran) return { purged: [], held: [], failed: [] };
  const { purged, held, failed, off } = run.result;
  for (const b of off) void notify(b.expert, 'Mentions', lines.bookingGone(b.day, b.time), null, 'booking_for_you').catch(() => {}); // F468
  for (const id of held) await auditEvent('system', 'subject.deletion_held', { accountRef: id, reason: 'open_crisis_ticket' });
  for (const id of purged) await auditEvent('system', 'subject.deleted', { accountRef: id });
  if (purged.length || held.length) log.info('deletion_sweep', { count: purged.length });
  return { purged, held, failed };
}

type Off = { expert: string; day: string; time: string };
async function purgeOnce(op: pg.PoolClient, now: Date): Promise<{ purged: string[]; held: string[]; failed: string[]; off: Off[] }> {
  const cl = getPool('clinical');
  const cutoff = new Date(now.getTime() - retention.deletionGraceDays * 24 * 60 * 60 * 1000);
  const due = (await op.query(
    `SELECT id FROM operational.accounts WHERE deletion_requested_at IS NOT NULL AND deletion_requested_at <= $1`, [cutoff])).rows;
  const purged: string[] = [], held: string[] = [], failed: string[] = [], off: Off[] = [];
  for (const { id } of due) {
    // F380: one man at a time. If something of his can't be deleted, his account stays, the others are still deleted, and the next run tries again.
    // F504: the look for an open help request is part of it: when that fails nothing of his is deleted, and the men before him are not undone
    await op.query('SAVEPOINT one_man');
    try {
      // F511: his row is held only while his own turn lasts. One who called it off in the meantime, or is doing so right now, is left alone
      if (!(await op.query('SELECT 1 FROM operational.accounts WHERE id = $1 AND deletion_requested_at <= $2 FOR UPDATE SKIP LOCKED', [id, cutoff])).rowCount) { await op.query('RELEASE SAVEPOINT one_man'); continue; }
      const live = retention.holds.openCrisisTicket && (await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1 AND status <> 'closed' LIMIT 1`, [id])).rowCount;
      if (live) { await op.query('ROLLBACK TO SAVEPOINT one_man'); held.push(id); continue; } // and his row is free again
      const his = await eraseOne(op, cl, id);
      await op.query('RELEASE SAVEPOINT one_man'); purged.push(id); off.push(...his);
    } catch { await op.query('ROLLBACK TO SAVEPOINT one_man'); log.error('deletion_sweep_failed', { count: 1, accountId: id }); recordFailOpen('deletion_sweep_failed'); failed.push(id); }
  }
  return { purged, held, failed, off };
}

/** everything of one man, his account last. Gives back the sessions ahead that go with him, so that the professionals who said yes to them are told (F468) */
async function eraseOne(op: pg.PoolClient, cl: pg.Pool, id: string): Promise<Off[]> {
  // F231: his papers first. If the disk refuses, nothing of his is deleted yet and the next run tries again: his row is the only thing that knows where they are
  try { forgetPapers(id); } catch (e) { log.error('papers_not_deleted', { count: 1 }); throw e; }
  await cl.query(`DELETE FROM clinical.checkins WHERE account_ref = $1`, [id]);
  await cl.query(`DELETE FROM clinical.review_items WHERE account_ref = $1`, [id]);
  await cl.query(`DELETE FROM clinical.expert_questions WHERE asked_by = $1`, [id]);
  await forgetHandovers(id); // F357
  await forgetProTasks(id); // F360
  await forgetStarts(id); // F363
  await forgetToolShares(id); // F364
  await forgetJournalShare(id); // F361
  await forgetNotes(id); // F352: every note about him; and if he is a professional, his signed ones open to the men they are about
  await forgetFlags(id); // F267: the flags he put up, and the ones on his own requests; before anything changes whose a request is
  await cl.query(`DELETE FROM clinical.crisis_tickets WHERE raised_by = $1`, [id]); // ticket_events cascade
  // F7: a crew he asked for that never opened goes with him; an open one carries on without the line he wrote
  await op.query(`DELETE FROM operational.crews WHERE requested_by = $1 AND status IN ('requested', 'declined')`, [id]);
  await op.query(`UPDATE operational.crews SET extra_line = NULL WHERE requested_by = $1`, [id]);
  await keepYesesOf(op, id); // F15
  await forgetBookingNotices(op, id); // F21
  await letGoOfPartners(op, id); // F263
  await forgetAnswers(op, id); // F395: last before his account, which holds the number that finds them
  const off = (await op.query(`SELECT expert_account_id AS expert, day, time FROM operational.bookings WHERE member_account_id = $1 AND status = 'confirmed' AND starts_at > now()`, [id])).rows as Off[];
  await op.query(`DELETE FROM operational.accounts WHERE id = $1`, [id]);
  return off;
}
