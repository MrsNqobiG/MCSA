import { finishing } from './shutdown';
import { getPool } from './db';
import { log } from './log';
import notifCfg from '../../../config/notifications.v0.json';
import whyCfg from '../../../config/messages-safety.v0.json';
import { notifyAllowed } from './room-prefs';
import { kindOf, WANTS } from './notification-kinds';

/**
 * M5.1 — notifications (A26). OPERATIONAL store. Every line is composed HERE from ids and counts in
 * the shape of the design's own demo sentences; a post body, a check-in or anything clinical never
 * becomes a notification. Writers call `notify()` fire-and-forget: a failure is counted in the log
 * and never blocks the action that caused it (a reaction, a reply, a decision).
 */
export type Kind = 'Rooms' | 'Mentions' | 'System';
/** F19, MS-12: he has not muted the man who caused it (`from`: null for the app itself and for staff decisions) */
const HEARS = (to: string, from: string) => `NOT EXISTS (SELECT 1 FROM operational.mutes u WHERE u.muter_id = ${to} AND u.muted_id = ${from})`;

/** MS-24: which of his own actions or choices brought the line; the words are in config/messages-safety.v0.json */
export type Why = keyof typeof whyCfg.ms24.sources;

// F42: callers do not wait for it, a stop does
export const notify = (accountId: string, kind: Kind, text: string, ref: string | null = null, why: Why | null = null, from: string | null = null): Promise<void> => finishing(writeLine(accountId, kind, text, ref, why, from));
async function writeLine(accountId: string, kind: Kind, text: string, ref: string | null, why: Why | null, from: string | null): Promise<void> {
  try {
    await getPool('operational').query(
      `INSERT INTO operational.notifications (account_id, kind, text, ref, why) SELECT $1::uuid, $2::text, $3::text, $4::text, $5::text WHERE ${HEARS('$1::uuid', '$6::uuid')} AND ${WANTS('$1::uuid', '$7::text')}`,
      [accountId, kind, text.slice(0, 200), ref, why, from, kindOf(why)]);
  } catch {
    log.error('notify_failed', {}); // never the text
  }
}

/**
 * L143 (worklist #29; WP-6): the room's name for a line, or null when naming it would say something about him. A line
 * can be read over his shoulder, and once a sender exists it must never carry more than the app shows on a lock screen.
 * Never named: a room marked sensitive, and a room whose name states special personal information (config).
 */
export function roomForLine(room: { id: string; name: string; sensitive: boolean }): string | null {
  // L624: a room members asked for (c-…) is never named either: its name may say something about him (security review, 11 Nov)
  return room.sensitive || notifCfg.roomsNeverNamed.includes(room.id) || String(room.id).startsWith('c-') ? null : room.name;
}

/** S-051: the only text a member's push or SMS may carry, when a sender exists. Never a notification row. */
export const LOCK_SCREEN_LINE: string = notifCfg.lockScreenLine;

/** The design's sentence shapes, filled with counts and handles only. A new line must be added to tests/unit/notification-lines.test.ts. */
export const lines = {
  respect: (n: number, room: string | null) => (room ? `${n} majita have your back on your ${room} post.` : `${n} majita have your back on your post.`),
  reply: (handle: string, room: string | null) => (room ? `${handle} answered your post in ${room}.` : `${handle} answered your post.`),
  helpful: () => 'The man who asked says your answer helped him.',
  shoutout: (handle: string) => `${handle} sent you a shoutout. Only you can see it.`,
  welcome: (handle: string) => `${handle} says: Aweh, welcome.`,
  talkAsked: (handle: string) => `${handle} asked if you can talk.`,
  talkYes: (handle: string) => `${handle} said yes. Your conversation is open.`,
  message: (handle: string) => `${handle} sent you a message.`,
  contact: () => 'MCSA answered what you wrote to us.',
  fund: () => `The brother's fund has news for you.`,
  grootAway: (handle: string) => `${handle} is on a break. Your goals carry on.`,
  grootPaused: () => 'Your grootman role is paused while a person looks at something. Open it to see what that means.',
  grootOpenAgain: () => 'Your grootman role is open again.',
  grootLookAsked: () => 'A man asks for a second look at his grootman role ending.',
  grootLookAnswered: () => 'Your second look has an answer. Open it to read it.',
  grootWarned: () => 'You have a warning about your work as a grootman. Open it to read it.',
  grootWarnLookAsked: () => 'A man asks for a second look at a grootman warning.',
  grootWarnLookAnswered: () => 'Your second look at a warning has an answer. Open it to read it.',
  grootRoleEnded: () => 'Your grootman role has ended. Open it to see what that means.',
  banAsked: () => 'A moderator asks for a ban. One admin must decide.',
  banLook: () => 'A man asks for a second look at his ban.',
  banDecided: () => 'An admin decided about the ban you asked for.',
  banned: () => 'You can\'t take part in the community for now. Open this to see why, and to ask for a second look.',
  banOver: () => 'You can take part in the community again.',
  banLookAnswered: () => 'Your second look has an answer.',
  roleEnded: () => 'Your staff role has ended. Open this to see why.',
  roleStopped: () => 'Your staff role has stopped for now. Open this to see why.',
  stopLifted: () => 'Your staff role is no longer stopped. Open this to see what happens next.',
  detailsAsked: () => 'A professional you booked asks you something. Your booking stays the same whatever you say.', detailsShared: () => 'A man you asked has answered you. Open this to see.',
  journalAsked: () => 'A professional who works with you asks something. Open this to answer, or to say no.',
  journalAnswer: () => 'A man in your care answered you. Open this to see.',
  toolsSent: () => 'A man in your care sent you something. Open this to see.',
  roleTaken: () => 'Another admin ended or stopped a staff role. Look at it under Who has access.',
  roleGiven: () => 'You have a staff role now. Read what is written down about you first.',
  workLeft: (what: string) => `Somebody left the team, and nobody has these now: ${what}. The team's front page leads to each one.`, // F492: counts, never a name
  staffLeaving: () => 'Somebody on the team is stepping back. See Who has access.',
  staffThanks: () => 'You have stepped back from the team. Thank you. Open this to see what you did here.',
  breakGlass: () => 'Somebody opened what is normally closed to them. Look at it within 24 hours.',
  lookAsked: () => 'Somebody asks for a second look at a role that was taken away.',
  lookAnswered: () => 'Your second look has an answer. Open this to read it.',
  lessonApproved: () => 'Another professional said yes to your lesson. An admin looks at it next.',
  lessonBack: () => 'Your lesson came back with a note.',
  lessonDown: () => 'Your lesson was taken off the men’s page. The note says why.',
  partnerLive: () => 'Your listing is live. Men can see it now.',
  partnerBack: () => 'Your listing came back with a note.',
  partnerOff: () => 'Your listing was taken off. The note says why.',
  lessonLive: () => 'Your lesson is live. Men can read it now.',
  questionRead: () => 'The team read a question you sent.', // F387: the same for every answer
  talkReturned: () => 'Your live talk came back with a note.',
  talkPlanned: () => 'Your live talk has a time. Men can see it now.',
  qualityAsked: () => 'The team asks how your work here goes. Open this to answer.', // F358
  qualityAnswered: () => 'A professional answered what you asked.',
  thanked: () => 'The team thanked you.',
  powerCut: () => 'A power cut is planned during one of your shifts.',
  rotaAsked: () => 'You are on the plan for a shift. Say if you can do it.',
  rotaOff: () => 'A shift was taken off your plan.',
  rotaNo: () => "Somebody can't do a shift you planned.",
  rotaSwapDone: () => 'A swap was agreed. Look at your planned shifts.',
  rotaSwapNo: () => 'A swap was not agreed. The shift stays as it was.',
  nameShown: () => 'Your profile changed: a person checked it. Men can see it now.',
  nameBack: () => 'A person looked at your profile and wrote you a note.',
  rotaSwapOver: () => 'A colleague keeps his shift after all. You need not take it.',
  rotaSwapOpen: () => "A colleague can't take your shift after all. It is still yours.",
  rotaSwapGone: () => 'A shift you said you would take is off the plan. You need not take it.',
  incidentOpened: () => 'Something is wrong with the app. Another admin opened a record of it.',
  approvalAsked: () => 'Another admin asks for something that needs two people. Look at it.',
  inviteWrong: () => 'Somebody opened a link to join as a moderator and said it was not for them. The link is closed.',
  supervisionGiven: () => 'You supervise the professionals now. Read how it works first.',
  supervisionEnded: () => 'Supervision has changed: nobody supervises the professionals at the moment.',
  supervisionFlag: () => 'A professional asks you to look at something with him.',
  supervisionTime: () => 'Something changed on your supervision page.',
  registerChecked: () => 'An admin looked your registration up. What they found is on your check page.', // F488
  notesLeft: () => 'A professional you asked about your notes is not with MCSA now.', // F486
  incidentYours: () => 'Another admin gave you a part in putting something right. The record says which.', // F481
  studyOpened: () => 'Another admin checked a study you wrote down, and opened it to men.', // F482
  releaseAsked: () => 'A number or a finding waits for a second admin before it can go out.', // F479
  releaseDone: () => 'Another admin has decided about something you put forward.',
  approvalDone: () => 'Another admin has decided what you asked for.',
  eventOff: (title: string) => `${title} is called off. Open it to see why.`,
  grootOver: (handle: string) => `You and ${handle} no longer walk together. It is not about you. You can ask for another grootman.`,
  grootBack: (handle: string) => `${handle} is back.`,
  grootEnded: (handle: string) => `You and ${handle} no longer walk together. It happens. Nothing is held against you.`,
  grootStepped: (handle: string) => `${handle} has stepped back as a grootman. It is not about you. You can ask for another.`,
  checkInAsked: (handle: string) => `${handle} suggested a time to talk. Say yes, or pick another.`,
  checkInYes: (handle: string) => `${handle} said yes to the time you picked.`,
  checkInOff: (handle: string) => `${handle} called off the time you planned. You can pick another.`,
  taskSet: (handle: string) => `${handle} has a small task for you, if you want it.`,
  taskYes: (handle: string) => `${handle} said yes to the task you set.`,
  taskNo: (handle: string) => `${handle} passed on the task you set. That's his call.`,
  taskDone: (handle: string) => `${handle} finished the task you set, and wanted you to know.`,
  stepDone: (handle: string) => `${handle} says he did the step you co-signed. You can confirm it.`,
  taskConfirmed: (handle: string) => `${handle} saw that you did it. Sharp.`,
  checkInSoon: () => 'You planned to talk with somebody soon. Open it for the time.',
  grootChoice: (handle: string) => `${handle} can't walk with you right now. Wait for him, or ask for somebody else: you choose.`,
  grootOffer: () => 'We may have a grootman for you. Say yes or no.',
  grootOfferHis: () => 'A man asked for a grootman. Could you walk with him?',
  grootPaired: (handle: string) => `${handle} is your grootman now. You both said yes.`,
  grootPairedHis: (handle: string) => `You walk with ${handle} now. You both said yes.`,
  grootNoMatch: () => 'The man you said yes to is not walking with you after all. Thank you for being open to it.',
  grootStillLooking: () => 'That grootman can\'t walk with you right now. We are still looking.',
  goalNews: (handle: string) => `${handle} showed you how a goal you co-signed is going.`,
  weeklyAsked: (handle: string) => `${handle} started a Plan and asks you to check in with him every week.`,
  backAsked: (handle: string) => `${handle} asked you to back a Plan.`,
  backed: (handle: string) => `${handle} co-signed your Plan.`,
  backTweak: (handle: string) => `${handle} suggested a small change to your Plan.`,
  backPassed: (handle: string) => `${handle} can't co-sign this one. Your Plan carries on.`,
  crewOpen: () => 'Your crew is open. A moderator holds it, and you are in.',
  crewDeclined: () => 'A moderator did not open the crew you asked for. The reason is under My crew.',
  crewFound: () => 'A crew with the theme, language and time you picked is open.',
  crewOffer: () => 'A moderator found another crew you could move to. Read its charter first, then decide.',
  linkupOff: (when: string) => `The link-up on ${when} is off.`,
  linkupOn: (when: string) => `The link-up on ${when} is on after all. Say again if you are coming.`,
  missedYou: () => 'A brother in your crew missed you this week. Come by when it suits you.',
  challengeInvite: () => 'Another Fireside has challenged one of yours. Say yes, or let it go.',
  challengeStarted: () => 'A Fireside challenge has started. Play, cheer or leave it.',
  challengeDone: () => 'A Fireside challenge you were in has finished. See how it went.',
  rallyAsk: () => 'Brothers want to back you on something you posted. Nothing happens unless you say yes.',
  rallyOpened: () => 'A moderator opened a rally on your post. Words open there.',
  staffNotice: () => 'A moderator made a decision about something you posted. The reason is in Staff notices.',
  secondLook: () => 'A second moderator has looked again. The answer is in Staff notices.',
  bookingConfirmed: (expert: string, day: string, time: string) => `${expert} confirmed ${day}, ${time}.`,
  bookingDeclined: (expert: string, colleague?: string) => `${expert} could not make that time. ${colleague ? `They suggest ${colleague}. Pick any professional you want.` : 'Pick another.'}`,
  bookingCalledOff: (expert: string, day: string, time: string, colleague?: string) => `${expert} can't make ${day}, ${time} after all. It is not about you. ${colleague ? `They suggest ${colleague}. Pick any professional you want.` : 'You can pick another time.'}`,
  bookingNotMet: (expert: string, day: string, time: string) => `You and ${expert} did not meet on ${day}, ${time}. That is all right, and nothing is held against you. You can pick another time.`,
  bookingOffered: (expert: string, old: string, to: string) => `${expert} can't make ${old}, but can do ${to}. It is not booked until you say yes.`,
  bookingOfferTaken: (member: string, day: string, time: string) => `${member} said yes to your time: ${day}, ${time}.`,
  bookingRequested: (member: string, day: string, time: string) => `${member} asked for a session: ${day}, ${time}.`,
  bookingMoved: (member: string, day: string, time: string) => `${member} moved his session. New time to answer: ${day}, ${time}.`,
  bookingCancelled: (member: string, day: string, time: string) => `${member} cancelled: ${day}, ${time}.`,
  bookingGone: (day: string, time: string) => `A session you confirmed is off: ${day}, ${time}. That time is free again.`, // F468: his account is gone, so nobody is named
  freeSession: () => 'Something you asked to be told about is open. Look under your bookings.',
  bookingSoon: () => 'You have something booked soon. Open it for the time.',
  notesAsked: () => 'A man asked about the notes you keep.', // F352: never which man, nor what about
  handoverNote: () => 'A professional wrote a note you can read and pass on. Nobody else has it.', // F357: never who, nor what about
  handoverPassed: () => 'A man passed a note on to you.',
  notesAnswered: () => 'There is an answer to what you asked for. Look under your bookings.',
  questionAsked: () => 'A new question is waiting for you.',
  questionLeft: () => "The professional you asked can't answer now. Take your question back and ask somebody else.",
  questionAnswered: () => 'There is an answer waiting for you.',
  verified: () => 'A person checked your file. You are verified — sign in again to open the expert view.',
  declined: () => 'A person looked at your file and could not confirm it. Sign in again and open this to read why.',
  postHeld: () => 'Your post is waiting for a person to look at it. Only you can see it for now. Open this to read why.',
  postLive: () => 'A person looked at your post. The other men can see it now.',
  passOnAsked: () => 'A professional asks if they may give your name to a colleague. You decide.',
  passedToYou: () => 'A man said yes to being passed on to you. Open this to see who.',
  lookedAgain: () => 'Somebody on the team read one of your decisions again. Only you can see what they wrote.',
  editsAnswered: () => 'The team has answered you about the earlier versions you asked for.',
  sideAsked: () => 'The team wants to hear your side of something. Open this to read it and to answer.',
  sideGiven: () => 'A professional has answered what the team asked.',
  sideClosed: () => 'The team has finished with what they asked you about. Open this to read it.',
  moreAsked: () => 'The person checking your file needs something more. Open this to read what.'
};

/** F9: one line to every man in these Firesides who left "Notify me" on, except the man who did it. */
export const notifyRoom = (roomIds: string[], text: string, ref: string, why: Why, except: string): Promise<void> => finishing(writeRoom(roomIds, text, ref, why, except));
async function writeRoom(roomIds: string[], text: string, ref: string, why: Why, except: string): Promise<void> {
  try {
    await getPool('operational').query(
      `INSERT INTO operational.notifications (account_id, kind, text, ref, why)
       SELECT DISTINCT m.account_id, 'Rooms', $2::text, $3::text, $4::text FROM operational.room_members m JOIN operational.accounts a ON a.id = m.account_id AND a.deletion_requested_at IS NULL AND a.role = 'member'
         LEFT JOIN operational.room_prefs s ON s.account_id = m.account_id AND s.room_id = m.room_id
        WHERE m.room_id = ANY($1) AND m.account_id <> $5::uuid AND COALESCE(s.notify, true) AND ${HEARS('m.account_id', '$5::uuid')} AND ${WANTS('m.account_id', '$6::text')}`, [roomIds, text.slice(0, 200), ref, why, except, kindOf(why)]);
  } catch { log.error('notify_failed', {}); }
}

/**
 * Rooms-kind notifications for a reaction are ONE line per post that updates its count, not one per tap. F413: one at a time for each post, counted in his
 * turn, so men who react together make one line with the right number; only that line is made new, never another about the same post; and his own reaction is not news to him.
 */
export const notifyReaction = (postId: string, from: string): Promise<void> => finishing(writeReaction(postId, from));
async function writeReaction(postId: string, from: string): Promise<void> {
  try {
    const p = (await getPool('operational').query('SELECT account_id, room_id FROM operational.posts WHERE id = $1 AND account_id <> $2', [postId, from])).rows[0];
    if (!p || !(await notifyAllowed(p.account_id, p.room_id))) return; // L607: his "Notify me" for this room is off
    const c = await getPool('operational').connect();
    try {
      await c.query('BEGIN'); await c.query(`SELECT pg_advisory_xact_lock(hashtextextended('reaction-line:' || $1, 0))`, [postId]);
      const r = (await c.query(
        `SELECT p.account_id, r.id AS room_id, r.name AS room, r.sensitive, (SELECT count(DISTINCT account_id)::int FROM operational.reactions x WHERE x.post_id = p.id AND x.account_id <> p.account_id) AS n
           FROM operational.posts p JOIN operational.rooms r ON r.id = p.room_id WHERE p.id = $1 AND ${HEARS('p.account_id', '$2')} AND ${WANTS('p.account_id', '$3::text')}`, [postId, from, kindOf('your_post')])).rows[0];
      if (r?.n) {
        const mine = [r.account_id, lines.respect(r.n, roomForLine({ id: r.room_id, name: r.room, sensitive: r.sensitive })).slice(0, 200), postId];
        const upd = await c.query(`UPDATE operational.notifications SET text = $2, created_at = clock_timestamp(), read_at = NULL WHERE account_id = $1 AND kind = 'Rooms' AND ref = $3 AND why = 'your_post'`, mine);
        if (!upd.rowCount) await c.query(`INSERT INTO operational.notifications (account_id, kind, text, ref, why, created_at) VALUES ($1, 'Rooms', $2, $3, 'your_post', clock_timestamp())`, mine);
      }
      await c.query('COMMIT');
    } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  } catch { log.error('notify_failed', {}); }
}

/** F17: ONE line per conversation, made new again by the next message; never a word of the message. `messageId`: the message it is about. */
export const notifyMessage = (accountId: string, threadId: string, messageId: string, from: { id: string; handle: string }): Promise<void> => finishing(writeMessage(accountId, threadId, messageId, from));
async function writeMessage(accountId: string, threadId: string, messageId: string, from: { id: string; handle: string }): Promise<void> {
  try {
    await getPool('operational').query(
      `-- F111: this runs after the message is saved and is not waited for. If he has read, removed or lost the message by then, there is nothing to tell him.
       -- L763: the message is held until this line is saved. Reading, removing and deleting all change the message first and clear the notice after, so they wait and then clear this one.
       -- One message only, and his account before it (as the deletion job takes them): so this and another act never wait for each other
       WITH him AS MATERIALIZED (SELECT 1 FROM operational.accounts WHERE id = $1::uuid FOR KEY SHARE),
            waiting AS MATERIALIZED (SELECT 1 FROM operational.dm_messages m WHERE EXISTS (SELECT 1 FROM him) AND m.id = $5::uuid AND m.read_at IS NULL AND m.deleted_at IS NULL FOR SHARE)
       INSERT INTO operational.notifications (account_id, kind, text, ref, why) SELECT $1::uuid, 'Mentions', $2::text, $3::text, 'message' WHERE ${HEARS('$1::uuid', '$4::uuid')} AND ${WANTS('$1::uuid', '$6::text')}
         AND EXISTS (SELECT 1 FROM waiting)
       ON CONFLICT (account_id, ref) WHERE why = 'message' DO UPDATE SET created_at = now(), read_at = NULL`, [accountId, lines.message(from.handle), threadId, from.id, messageId, kindOf('message')]);
  } catch { log.error('notify_failed', {}); }
}

/** F5 (A26): where a line leads, from what brought it; null when there is no page for it. A post opens as its own page (N8). */
export function hrefFor(why: Why | null, ref: string | null): string | null {
  switch (why) {
    case 'your_post': case 'your_answer': case 'your_rally': return ref ? `/posts/${ref}` : null;
    case 'rally_ask': return ref ? `/rally/confirm?post=${ref}` : null;
    case 'crew_yours': case 'crew_nudge': return ref ? `/crews/${ref}` : null;
    case 'crew_wait': case 'crew_move': return ref ? `/crews/charter?crew=${ref}` : null;
    case 'crew_asked': return '/crews';
    case 'linkup_off': case 'linkup_on': return '/events/linkups';
    case 'challenge': case 'challenge_part': return ref ? `/challenges/${ref}` : null;
    case 'held_post': return '/posts/held';
    case 'staff_notice': case 'second_look': return '/messages/notices';
    case 'shoutout': return '/shoutouts';
    case 'backAsked': return '/cosign';
    case 'stepDone': return ref ? `/cosign/${encodeURIComponent(ref)}` : '/cosign';
    case 'grootAway': case 'grootBack': case 'grootPaired': return '/?screen=bigbro';
    case 'grootChoice': return '/grootman/choose';
    case 'grootOffer': case 'grootStillLooking': case 'grootStepped': case 'grootOver': return '/grootman/ask';
    case 'taskSet': case 'taskConfirmed': return '/better-man/tasks/offer';
    case 'detailsAsked': return '/privacy/details';
    case 'detailsShared': return '/expert/bookings';
    case 'journalAsked': return '/journal/send';
    case 'journalAnswer': return '/expert/journal';
    case 'toolsSent': return '/expert/tool-use';
    case 'proTaskSet': case 'proTaskConfirmed': return '/better-man/tasks/offer';
    case 'proTaskAnswer': return ref ? `/expert/tasks/${encodeURIComponent(ref)}` : '/expert/tasks';
    case 'taskAnswer': return ref ? `/grootman/task/${encodeURIComponent(ref)}` : null;
    case 'checkInAsked': case 'checkInYes': case 'checkInOff': case 'checkInSoon': return ref ? `/grootman/check-in/${encodeURIComponent(ref)}` : null;
    case 'grootOfferHis': return '/grootman/match';
    case 'grootPaused': case 'grootRoleEnded': case 'grootOpenAgain': case 'grootPairedHis': case 'grootNoMatch': return '/grootman';
    case 'grootLookAsked': case 'grootWarnLookAsked': return '/admin/grootmen';
    case 'grootWarned': case 'grootWarnLookAnswered': return '/grootman/warning';
    case 'grootLookAnswered': return '/grootman/second-look';
    case 'grootEnded': return ref ? `/grootman/ended/${encodeURIComponent(ref)}` : '/grootman';
    case 'goalNews': return '/grootman/requests';
    case 'weeklyAsked': return '/grootman';
    case 'grootAsked': return '/grootman/requests';
    case 'talk_ask': return ref ? `/messages/requests/${ref}` : '/messages';
    case 'talk_yes': case 'message': return ref ? `/messages/${ref}` : '/messages';
    case 'contact': return '/settings/contact';
    case 'fireside_request': return '/firesides/request';
    case 'ban': return '/banned';
    case 'banAsked': case 'banLook': case 'banDecided': return '/moderate/bans';
    case 'roleEnded': case 'lookAnswered': return '/staff/ended';
    case 'expert_file': return '/expert/check';
    case 'pass_on': return ref ? `/bookings/pass-on/${ref}` : '/bookings';
    case 'handover_note': return '/bookings/handover';
    case 'handover_passed': return '/expert/handover';
    case 'passed_to_you': return '/expert/referrals';
    case 'looked_again': return '/staff/look-again';
    case 'questionLeft': case 'questionAnswered': return '/ask-expert/mine';
    case 'workLeft': return '/admin';
    case 'registerChecked': return '/expert/registration';
    case 'questionAsked': return '/expert/questions';
    case 'notesAsked': return '/expert/notes';
    case 'notesAnswered': case 'notesLeft': return '/bookings/notes';
    case 'edits_answered': return '/expert/edits';
    case 'side_asked': return '/expert/reports';
    case 'side_given': case 'side_given_team': return '/moderate'; // he gives his reason there first: every reading is logged with one
    case 'breakGlass': return '/admin/break-glass';
    case 'staffThanks': return '/staff/goodbye';
    case 'roleTaken': case 'staffLeaving': case 'lookAsked': return '/admin/access';
    case 'roleGiven': return '/staff/notice';
    case 'inviteWrong': return '/admin/invites';
    case 'quality_asked': return '/expert/check-in';
    case 'quality_answered': case 'quality_answered_team': return '/admin/sessions/check-in';
    case 'thanked': return '/expert/thanks';
    case 'talk': return '/expert/talks';
    case 'supervisionGiven': case 'supervisionEnded': case 'supervisionFlag': case 'supervisionTime': return '/expert/supervision';
    case 'partner': return '/partner';
    case 'partnerLesson': return ref ? `/partner/lessons/${ref}` : '/partner';
    case 'lesson': return ref ? `/expert/lessons/${ref}` : '/expert/lessons';
    case 'powerCut': case 'rotaAsked': case 'rotaOff': case 'rotaSwapDone': case 'rotaSwapNo': case 'rotaSwapOver': case 'rotaSwapOpen': case 'rotaSwapGone': return '/staff/rota';
    case 'rotaNo': return '/admin/rota';
    case 'incidentOpened': return '/admin/incidents';
    case 'incidentYours': return ref ? `/admin/incidents?id=${ref}` : '/admin/incidents';
    case 'studyOpened': return ref ? `/admin/studies/${ref}` : '/admin/studies';
    case 'releaseAsked': case 'releaseDone': return '/admin/releases';
    case 'approvalAsked': case 'approvalDone': return '/admin/approvals';
    case 'talk_question': return ref ? `/events/on/${ref}/ask` : '/events';
    case 'eventOff': return ref ? `/events/on/${ref}` : '/events';
    case 'fund': return '/better-man/brothers-fund';
    case 'backAnswer': case 'stepConfirmed': return '/better-man/plans';
    case 'welcome': return '/majita/new-brothers';
    case 'booking': return '/profile/pros';
    case 'free_session': return '/bookings/sessions';
    case 'booking_for_you': return '/expert/bookings';
    case 'booking_reminder': case 'booking_offer': return ref ? `/bookings/confirmation?id=${ref}` : '/bookings';
    default: return null;
  }
}

/** F489: his newest 50, and every older one he has not read, up to 200. Without the second part "Mark all read" would tick off lines he was never shown. */
const SHOWN = `SELECT id FROM (SELECT id, read_at, row_number() OVER (ORDER BY created_at DESC, id) AS n FROM operational.notifications WHERE account_id = $1) x WHERE n <= 50 OR read_at IS NULL ORDER BY n LIMIT 200`;
export async function listNotifications(accountId: string) {
  const { rows } = await getPool('operational').query(
    `SELECT id, kind, text, ref, why, created_at AS "createdAt", read_at IS NULL AS unread FROM operational.notifications WHERE id IN (${SHOWN}) ORDER BY created_at DESC, id`, [accountId]);
  return rows.map(({ ref, ...n }) => ({ ...n, href: hrefFor(n.why, ref) })); // the ref stays here: for a notice it is the report's id
}

export async function markAllRead(accountId: string): Promise<number> {
  const r = await getPool('operational').query(`UPDATE operational.notifications SET read_at = now() WHERE id IN (${SHOWN}) AND read_at IS NULL`, [accountId]);
  return r.rowCount ?? 0;
}
