import cfg from '../../../config/alerting.v0.json';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { runOnce } from './run-once';
import { track, isStopping } from './background';
import { recordFailOpen } from './metrics';

/**
 * L100 — the Tier-1 alert outbox (Amendment 02 Phase 1 item 4; Master Plan §2.2 #7; pre-mortem A5, the #1 risk).
 * Before this, a Tier-1 "broadcast" was only a state on the expert dashboard: no person was told.
 *
 * Every tick (run once at a time across all servers — L96) does three things, in one clinical transaction:
 *   1. PLAN: for each Tier-1 ticket still waiting for a person (status broadcast or fallback), add the alerts due now —
 *      push to every active primary on-call expert at once; sms to them after smsAfterSeconds; escalate after
 *      escalateAfterSeconds; and, once it has fallen back, backup to the backup roster. The (ticket, recipient, step)
 *      unique key makes each alert exist exactly once, however many ticks run.
 *   2. CANCEL: alerts still waiting for a ticket a person has claimed are cancelled — nothing new goes after a claim.
 *   3. DELIVER: waiting alerts go through the configured sender, each once (row-locked, marked sent in the same
 *      transaction).
 * Senders: real Web Push and SMS are §12.3 stops (operator, 7 Nov). Until approved: ALERT_SENDER=fake (tests, demo)
 * records the delivery in memory; 'none' (the default) leaves alerts pending and counted — never silently dropped.
 * The text is fixed and content-free (config/alerting.v0.json alertText): no man, no ticket, no reason (WP-6).
 * L103 (from the L101 security review):
 *   - only VERIFIED, active experts whose accounts are not being deleted are alerted (the claim path's own checks);
 *   - a flood of help requests (which are never refused) can never become a flood of alerts: each tick sends AT MOST
 *     ONE message per person per channel, saying how many are waiting ("12 people are waiting…"), covering every
 *     pending alert for them — so an old backlog cannot starve a new request either;
 *   - the immediate tick on a new request is debounced (requestTick).
 * Honest limits: delivery is at-least-once across a crash between sending and the commit; the roster is read from the
 * operational store at each tick; escalation recipients are a placeholder role until people are named.
 */
type Step = 'push' | 'sms' | 'escalate' | 'backup';
// L108: each waiting episode is an alert round — the raise is round 0, every lease return starts the next; a round's
// clock (sms / escalate timing) and the look-back window start when the round began, not when the ticket was raised
type Channel = 'push' | 'sms';
export type Delivery = { recipient: string; channel: Channel; ticketIds: string[]; text: string };
const channelOf = (s: Step): Channel => (s === 'sms' ? 'sms' : 'push');
const textFor = (n: number) => (n <= 1 ? cfg.alertText : cfg.alertTextMany.replace('{n}', String(n)));
let ticksStarted = 0;
/** For tests: how many ticks this process has started. */
export const _ticksStarted = () => ticksStarted;
let lastRequested = 0;
/** L103: start a tick now unless one was asked for in the last 2 s (a burst of new requests starts at most one). */
export function requestTick(): void {
  const now = Date.now();
  if (now - lastRequested < 2000) return;
  lastRequested = now;
  // L927b: tracked, so a shutdown waits for it instead of closing the pools under it; a failure is logged and counted
  track(() => outboxTick().catch(() => { log.error('alert_outbox_failed', {}); recordFailOpen('sweep_failed'); }));
}

/** L925b: the whole tick runs inside one clinical transaction, and the store roles end a session idle in a transaction
 * for 30 s (tools/provision-db.mjs). So each send gets sendTimeoutMs (a send that times out counts as not delivered and
 * stays pending), and a tick stops starting sends after tickSendBudgetMs — the groups left stay pending, untouched,
 * for the next tick (10 s later). A real sender (a §12.3 stop) must fit these. A send that times out may still arrive
 * later and be sent again: at-least-once, as before. */
// read at call time from config/alerting.v0.json (sendTimeoutMs 5000, tickSendBudgetMs 20000); never above 25 s together
const sendTimeoutMs = () => Math.min(cfg.sendTimeoutMs, 10_000);
const tickSendBudgetMs = () => Math.min(cfg.tickSendBudgetMs, 20_000);
// L925c (gate): sends go out in small concurrent batches, so N hung endpoints cost one send timeout per batch, not N
/** Sends started together, 1–32; anything missing or not a whole number reads as 8 (L928c: never 0, never NaN). */
export const sendConcurrency = (v: unknown = cfg.sendConcurrency) => (Number.isInteger(v) ? Math.max(1, Math.min(v as number, 32)) : 8);
const sendWithin = (d: Delivery): Promise<boolean> => {
  let t: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([send(d), new Promise<boolean>((r) => { t = setTimeout(() => r(false), sendTimeoutMs()); })])
    .catch(() => false).finally(() => clearTimeout(t));
};

const fakeSent: Delivery[] = [];
/** For tests and the demo: what the fake sender delivered in this process. */
export const _fakeSent = () => [...fakeSent];
export const _resetFakeSent = () => { fakeSent.length = 0; };
export const alertTimings = () => ({ smsAfterSeconds: cfg.smsAfterSeconds, escalateAfterSeconds: cfg.escalateAfterSeconds });
/** The role escalation goes to (config; the named clinical lead and operator are OPEN). Exposed for tests. */
export const escalationRole = () => cfg.escalationRole as string;

/** The sender seam: one message to one person on one channel. True when delivered. A real sender replaces this
 * behind a §12.3 approval. */
async function send(d: Delivery): Promise<boolean> {
  const mode = process.env.ALERT_SENDER ?? 'none';
  if (mode === 'fake') {
    // a real sender waits on the network; ALERT_FAKE_DELAY_MS lets a test model that, so concurrent ticks truly overlap
    const delay = Number(process.env.ALERT_FAKE_DELAY_MS ?? 0);
    if (delay > 0) await new Promise((r) => setTimeout(r, delay));
    if (process.env.ALERT_FAKE_FAIL_FOR === d.recipient) return false; // a test models one endpoint refusing
    fakeSent.push(d);
    return true;
  }
  return false; // 'none': kept pending and counted
}

export async function outboxTick(now: Date = new Date()): Promise<{ planned: number; cancelled: number; sent: number }> {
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
    const tickets = (await cl.query(
      `SELECT id, status, alert_round AS round,
              extract(epoch FROM ($1::timestamptz - COALESCE(round_started_at, created_at)))::int AS age
         FROM clinical.crisis_tickets
        WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback')
          AND COALESCE(round_started_at, created_at) > $1::timestamptz - make_interval(hours => $2)`,
      [now, cfg.lookbackHours])).rows as { id: string; status: string; round: number; age: number }[];
    let planned = 0;
    const add = async (ticketId: string, round: number, recipients: string[], step: Step) => {
      if (!recipients.length) return;
      const r = await cl.query(
        `INSERT INTO clinical.alert_outbox (ticket_id, round, recipient, step) SELECT $1, $2, unnest($3::uuid[]), $4 ON CONFLICT DO NOTHING`,
        [ticketId, round, recipients, step]);
      planned += r.rowCount ?? 0;
    };
    for (const t of tickets) {
      await add(t.id, t.round, primaries, 'push');
      if (t.age >= cfg.smsAfterSeconds) await add(t.id, t.round, primaries, 'sms');
      if (t.age >= cfg.escalateAfterSeconds) await add(t.id, t.round, escalation, 'escalate');
      if (t.status === 'fallback') await add(t.id, t.round, backups, 'backup');
    }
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
        GROUP BY 1, 2
        -- L925c (gate): the people least tried go first, so a tick's budget can never starve the same tail every time
        ORDER BY min(o.attempts), min(o.id)`)).rows as { recipient: string; channel: Channel; n: number; maxId: string; tickets: string[] }[];
    let sent = 0;
    const deadline = Date.now() + tickSendBudgetMs();
    for (let i = 0; i < groups.length; i += sendConcurrency()) {
      // the rest stay pending, untouched, for the next tick; once shutdown has begun, nothing new is started (L927c)
      if (Date.now() > deadline || isStopping()) break;
      const batch = groups.slice(i, i + sendConcurrency());
      const oks = await Promise.all(batch.map((g) => sendWithin({ recipient: g.recipient, channel: g.channel, ticketIds: g.tickets, text: textFor(g.n) })));
      for (const [k, g] of batch.entries()) {
        const ok = oks[k];
        const r = await cl.query(
          `UPDATE clinical.alert_outbox o SET attempts = attempts + 1${ok ? `, status = 'sent', sent_at = now()` : ''}
             FROM clinical.crisis_tickets t
            WHERE t.id = o.ticket_id AND o.status = 'pending' AND t.status IN ('broadcast', 'fallback')
              AND o.recipient = $1 AND (CASE WHEN o.step = 'sms' THEN 'sms' ELSE 'push' END) = $2 AND o.id <= $3`,
          [g.recipient, g.channel, g.maxId]);
        if (ok) sent += r.rowCount ?? 0;
      }
    }
    return { planned, cancelled, sent };
  });
  if (!run.ran) return { planned: 0, cancelled: 0, sent: 0 };
  if (run.result.planned || run.result.sent) log.info('alert_outbox', { count: run.result.sent }); // counts only, never ids
  return run.result;
}

/** Alerts still waiting to be delivered (a number for the monitor; never ids). */
export async function undeliveredCount(): Promise<number> {
  return (await getPool('clinical').query(`SELECT count(*)::int n FROM clinical.alert_outbox WHERE status = 'pending'`)).rows[0].n as number;
}
