import { getPool } from './db';

/**
 * F164 (PR-42, MD-22) — what MCSA records about a staff member's own work, for him to read. AUDIT store, his own entries only: the
 * session decides whose. Newest first. Nobody else's name, no id and no words of a man: the log never held the words, and an id that is
 * in it is left out here. An entry this list has no words for is still shown, by the name it is recorded under: nothing is kept from him.
 */
export const DID: Record<string, string> = {
  'account.created': 'You opened your account', 'auth.signin': 'You signed in', 'auth.failed': 'A sign-in did not work', 'auth.recovered': 'You used a recovery code',
  'auth.recovery_failed': 'A recovery code did not work', 'auth.recovery_codes_regenerated': 'You made new recovery codes', 'auth.signout_others': 'You signed out your other phones',
  'auth.mfa_enrolled': 'You set up the second step', 'auth.mfa_ok': 'You passed the second step', 'auth.mfa_failed': 'The second step did not work', 'auth.passkey_enrolled': 'You added a passkey', 'auth.passkey_ok': 'You used a passkey',
  'clinical.decrypt': 'You opened a help request', 'registration.decrypt': "You opened a professional's registration number", 'question.decrypt': 'You opened a question', 'details.decrypt': 'You opened a name and area a man shared',
  'credential.viewed': "You opened a professional's document", 'decrypt.refused_held': 'You tried to open something while your reading was stopped', 'decrypt.released': "You let a colleague's reading start again",
  'decrypt.held': 'Your reading was stopped: many private things opened in a short time',
  'question.paused': 'Opening questions was paused for you: many in a short time', 'details.paused': 'Opening shared details was paused for you: many in a short time',
  'ticket.claimed': 'You took a ticket', 'ticket.progress': 'You wrote down a step on a ticket', 'ticket.returned': 'A ticket went back to the queue', 'clinical.care_read': 'You opened a care conversation', 'clinical.care_posted': 'You wrote in a care conversation', 'clinical.care_closed': 'You closed a care conversation',
  'oncall.on': 'You went on call', 'oncall.off': 'You went off call', 'staff.alert_device_added': 'You added a phone for alerts', 'staff.alert_device_removed': 'You removed a phone for alerts',
  'staff.choice': 'You answered one of your own choices', 'admin.pilot_viewed': 'You opened the list of people to ask about the pilot',
  'referral.asked': 'You asked a man if you may pass him on', 'referral.closed': 'You closed a man you passed on, or who was passed to you',
  'question.answered': 'You answered a question', 'booking.confirmed': 'You confirmed a session', 'booking.declined': "You said you couldn't make a session", 'booking.colleague_named': 'You named a colleague to men with a session', 'booking.called_off': 'You called off a session',
  'staff.step_back': 'You stepped back from the team', 'staff.step_back_undone': 'You chose to stay after all',
  'expert.more_asked': 'You asked a professional for more before you decide', 'expert.second_look_asked': 'You asked for a second look at your check',
  'break_glass.reviewed': 'You looked at why a colleague opened something closed',
  'role.look_answered': 'You answered a second look at a role',
  'huddle.taken_down': "You took down a colleague's words in a huddle", 'huddle.own_taken_down': 'You took down your own words in a huddle',
  'ban.asked': 'You asked for a ban', 'ban.agreed': 'You agreed to a ban', 'ban.refused': 'You said no to a ban', 'ban.withdrawn': 'You took back a ban you asked for', 'ban.lifted': 'You ended a ban', 'ban.look_answered': 'You answered a second look at a ban', 'ban.look_asked': 'You asked for a second look at your ban',
  'approval.asked': 'You asked for something that needs two admins', 'approval.approved': "You said yes to another admin's request", 'approval.declined': "You said no to another admin's request", 'approval.withdrawn': 'You took your own request back',
  'invite.made': 'You made a link to join as a moderator', 'invite.taken_back': 'You took back a link to join', 'invite.accepted': 'You said yes to join as a moderator',
  'role.taken_away': 'You took a staff role away', 'access.list_viewed': 'You opened the list of who has access', 'expert.rechecked': "You looked up a professional's registration again",
  'staff.notice_read': 'You read what is written down about you', 'pro.notice_read': 'You read the notice for professionals', 'lesson.started': 'You started a lesson', 'lesson.signed': 'You signed a lesson and sent it for a second look', 'lesson.taken_back': 'You took a lesson back to change it', 'lesson.deleted': 'You deleted a lesson', 'lesson.approved': 'You said yes to a lesson', 'lesson.returned': 'You sent a lesson back with a note', 'lesson.published': 'You published a lesson', 'lesson.taken_down': 'You took a live lesson down', 'lesson.marked': 'You marked a lesson as sensitive', 'talk.proposed': 'You proposed a live talk', 'talk.withdrawn': 'You took back a live talk', 'talk.called_off': 'You called off a live talk', 'talk.scheduled': 'You gave a live talk its time', 'talk.sent_back': 'You sent a live talk back with a note', 'staff.thanked': 'You thanked a professional', 'demo.walked': 'You wrote down how a demo path went', 'power_cut.added': 'You put a power cut on the list', 'power_cut.taken_off': 'You took a power cut off the list', 'rota.put_on': 'You put somebody on the plan for a shift', 'rota.taken_off': 'You took a shift off the plan', 'rota.answered': 'You said if you can do a planned shift', 'rights_request.opened': 'You wrote down a data request', 'rights_request.step': 'You added to a data request', 'rights_request.closed': 'You closed a data request', 'incident.breach': 'You added to a breach file', 'incident.opened': 'You opened a record of something that went wrong', 'incident.step': 'You added to a record of something that went wrong', 'incident.closed': 'You closed a record of something that went wrong', 'pro.agreement_signed': 'You signed how professionals work here', 'shift.started': 'You started a shift', 'shift.ended': 'You ended a shift',
  'expert.paused': 'You paused for a while', 'expert.words_saved': 'You changed what men read about you', 'expert.back': 'You came back from a pause', 'expert.profile_saved': 'You saved your professional details', 'expert.credential_uploaded': 'You sent in a document', 'expert.submitted_for_review': 'You asked to be checked', 'expert.verified': 'You approved a professional', 'expert.declined': 'You turned down a professional', 'verify.queue_viewed': 'You opened the list of professionals to check',
  'report.decided': 'You decided a report', 'moderate.edits_opened': 'You opened the earlier versions a professional asked for', 'decision.looked_again': "You said what you would do about another moderator's decision", 'moderate.look_again_opened': 'You opened a decided post to read it again', 'transparency.sent': 'You sent a transparency report to the other admins', 'transparency.agreed': 'You agreed to a transparency report', 'transparency.refused': 'You said no to a transparency report', 'transparency.withdrawn': 'You took your transparency report back', 'edits.asked': 'You asked for the earlier versions of a post', 'edits.sent': 'You sent a professional the earlier versions of a post', 'edits.refused': 'You said no to a professional who asked for earlier versions', 'report.side_asked': 'You asked a professional for his side of a report', 'report.side_given': 'You gave your side of a report', 'second_look.decided': 'You decided a second look', 'moderate.report_opened': 'You opened one report', 'moderate.queue_viewed': 'You opened the reports', 'moderate.decisions_viewed': 'You opened the list of decisions', 'review.queue_viewed': 'You opened the review queue', 'review.marked_reviewed': 'You marked a post as looked at',
  'rally.opened': 'You opened a rally', 'rally.declined': 'You said no to a rally', 'rally.word_reviewed': 'You looked at words on a rally', 'crew.decided': 'You decided about a crew', 'crew.held': 'You held a crew', 'crew.move_offered': 'You offered a man another crew', 'crew.award_name_decided': "You decided a crew's award name",
  'fireside.request_decided': 'You decided about a new Fireside', 'room.pinned': 'You pinned something in a Fireside', 'room.unpinned': 'You took a pin off in a Fireside', 'room.pins_moved': 'You changed the order of the pins in a Fireside', 'room.auto_rules_set': "You changed what waits for a person in a Fireside", 'held.decided': 'You decided a post that was waiting', 'burst.held': 'You held many posts that say almost the same', 'moderate.burst_viewed': 'You opened the posts that say almost the same', 'moderate.held_viewed': 'You opened the posts that are waiting', 'room.rules_set': "You changed a Fireside's rules", 'fund.decided': 'You decided about the fund', 'fund.money': "You wrote down the fund's money", 'contact.answered': 'You answered a message to the team', 'goodbye.removed': 'You removed what a man wrote when he left',
  'grootman.suggested': 'You suggested a grootman', 'grootman.suggestion_withdrawn': 'You took back a suggestion', 'expert.announce_set': 'You said if men see you as new', 'grootman.support_logged': 'You wrote down or planned a support talk with a grootman', 'grootman.role_ended': "You ended a grootman's role", 'grootman.role_given_back': 'You gave a grootman his role back',
  'event.posted': 'You posted an event', 'event.called_off': 'You called off an event', 'sponsor.added': 'You added a sponsor', 'sponsor.code_issued': 'You made a sponsor code', 'sponsor.code_taken_back': 'You took back a sponsor code', 'sponsor.pool_set': "You set a sponsor's sessions", 'award.period_opened': 'You opened an award', 'award.period_closed': 'You closed an award',
  'evidence.exported': 'You exported the evidence file', 'audit.log_viewed': 'You opened the log', 'audit.chain_checked': 'You checked the log', 'sessions.desk_viewed': 'You opened the sessions page', 'lockdown.started': 'You started a security lockdown', 'lockdown.not_started': 'You tried to start a lockdown', 'lockdown.ended': 'You ended a lockdown', 'lockdown.unlock_vote': 'You voted to end a lockdown', 'room.weekly_opened': 'You opened a weekly thread', 'room.weekly_closed': 'You closed a weekly thread',
  'lockdown.break_glass': 'You opened something during a lockdown'
};
/** Pages that show other people: which one, in words, and how many he saw. */
const SEEN: Record<string, string> = {
  distress_review: 'the review queue', report_review: 'the reports', report_filed: 'who sent the reports', rally_review: 'the rally requests', booking: 'the sessions', expert_file: "a professional's file", fireside_request: 'the Fireside requests',
  second_look: 'the second looks', edit_history: 'the earlier versions of a post', crew_request: 'the crew requests', fund_request: 'the fund requests', contact_note: 'the messages to the team', grootman_break: 'the grootmen page', grootman_away: 'the grootmen page', grootman_match: 'the grootmen page', grootman_leaving: 'the grootmen page'
};
const PAGE = 50;
export interface RecordLine { at: string; did: string; reason: string | null }
export async function myStaffRecord(me: string, before: string | null = null): Promise<{ lines: RecordLine[]; older: string | null }> {
  const { rows } = await getPool('audit').query(
    `SELECT l.id::text AS place, l.at, l.event_type AS type, l.meta->>'reason' AS reason, l.meta->>'what' AS what, jsonb_array_length(CASE WHEN jsonb_typeof(l.meta->'subjects') = 'array' THEN l.meta->'subjects' ELSE '[]' END) AS men
       FROM audit.log l WHERE l.actor = $1 AND ($2::bigint IS NULL OR l.id < $2::bigint) ORDER BY l.id DESC LIMIT $3`, [me, before, PAGE + 1]);
  const lines = rows.slice(0, PAGE);
  return {
    lines: lines.map((r) => ({
      at: r.at.toISOString(),
      did: r.type === 'record.read' ? `You opened ${(r.what && SEEN[r.what]) || 'a staff page'}, with ${r.men === 1 ? '1 person' : `${r.men} people`} on it` : (DID[r.type] ?? `Recorded as "${r.type}"`),
      reason: /\.decrypt$/.test(r.type) && r.reason ? String(r.reason).slice(0, 300) : null // the reason he gave himself, and only that
    })),
    older: rows.length > PAGE ? lines[PAGE - 1].place : null
  };
}
/** The times his reading was stopped, and when it started again. OPERATIONAL store. Who let it start again is not said: he can ask. */
export async function myHolds(me: string): Promise<{ from: string; until: string | null; note: string | null }[]> {
  const { rows } = await getPool('operational').query('SELECT held_at, released_at, release_note FROM operational.staff_holds WHERE account_id = $1 ORDER BY held_at DESC LIMIT 20', [me]);
  return rows.map((r) => ({ from: r.held_at.toISOString(), until: r.released_at?.toISOString() ?? null, note: r.release_note }));
}
