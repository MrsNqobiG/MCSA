import cfg from '../../../config/alerting.v0.json';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { background, isStopping } from './shutdown';
import { runOnce } from './run-once';
import { pushTo } from './staff-push';
import { smsTo } from './staff-sms';

/**
 * L100 — the Tier-1 alert outbox (Amendment 02 Phase 1 item 4; Master Plan §2.2 #7; pre-mortem A5, the #1 risk).
 * Before this, a Tier-1 "broadcast" was only a state on the expert dashboard: no person was told.
 *
 * Every tick (run once at a time across all servers — L96) does three things, in one clinical transaction:
 *   1. PLAN: for each Tier-1 ticket still waiting for a person (status broadcast or fallback), add the alerts due now —
 *      push to every active primary on-call expert at once; sms to them after smsAfterSeconds; escalate after
 *      escalateAfterSeconds; and, once it has fallen back, backup to the backup roster. The (ticket, recipient, step)
 *      unique key makes each alert exist exactly once, however many ticks run. SG1: while it still waits, everyone told
 *      so far is reminded by push every remindEverySeconds, with no age limit; only a person ends that (a claim or a
 *      close). Periods are clock periods, the same for every request, so many old requests are still one message each.
 *   2. CANCEL: alerts still waiting for a ticket a person has claimed are cancelled — nothing new goes after a claim.
 *   3. DELIVER: waiting alerts go through the configured sender, each once (row-locked, marked sent in the same
 *      transaction).
 * Senders (SG4; operator, 23 Dec): ALERT_SENDER=push sends real Web Push (staff-push.ts). SMS is built but switched off
 * (staff-sms.ts), so that step waits, counted, while the ladder goes on. ALERT_SENDER=fake (tests, demo) records the
 * delivery in memory; 'none' (the default) leaves alerts pending and counted — never silently dropped.
 * The text is fixed and content-free (config/alerting.v0.json alertText): no man, no ticket, no reason (WP-6).
 * L103 (from the L101 security review):
 *   - only VERIFIED, active experts whose accounts are not being deleted are alerted (the claim path's own checks);
 *   - a flood of help requests (which are never refused) can never become a flood of alerts: each tick sends AT MOST
 *     ONE message per person per channel, saying how many are waiting ("12 people are waiting…"), covering every
 *     pending alert for them — so an old backlog cannot starve a new request either;
 *   - the immediate tick on a new request is spaced (requestTick), and never dropped (L848).
 * Honest limits: delivery is at-least-once across a crash between sending and the commit; the roster is read from the
 * operational store at each tick; escalation recipients are a placeholder role until people are named.
 */
type Step = 'push' | 'sms' | 'escalate' | 'backup' | 'remind';
// L108: each waiting episode is an alert round — the raise is round 0, every lease return starts the next; a round's
// clock (sms / escalate / reminder timing) starts when the round began, not when the ticket was raised
type Channel = 'push' | 'sms';
export type Delivery = { recipient: string; channel: Channel; ticketIds: string[]; text: string };
const channelOf = (s: Step): Channel => (s === 'sms' ? 'sms' : 'push');
const textFor = (n: number) => (n <= 1 ? cfg.alertText : cfg.alertTextMany.replace('{n}', String(n)));
let ticksStarted = 0;
/** For tests: how many ticks this process has started. */
export const _ticksStarted = () => ticksStarted;
/**
 * L103, L848: a new request starts a round now. Rounds asked for here begin at least 2 s apart, so a burst is a few messages,
 * not one each; a request inside those 2 s is not dropped, it gets the round that begins when they end. If a round is
 * running (here or on another server), this one takes its turn straight after it, never beside it (L96).
 * Left for the 10 s timer (hooks.server.ts): the requests of a round that fails (the database refuses, say), or that gets no
 * turn in 10 s. Times are on performance.now(): the server's own clock can be set back.
 */
const GAP_MS = 2000, TURN_MS = 200, GIVE_UP_MS = 10_000;
let lastBegan = -Infinity; // when the last round asked for here had its turn, or gave up
let due: ReturnType<typeof setTimeout> | undefined; // the round that begins when the 2 s end
let waitsItsTurn: symbol | null = null; // a round is asked for and has not read who is waiting yet, so it will see every request kept by now
export function requestTick(): void {
  if (waitsItsTurn) return;
  const wait = lastBegan + GAP_MS - performance.now();
  if (wait > 0) { due ??= setTimeout(startRound, wait).unref(); return; }
  startRound();
}
function startRound(): void {
  clearTimeout(due); due = undefined;
  if (waitsItsTurn) return;
  background(async () => { // F42: not while stopping; the request waits in the store for the next server
    const me = (waitsItsTurn = Symbol()), begun = () => { if (waitsItsTurn === me) { waitsItsTurn = null; lastBegan = performance.now(); } }; // only its own mark
    try {
      const until = performance.now() + GIVE_UP_MS;
      while (!(await round(new Date(), begun)) && !isStopping() && performance.now() < until) await new Promise((r) => setTimeout(r, TURN_MS));
    } catch { log.error('alert_outbox_failed', {}); // the timer tries again
    } finally { begun(); }
  });
}

const fakeSent: Delivery[] = [];
/** For tests and the demo: what the fake sender delivered in this process. */
export const _fakeSent = () => [...fakeSent];
export const _resetFakeSent = () => { fakeSent.length = 0; };
export const alertTimings = () => ({ smsAfterSeconds: cfg.smsAfterSeconds, escalateAfterSeconds: cfg.escalateAfterSeconds, remindEverySeconds: cfg.remindEverySeconds });
/** The role escalation goes to (config; the named clinical lead and operator are OPEN). Exposed for tests. */
export const escalationRole = () => cfg.escalationRole as string;

/** The sender seam: one message to one person on one channel. True when the push or SMS service accepted it. */
async function send(d: Delivery): Promise<boolean> {
  const mode = process.env.ALERT_SENDER ?? 'none';
  if (mode === 'fake') {
    // a real sender waits on the network; ALERT_FAKE_DELAY_MS lets a test model that, so concurrent ticks truly overlap
    const delay = Number(process.env.ALERT_FAKE_DELAY_MS ?? 0);
    if (delay > 0) await new Promise((r) => setTimeout(r, delay));
    fakeSent.push(d);
    return true;
  }
  if (mode === 'push') return d.channel === 'sms' ? smsTo(d.recipient, d.text) : pushTo(d.recipient, d.text);
  return false; // 'none': kept pending and counted
}

type Round = { planned: number; cancelled: number; sent: number };
/** One round now, or nothing if one is running: the timer's way (hooks.server.ts). */
export async function outboxTick(now: Date = new Date()): Promise<Round> {
  return (await round(now)) ?? { planned: 0, cancelled: 0, sent: 0 };
}

/** null: another round is running, here or on another server. `begins` is called once this one has its turn, before it reads who waits. */
async function round(now: Date, begins?: () => void): Promise<Round | null> {
  if (!storeConfigured('clinical') || !storeConfigured('operational')) return { planned: 0, cancelled: 0, sent: 0 };
  ticksStarted++;
  const op = getPool('operational');
  // the roster, read fresh every tick (outside the clinical transaction: another store, another credential)
  // L103: the claim path's own checks — a verified expert, not being deleted
  const roster = (await op.query(
    `SELECT o.account_id, o.is_backup FROM operational.on_call o JOIN operational.accounts a ON a.id = o.account_id
      WHERE o.active AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL`)).rows as { account_id: string; is_backup: boolean }[];
  const escalation = (await op.query(`SELECT id FROM operational.accounts WHERE role = $1 AND deletion_requested_at IS NULL`, [cfg.escalationRole])).rows.map((r) => r.id as string);
  const primaries = roster.filter((r) => !r.is_backup).map((r) => r.account_id);
  const backups = roster.filter((r) => r.is_backup).map((r) => r.account_id);

  const run = await runOnce('clinical', 'alert-outbox', async (cl) => {
    begins?.();
    let planned = 0;
    // every request still waiting for a person, however old (SG1); one statement per step, whatever the number waiting
    const slot = Math.floor(now.getTime() / 1000 / cfg.remindEverySeconds);
    const add = async (step: Step, recipients: string[], afterSeconds: number | null, statuses = ['broadcast', 'fallback']) => {
      if (!recipients.length) return;
      const r = await cl.query(
        `INSERT INTO clinical.alert_outbox AS o (ticket_id, round, recipient, step, slot)
         SELECT t.id, t.alert_round, r, $1, $2 FROM clinical.crisis_tickets t CROSS JOIN unnest($3::uuid[]) r
          WHERE t.severity_tier = 1 AND t.status = ANY($4::text[])
            AND ($6::int IS NULL OR COALESCE(t.round_started_at, t.created_at) <= $5::timestamptz - make_interval(secs => $6))
         ON CONFLICT (ticket_id, round, recipient, step) DO ${step === 'remind'
           ? `UPDATE SET status = 'pending', slot = EXCLUDED.slot, created_at = CASE WHEN o.status = 'pending' THEN o.created_at ELSE now() END WHERE o.slot < EXCLUDED.slot`
           : 'NOTHING'}`,
        [step, step === 'remind' ? slot : 0, recipients, statuses, now, afterSeconds]);
      planned += r.rowCount ?? 0;
    };
    // null = no wait: a server clock a moment behind the database's must not delay the first push
    await add('push', primaries, null);
    await add('sms', primaries, cfg.smsAfterSeconds);
    await add('escalate', escalation, cfg.escalateAfterSeconds);
    await add('backup', backups, null, ['fallback']);
    await add('remind', [...new Set([...primaries, ...escalation])], cfg.remindEverySeconds);
    await add('remind', backups, cfg.remindEverySeconds, ['fallback']);
    const cancelled = (await cl.query(
      `UPDATE clinical.alert_outbox o SET status = 'cancelled' FROM clinical.crisis_tickets t
        WHERE o.ticket_id = t.id AND o.status = 'pending' AND t.status NOT IN ('broadcast', 'fallback')`)).rowCount ?? 0;
    // L110 (from the review): EVERY waiting alert is grouped per person and channel IN SQL — no batch cap, so a flood
    // can never leave anyone's alerts out of their one message. Only tickets still waiting for a person are delivered
    // (a claim that lands mid-tick is not alerted). Rows up to maxId are what this message covers; the whole tick runs
    // under the run-once lock (L96), so no other tick touches them meanwhile.
    const groups = (await cl.query(
      `SELECT o.recipient, CASE WHEN o.step = 'sms' THEN 'sms' ELSE 'push' END AS channel,
              count(DISTINCT o.ticket_id)::int AS n, max(o.id) AS "maxId",
              (array_agg(DISTINCT o.ticket_id))[1:1000] AS tickets
         FROM clinical.alert_outbox o JOIN clinical.crisis_tickets t ON t.id = o.ticket_id
        WHERE o.status = 'pending' AND t.status IN ('broadcast', 'fallback')
        GROUP BY 1, 2`)).rows as { recipient: string; channel: Channel; n: number; maxId: string; tickets: string[] }[];
    let sent = 0;
    // all at once: one slow push service must not hold up the next person's alert
    const oks = await Promise.all(groups.map((g) => send({ recipient: g.recipient, channel: g.channel, ticketIds: g.tickets, text: textFor(g.n) }).catch(() => false)));
    for (const [i, g] of groups.entries()) {
      const ok = oks[i];
      const r = await cl.query(
        `UPDATE clinical.alert_outbox o SET attempts = attempts + 1${ok ? `, status = 'sent', sent_at = now()` : ''}
           FROM clinical.crisis_tickets t
          WHERE t.id = o.ticket_id AND o.status = 'pending' AND t.status IN ('broadcast', 'fallback')
            AND o.recipient = $1 AND (CASE WHEN o.step = 'sms' THEN 'sms' ELSE 'push' END) = $2 AND o.id <= $3`,
        [g.recipient, g.channel, g.maxId]);
      if (ok) sent += r.rowCount ?? 0;
    }
    return { planned, cancelled, sent };
  });
  if (!run.ran) return null;
  if (run.result.planned || run.result.sent) log.info('alert_outbox', { count: run.result.sent }); // counts only, never ids
  return run.result;
}

/** Alerts still waiting to be delivered (a number for the monitor; never ids). */
export async function undeliveredCount(): Promise<number> {
  return (await getPool('clinical').query(`SELECT count(*)::int n FROM clinical.alert_outbox WHERE status = 'pending'`)).rows[0].n as number;
}
