import cfg from '../../../config/alerting.v0.json';
import { getPool, storeConfigured } from './db';
import { log } from './log';
import { runOnce } from './run-once';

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
type Alert = { id: number; ticketId: string; recipient: string; step: Step };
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
  void outboxTick().catch(() => {});
}

const fakeSent: Delivery[] = [];
/** For tests and the demo: what the fake sender delivered in this process. */
export const _fakeSent = () => [...fakeSent];
export const _resetFakeSent = () => { fakeSent.length = 0; };
export const alertTimings = () => ({ smsAfterSeconds: cfg.smsAfterSeconds, escalateAfterSeconds: cfg.escalateAfterSeconds });

/** The sender seam: one message to one person on one channel. True when delivered. A real sender replaces this
 * behind a §12.3 approval. */
async function send(d: Delivery): Promise<boolean> {
  const mode = process.env.ALERT_SENDER ?? 'none';
  if (mode === 'fake') {
    // a real sender waits on the network; ALERT_FAKE_DELAY_MS lets a test model that, so concurrent ticks truly overlap
    const delay = Number(process.env.ALERT_FAKE_DELAY_MS ?? 0);
    if (delay > 0) await new Promise((r) => setTimeout(r, delay));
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
    // newest first, so a bounded batch always holds the newest requests; coalesced below, one message per person
    const due = (await cl.query(
      `SELECT id, ticket_id AS "ticketId", recipient, step FROM clinical.alert_outbox WHERE status = 'pending'
        ORDER BY created_at DESC, id DESC LIMIT 5000 FOR UPDATE SKIP LOCKED`)).rows as Alert[];
    const groups = new Map<string, { recipient: string; channel: Channel; ids: number[]; tickets: Set<string> }>();
    for (const a of due) {
      const k = a.recipient + '|' + channelOf(a.step);
      const g = groups.get(k) ?? { recipient: a.recipient, channel: channelOf(a.step), ids: [], tickets: new Set<string>() };
      g.ids.push(a.id); g.tickets.add(a.ticketId); groups.set(k, g);
    }
    let sent = 0;
    for (const g of groups.values()) {
      const ok = await send({ recipient: g.recipient, channel: g.channel, ticketIds: [...g.tickets], text: textFor(g.tickets.size) }).catch(() => false);
      await cl.query(`UPDATE clinical.alert_outbox SET attempts = attempts + 1${ok ? `, status = 'sent', sent_at = now()` : ''} WHERE id = ANY($1::bigint[])`, [g.ids]);
      if (ok) sent += g.ids.length;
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
