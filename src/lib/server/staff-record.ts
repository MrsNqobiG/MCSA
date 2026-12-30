import { getPool } from './db';

/**
 * L1143 (MD-22, PR-42): what the app has recorded about one staff member's work, for that person alone. Read from the hash-chained audit log by
 * their own account id, so a line can't be quietly removed. No man is ever named or pointed at: ids stay here, and only the words below, a
 * decision word and the reason they typed themselves go out. ⟦COPY-UNREVIEWED⟧
 */
export const WORK: Record<string, string> = {
  'auth.signin': 'You signed in', 'auth.mfa_ok': 'Your sign-in code was right', 'auth.mfa_failed': 'Your sign-in code was wrong', 'auth.mfa_enrolled': 'You set up your sign-in code',
  'auth.passkey_ok': 'You signed in with a passkey', 'auth.passkey_enrolled': 'You added a passkey', 'auth.passphrase_changed': 'You changed your passphrase',
  'auth.recovered': 'You got back in with a recovery code', 'auth.recovery_codes_regenerated': 'You made new recovery codes', 'auth.signout_others': 'You signed out your other devices',
  'staff.alert_device_added': 'You turned on alerts on a device', 'staff.alert_device_removed': 'You turned off alerts on a device', 'oncall.on': 'You went on call', 'oncall.off': 'You came off call',
  'record.read': "You opened a page that showed men's details", 'clinical.decrypt': 'You opened a help request', 'question.decrypt': "You opened a man's question", 'registration.decrypt': 'You opened a registration number',
  'credential.viewed': 'You opened a professional document', 'clinical.care_read': 'You read a care conversation', 'clinical.care_posted': 'You wrote in a care conversation', 'clinical.care_closed': 'You closed a care conversation',
  'ticket.claimed': 'You took a help request', 'ticket.progress': 'You recorded a step on a help request', 'ticket.returned': 'A help request you had went back to the others', 'ticket.name_removed': 'A name was taken off a help request you had',
  'question.answered': 'You answered a question', 'question.paused': 'Reading questions was paused for you for a while',
  'booking.confirmed': 'You confirmed a session', 'booking.declined': 'You declined a session', 'booking.time_offered': 'You offered another time', 'booking.called_off': 'You called off a session', 'booking.hours_set': 'You changed your hours', 'sessions.desk_viewed': 'You opened the sessions desk',
  'expert.profile_saved': 'You saved your professional details', 'expert.shown_saved': 'You changed what men see on your profile', 'expert.credential_uploaded': 'You sent in a document', 'expert.submitted_for_review': 'You sent your details to be checked',
  'expert.verified': 'You verified a professional', 'expert.declined': 'You declined a professional', 'verify.queue_viewed': 'You opened the list of professionals to check',
  'moderate.queue_viewed': 'You opened the moderation page', 'moderate.decisions_viewed': 'You opened past decisions', 'moderate.member_viewed': 'You opened what was decided about a man before', 'moderate.ai_suggested': 'You asked for a suggestion on a report', 'report.decided': 'You decided a report', 'second_look.decided': 'You decided a second look',
  'review.queue_viewed': 'You opened the distress queue', 'review.marked_reviewed': 'You marked an item as looked at',
  'rally.opened': 'You opened a rally', 'rally.declined': 'You declined a rally', 'rally.word_reviewed': 'You decided on words for a rally', 'shift.note_left': 'You left a note for the next shift', 'shift.note_read': 'You read a note from an earlier shift', 'shift.note_taken_back': 'You took back a shift note',
  'fireside.request_decided': 'You decided a Fireside request', 'room.rules_set': 'You changed the rules of a room',
  'room.weekly_opened': 'You opened a weekly Fireside', 'room.weekly_closed': 'You closed a weekly Fireside', 'crew.decided': 'You decided a crew request', 'crew.held': 'You took over a crew', 'crew.move_offered': 'You offered a crew move', 'crew.award_name_decided': 'You decided an award name',
  'fund.decided': "You decided a request to the brother's fund", 'fund.money': "You changed the money in the brother's fund", 'contact.answered': 'You answered a note to the team', 'contact.deleted': 'You removed a note to the team', 'goodbye.removed': 'You removed a goodbye answer',
  'invites.made': 'You made invite links', 'invites.cancelled': 'You cancelled an invite link', 'audit.chain_checked': 'You checked the record for changes', 'evidence.exported': 'You exported the record',
  'decrypt.held': 'Reading was paused for you, for another person to check', 'decrypt.refused_held': 'You tried to read while reading was paused for you', 'decrypt.released': "You ended a pause on someone's reading",
  'lockdown.started': 'You locked private records', 'lockdown.unlock_vote': 'You voted to unlock private records', 'lockdown.ended': 'Your vote unlocked private records', 'lockdown.break_glass': 'You opened a help request while records were locked'
};
/** Everything else an account can cause: what a man does as a member. The page says these are left out. */
export const NOT_WORK = /^(account|answer|challenge|checkin|consent|dm|goal|man_power|plan|post|shoutout|subject|talk|test|welcome)\.|^(auth\.(failed|recovery_failed)|audit\.selftest|booking\.(requested|cancelled|moved|offer_refused|offer_taken)|contact\.sent|crew\.requested|fireside\.requested|fund\.(asked|taken_back)|lockdown\.not_started|question\.(asked|withdrawn)|rally\.(requested|answered)|report\.filed|review\.queued|room\.(joined|left)|second_look\.asked|ticket\.(created|broadcast|lease_lapsed|timeout_fallback))$/;
const OUTCOME: Record<string, string> = { kept: 'kept', changed: 'changed', removed: 'removed', approved: 'approved', declined: 'declined', funded: 'funded', opened: 'opened' };
export const DAYS = 30, MOST = 200;
export type RecordLine = { at: Date; what: string; outcome: string; reason: string; times: number };

/** Their own work in the last 30 days, newest first. The same thing within the same minute is one line with a count. */
export async function staffRecord(accountId: string): Promise<{ lines: RecordLine[]; more: boolean }> {
  const { rows } = await getPool('audit').query(
    `SELECT at, event_type AS kind, coalesce(meta->>'decision', meta->>'outcome') AS outcome, meta->>'reason' AS reason FROM audit.log
      WHERE at > now() - make_interval(days => $2) AND actor = $1 AND event_type = ANY($3) AND coalesce(meta->>'role', '') <> 'member' ORDER BY id DESC LIMIT $4`, [accountId, DAYS, Object.keys(WORK), MOST + 1]);
  const lines: RecordLine[] = [], minute = (d: Date) => Math.floor(d.getTime() / 60_000);
  for (const r of rows.slice(0, MOST)) {
    // the app's own code for why a request went back is not something they typed
    const l: RecordLine = { at: r.at, what: WORK[r.kind], outcome: OUTCOME[r.outcome] ?? '', reason: r.kind === 'ticket.returned' ? '' : (r.reason ?? ''), times: 1 };
    const last = lines.at(-1);
    if (last && last.what === l.what && last.outcome === l.outcome && last.reason === l.reason && minute(last.at) === minute(l.at)) last.times++; else lines.push(l);
  }
  return { lines, more: rows.length > MOST };
}
