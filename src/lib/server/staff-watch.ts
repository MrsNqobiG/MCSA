import monitor from '../../../config/monitor.v0.json';
import watch from '../../../config/security-watch.v0.json';

/**
 * MD-21 (L1149): what the app watches staff for, in plain words. Every number comes from the settings the watchers themselves read, never typed here.
 * SYSTEM names the monitor's rules that watch the app and not people; a new rule must join it or STAFF (tests/unit/staff-watch.test.ts). ⟦COPY-UNREVIEWED⟧
 */
const d = monitor.detectors, most = watch.ceilingPerBucket;
export const SYSTEM = ['tier1_unclaimed', 'fallback_fired', 'audit_write_failures', 'audit_queue_stalled', 'roster_empty', 'help_path_client_failure', 'app_shed', 'audit_chain_broken',
  'claim_latency_drift', 'ticket_api_errors', 'load_shedding', 'background_failures', 'directory_decay', 'alerts_undelivered'];
export const STAFF = ['decrypt_volume', 'justification_clustering', 'off_hours_privileged'];
export type Rule = { what: string; limit: string; then: string };

const span = (seconds: number) => (seconds === 3600 ? 'an hour' : seconds % 3600 === 0 ? `${seconds / 3600} hours` : `${Math.round(seconds / 60)} minutes`);
const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;
const near = span(watch.bucketSeconds * 2); // the watcher counts one stretch, or two together

/** Fixed rules that act by themselves. */
export const acts: Rule[] = [
  { what: "Opening men's help requests, or professionals' registration numbers", limit: `More than ${d.decrypt_volume.hardCeilingPerActor} in ${span(d.decrypt_volume.windowSeconds)}, by one person`,
    then: 'You can’t open more until an administrator, not you, lets you back in and gives a reason. You can still take and answer help requests.' },
  { what: 'Opening questions men asked a professional', limit: `More than ${d.decrypt_volume.hardCeilingPerActor} in ${span(d.decrypt_volume.windowSeconds)}, by one person`, then: 'Questions wait until the hour has moved on. Help requests are not affected.' },
  { what: 'Help requests opened by everyone together', limit: `${d.decrypt_volume.hardCeiling} different ones in ${span(d.decrypt_volume.windowSeconds)}`,
    then: 'Nobody can open more until two administrators agree. A professional can still open each one they have taken, once. If fewer than two administrators could agree, nothing is paused and an administrator is told.' }
];
/** Things that only make a mark for an administrator to read. */
export const marks: Rule[] = [
  { what: 'Signing in', limit: `More than ${most.login} times in ${near}`, then: '' },
  { what: 'Wrong sign-in codes', limit: `More than ${most.login_failed} in ${near}`, then: '' },
  { what: "Opening men's words", limit: `More than ${most.decrypt} times in ${near}`, then: '' },
  { what: 'Opening professionals’ documents, or taking a copy of evidence', limit: `More than ${most.export} times in ${near}`, then: '' },
  { what: 'Trying to open staff pages that are not for you', limit: `More than ${most.staff_refused} times in ${near}`, then: '' },
  { what: 'Doing one of these far more than you usually do', limit: 'Compared with your own last 24 hours, so there is no one number', then: '' },
  { what: 'An hour that looks unusual', limit: 'A program that learned from made-up days compares it with a usual hour. It can be wrong.', then: '' },
  { what: 'The same reason typed again and again', limit: `Counted for the whole team, from ${d.justification_clustering.minEvents} reasons in ${span(d.justification_clustering.windowSeconds)}. It sees that reasons repeat, never what they say.`, then: '' },
  { what: 'Opening private pages late at night', limit: `Counted for the whole team, from ${d.off_hours_privileged.minEvents} times in ${span(d.off_hours_privileged.windowSeconds)}, between ${hour(d.off_hours_privileged.quietHoursSAST[0])} and ${hour(d.off_hours_privileged.quietHoursSAST[1])}`, then: '' }
];
