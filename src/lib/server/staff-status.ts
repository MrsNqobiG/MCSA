import { alertTimings } from './alert-outbox';
import { getPool } from './db';
import { auditQueueNow } from './metrics';
import { monitorStatus, monitorTickSeconds } from './monitor';

/**
 * PR-06, X-24 (F220) — what is working and what is not, in words, for every member of staff. Counts and states only: never who
 * waits, who is on call or what a request is about. It reads and changes nothing. A part that does not answer in time says so:
 * "can't tell" is never shown as "fine".
 */
export type State = 'ok' | 'look' | 'down' | 'unknown';
export interface Check { id: 'roster' | 'alerts' | 'requests' | 'posts' | 'log' | 'watch'; name: string; state: State; line: string }
export interface Facts {
  roster: { first: number; backup: number } | null;
  alerts: { mode: string; late: number } | null;
  requests: { waiting: number; oldestSeconds: number; returned: number } | null;
  posts: number | null;
  log: { waiting: number; lost: number } | null;
  watch: { problems: number; ageSeconds: number | null } | null;
}
const LATE_SECONDS = 60, ANSWER_MS = 2000, KEEP_MS = 5000; // stand-ins
const some = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);
const long = (s: number) => (s < 120 ? 'under 2 minutes' : s < 7200 ? `${Math.floor(s / 60)} minutes` : `${Math.floor(s / 3600)} hours`);
const NO_ANSWER = 'We can\'t tell right now: this part did not answer.';

export function judge(f: Facts, slowAfter = alertTimings().escalateAfterSeconds): Check[] {
  const row = <T,>(id: Check['id'], name: string, fact: T | null, say: (x: T) => [State, string]): Check => { const [state, line] = fact === null ? ['unknown' as const, NO_ANSWER] : say(fact); return { id, name, state, line }; };
  return [
    row('roster', 'Who is on call', f.roster, (r) => !r.first ? ['down', `No professional is on call.${r.backup ? ` ${some(r.backup, 'backup is', 'backups are')} ready.` : ''}`]
      : [r.backup ? 'ok' : 'look', `${some(r.first, 'professional is', 'professionals are')} on call. ${r.backup ? `${some(r.backup, 'backup', 'backups')}.` : 'There is no backup.'}`]),
    row('alerts', 'Alerts to phones', f.alerts, (a) => a.mode === 'none' ? ['down', 'Alerts to phones are switched off. Requests show on the on-call desk only.'] : a.mode === 'fake' ? ['down', 'This is a demo: alerts do not reach real phones.']
      : a.late ? ['down', `${some(a.late, 'alert has', 'alerts have')} not gone out after a minute.`] : ['ok', 'No alert is stuck.']),
    row('requests', 'Urgent help requests', f.requests, (q) => !q.waiting ? ['ok', 'None is waiting for a professional.']
      : [q.oldestSeconds >= slowAfter ? 'down' : 'look', `${some(q.waiting, 'is', 'are')} waiting for a professional. The longest has waited ${long(q.oldestSeconds)}.${q.returned ? ` ${some(q.returned, 'was', 'were')} given back by a professional.` : ''}`]),
    row('posts', 'Posts a person must look at', f.posts, (n) => ['ok', n ? `${some(n, 'is', 'are')} waiting.` : 'None is waiting.']),
    row('log', 'The log of what staff do', f.log, (l) => l.lost ? ['down', `${some(l.lost, 'line was', 'lines were')} lost since the app last started.`] : l.waiting ? ['look', `${some(l.waiting, 'line waits', 'lines wait')} to be written.`] : ['ok', 'It is being written.']),
    row('watch', 'The app\'s own checks', f.watch, (w) => w.ageSeconds === null ? ['unknown', 'They have not run since the app last started.'] : w.ageSeconds > monitorTickSeconds * 4 ? ['down', `They last ran ${long(w.ageSeconds)} ago.`]
      : w.problems ? ['look', `They found ${some(w.problems, 'problem', 'problems')} an admin must look at.`] : ['ok', 'They run, and found nothing that is still open.'])
  ];
}

/** null when it fails or takes too long */
const soon = <T,>(run: () => Promise<T>): Promise<T | null> => { let t: ReturnType<typeof setTimeout>; return Promise.race([Promise.resolve().then(run).catch(() => null), new Promise<null>((r) => { t = setTimeout(() => r(null), ANSWER_MS); })]).finally(() => clearTimeout(t)); };
export async function facts(): Promise<Facts> {
  const op = () => getPool('operational'), cl = () => getPool('clinical');
  const [roster, late, requests, posts, log, watch] = await Promise.all([
    // the same people the alerts go to (alert-outbox.ts)
    soon(async () => { const r = (await op().query(`SELECT (count(*) FILTER (WHERE NOT o.is_backup))::int AS first, (count(*) FILTER (WHERE o.is_backup))::int AS backup FROM operational.on_call o JOIN operational.accounts a ON a.id = o.account_id
       WHERE o.active AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`)).rows[0]; return { first: r.first as number, backup: r.backup as number }; }),
    // text messages wait by design while they are switched off, so they are not counted as stuck
    soon(async () => (await cl().query(`SELECT count(*)::int AS n FROM clinical.alert_outbox o JOIN clinical.crisis_tickets t ON t.id = o.ticket_id WHERE o.status = 'pending' AND o.step <> 'sms' AND t.status IN ('broadcast', 'fallback') AND o.created_at < now() - make_interval(secs => $1)`, [LATE_SECONDS])).rows[0].n as number),
    soon(async () => { const r = (await cl().query(`SELECT count(*)::int AS waiting, COALESCE(extract(epoch FROM now() - min(COALESCE(round_started_at, created_at))), 0)::int AS oldest, (count(*) FILTER (WHERE alert_round > 0))::int AS returned
       FROM clinical.crisis_tickets WHERE severity_tier = 1 AND status IN ('open', 'broadcast', 'fallback')`)).rows[0]; return { waiting: r.waiting as number, oldestSeconds: r.oldest as number, returned: r.returned as number }; }),
    soon(async () => (await cl().query(`SELECT count(*)::int AS n FROM clinical.review_items WHERE queue = 'distress' AND status = 'open'`)).rows[0].n as number),
    soon(async () => { await getPool('audit').query('SELECT 1'); return auditQueueNow(); }),
    soon(async () => { const m = await monitorStatus(); return { problems: m.incidentsOpen + m.evidencePacksOpen, ageSeconds: m.lastTickAgeSeconds }; })
  ]);
  return { roster, alerts: late === null ? null : { mode: process.env.ALERT_SENDER ?? 'none', late }, requests, posts, log, watch };
}

let last: { at: number; run: Promise<Check[]> } | null = null;
/** One look serves everybody for five seconds, so the line on the staff pages costs nothing under load. */
export function staffStatus(): Promise<Check[]> {
  if (!last || Date.now() - last.at > KEEP_MS) last = { at: Date.now(), run: facts().then((f) => judge(f)) };
  return last.run;
}
const BAD: State[] = ['down', 'unknown', 'look'];
/** The line on the staff pages: the worst thing first, in full; the others only counted. */
export function lineOf(checks: Check[]): { well: boolean; text: string } {
  const bad = checks.filter((c) => c.state !== 'ok').sort((a, b) => BAD.indexOf(a.state) - BAD.indexOf(b.state));
  return bad.length ? { well: false, text: `${bad[0].name}: ${bad[0].line}${bad.length > 1 ? ` And ${bad.length - 1} more.` : ''}` } : { well: true, text: 'Everything is working.' };
}
export const statusLine = () => staffStatus().then(lineOf).catch(() => ({ well: false, text: 'We can\'t tell how MCSA is doing right now.' }));
