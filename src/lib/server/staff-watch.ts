import monitor from '../../../config/monitor.v0.json';
import watch from '../../../config/security-watch.v0.json';

/**
 * F165 (MD-21) — every check that runs on the work of staff, and on the app, in plain words. Every number is read from the config the
 * checks themselves run on, never typed, and a test fails when a check has no words here. No personal data.
 */
export interface Watch { name: string; reads: string; when: string; then: string }
const d = monitor.detectors, w = watch;
const mins = (s: number) => (s % 3600 === 0 ? (s === 3600 ? 'an hour' : `${s / 3600} hours`) : `${Math.round(s / 60)} minutes`);
const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
const LOOK = 'It marks it for an admin to look at. Nothing happens to you by itself.', CALL = 'The people who run the app are called at once.', LATER = 'It is listed for the people who run the app.';

/** `on` names the config entries each line stands for */
export const ABOUT_YOU: (Watch & { on: string[] })[] = [
  { on: ['decrypt_volume'], name: 'Many private things opened', reads: 'How many help requests, questions and shared details were opened, by whom, and when. Never what was in them.',
    when: `One person opens more than ${d.decrypt_volume.hardCeilingPerActor} in ${mins(d.decrypt_volume.windowSeconds)}, or everybody together opens more than ${d.decrypt_volume.hardCeiling}, or far more than is usual.`,
    then: `Over ${d.decrypt_volume.hardCeilingPerActor} in ${mins(d.decrypt_volume.windowSeconds)}, your reading of help requests stops by itself until a different admin has looked and written why it may start again. Taking tickets does not stop.` },
  { on: ['justification_clustering'], name: 'The same reason every time', reads: 'If the reasons typed for opening something are the same or different. A scrambled form is compared, never the words.',
    when: `In ${mins(d.justification_clustering.windowSeconds)}, ${d.justification_clustering.minEvents} or more reasons, and fewer than 1 in ${Math.round(1 / d.justification_clustering.maxDistinctRatio)} are different.`, then: LOOK },
  { on: ['off_hours_privileged'], name: 'Private things opened at night', reads: 'The hour at which private things or queues were opened.',
    when: `${d.off_hours_privileged.minEvents} or more in ${mins(d.off_hours_privileged.windowSeconds)}, between ${hour(d.off_hours_privileged.quietHoursSAST[0])} and ${hour(d.off_hours_privileged.quietHoursSAST[1])}. A night shift can set this off.`, then: LOOK },
  { on: ['claim_latency_drift'], name: 'How long tickets wait', reads: 'The time between a ticket being sent out and somebody taking it, for everybody together. Never one person.',
    when: `Tickets wait longer than ${d.claim_latency_drift.hardCeilingSeconds} seconds, or much longer than is usual.`, then: LATER },
  { on: ['login', 'login_failed', 'export', 'decrypt', 'tripwire'], name: 'A sudden change in one account', reads: 'For staff accounts only: sign-ins, sign-ins that failed, private things opened, and files taken out. How many, and when.',
    when: `In ${mins(w.bucketSeconds)}: more than ${w.ceilingPerBucket.login} sign-ins, ${w.ceilingPerBucket.login_failed} that failed, ${w.ceilingPerBucket.decrypt} private things opened, or ${w.ceilingPerBucket.export} files taken out. Or a slow rise over about ${mins(w.flagWithinMinutes.slow_decrypt_ramp * 60)}. A member's own sign-ins are never watched.`, then: LOOK },
  { on: ['staff_refused'], name: 'Trying a staff page that is not yours', reads: 'For everybody who is signed in: each time somebody is turned away from a staff page, which page, and when. Never the address typed.',
    when: `More than ${w.ceilingPerBucket.staff_refused} in ${mins(w.bucketSeconds)}, or far more than is usual. A wrong link can do it once or twice.`, then: LOOK },
  { on: ['iforest'], name: 'An hour that looks unusual', reads: 'The same counts, an hour at a time. This one is a computer model. It learned from made-up days, not from real people.',
    when: `An hour looks very different from the made-up normal days. It can be wrong: it is set to about ${w.iforest.falseAlarmBudgetPerDay} false alarm a day at most.`, then: 'It marks it for an admin to look at. The model never acts and never decides.' }
];
export const ABOUT_APP: (Watch & { on: string[] })[] = [
  { on: ['tier1_unclaimed', 'fallback_fired', 'roster_empty', 'alerts_undelivered'], name: 'A man in danger who waits', reads: 'If an urgent ticket is taken in time, if an alert went out, and if anybody is on call.',
    when: `An urgent ticket passes its time, goes to the backup, or its alert has not gone out after ${d.alerts_undelivered.graceSeconds} seconds; or fewer than ${d.roster_empty.minActive} on call.`, then: CALL },
  { on: ['help_path_client_failure'], name: 'The help page failing on phones', reads: 'A count from phones that the help page did not save or open. Not whose phone.', when: `One or more in ${mins(d.help_path_client_failure.windowSeconds)}.`, then: CALL },
  { on: ['audit_write_failures', 'audit_queue_stalled', 'audit_chain_broken'], name: 'The log itself', reads: 'If every line was written, and if any line was changed afterwards.', when: `A line is lost, waits longer than ${mins(d.audit_queue_stalled.maxAgeSeconds)}, or was changed.`, then: CALL },
  { on: ['app_shed', 'load_shedding', 'ticket_api_errors', 'background_failures'], name: 'The app being too busy or failing', reads: 'Counts of pages and jobs that did not work. Never who was using them.', when: `Men are turned away, or more than ${Math.round(d.ticket_api_errors.hardCeilingRate * 100)} in 100 help requests fail to send, or a job in the background fails.`, then: 'When men are turned away, the people who run the app are called at once. The rest is listed for them.' },
  { on: ['directory_decay'], name: 'Help places that changed', reads: 'If the page a place of help was taken from has changed since.', when: 'The page is no longer the same.', then: LATER }
];
