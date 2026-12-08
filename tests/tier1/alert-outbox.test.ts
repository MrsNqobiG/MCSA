import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L99 — the Tier-1 alert outbox (Amendment 02 Phase 1 item 4; Master Plan §2.2 #7; pre-mortem A5, the #1 risk: "'I'm
 * not safe' made a ticket, but no person was alerted"). Written BEFORE the outbox. Canonical 31 Oct (C-69): push first,
 * SMS if still unclaimed, then escalation to the clinical lead and the operator; never an automated voice call. Each
 * real sender is a §12.3 stop, so the build delivers through a FAKE sender; the outbox, its timing and its guarantees
 * are real. Guarantees tested here:
 *   - exactly one alert per on-call expert per step per ticket — however many ticks run at once (two servers);
 *   - nothing new once a person has claimed it; the backup roster is alerted when the ticket falls back;
 *   - only Tier-1 tickets alert; the text names no man, no ticket, no reason (lock-screen safe, WP-6).
 * Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 alert-outbox SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('Tier-1 alert outbox (Tier 1)', () => {
  let triage: typeof import('../../src/lib/server/triage');
  let outbox: typeof import('../../src/lib/server/alert-outbox');
  let owner: pg.Client, cl: pg.Pool;
  const cfg = { smsAfterSeconds: 0, escalateAfterSeconds: 0 };

  beforeAll(async () => {
    process.env.ALERT_SENDER = 'fake';
    triage = await import('../../src/lib/server/triage');
    outbox = await import('../../src/lib/server/alert-outbox');
    Object.assign(cfg, outbox.alertTimings());
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    // a known roster for this file: three active primaries, one backup, one inactive (synthetic accounts). The seeded
    // roster is switched off for the file and put back afterwards, so other files see it unchanged.
    const seeded = (await owner.query(`SELECT account_id, active FROM operational.on_call`)).rows as { account_id: string; active: boolean }[];
    await owner.query(`UPDATE operational.on_call SET active = false`);
    const make = async (backup: boolean, active: boolean) => {
      const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, 'expert', 'verified', 'x') RETURNING id`, ['ob_' + randomBytes(5).toString('hex')])).rows[0].id;
      await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, $3)`, [id, backup, active]);
      return id as string;
    };
    roster.primaries = [await make(false, true), await make(false, true), await make(false, true)];
    roster.backup = await make(true, true);
    roster.inactive = await make(false, false);
    // L129: one synthetic account in the escalation role (config escalationRole; named people are OPEN), so the
    // escalation step has someone to reach and its test can fail
    roster.escalation = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['obesc_' + randomBytes(5).toString('hex'), outbox.escalationRole()])).rows[0].id;
    return async () => {
      await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [roster.escalation]);
      for (const r of [roster.backup, roster.inactive, ...roster.primaries]) await owner.query(`DELETE FROM operational.on_call WHERE account_id = $1`, [r]);
      for (const s of seeded) await owner.query(`UPDATE operational.on_call SET active = $2 WHERE account_id = $1`, [s.account_id, s.active]);
      await owner.end(); await cl.end();
    };
  });
  const roster = { primaries: [] as string[], backup: '', inactive: '', escalation: '' };
  const rows = async (ticketId: string) =>
    (await cl.query(`SELECT recipient, step, status FROM clinical.alert_outbox WHERE ticket_id = $1 ORDER BY step, recipient`, [ticketId])).rows as { recipient: string; step: string; status: string }[];
  const later = (s: number) => new Date(Date.now() + s * 1000);

  it('a Tier-1 ticket alerts every active primary on-call expert once by push — no one else', async () => {
    const { ticketId, broadcast } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    expect(broadcast).toBe(true);
    await outbox.outboxTick(new Date());
    const r = await rows(ticketId);
    expect(r.filter((x) => x.step === 'push').map((x) => x.recipient).sort()).toEqual([...roster.primaries].sort());
    expect(r.every((x) => x.status === 'sent')).toBe(true);
    expect(r.some((x) => x.recipient === roster.inactive || x.recipient === roster.backup)).toBe(false);
  });

  it('three ticks at once (three servers): still exactly one alert per expert, delivered once', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    outbox._resetFakeSent();
    await Promise.all([outbox.outboxTick(new Date()), outbox.outboxTick(new Date()), outbox.outboxTick(new Date())]);
    const r = await rows(ticketId);
    expect(r.filter((x) => x.step === 'push')).toHaveLength(roster.primaries.length);
    const sent = outbox._fakeSent().filter((s) => s.ticketIds.includes(ticketId));
    expect(sent).toHaveLength(roster.primaries.length);
    expect(new Set(sent.map((s) => s.recipient)).size).toBe(roster.primaries.length);
  });

  it('alerts already waiting, three deliveries at once: each alert is delivered exactly once', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    process.env.ALERT_SENDER = 'none';
    try { await outbox.outboxTick(new Date()); } finally { process.env.ALERT_SENDER = 'fake'; }
    expect((await rows(ticketId)).every((x) => x.status === 'pending')).toBe(true); // planned, nothing new left to plan
    outbox._resetFakeSent();
    process.env.ALERT_FAKE_DELAY_MS = '60'; // each delivery waits, as a real one would: the three ticks overlap
    try {
      await Promise.all([outbox.outboxTick(new Date()), outbox.outboxTick(new Date()), outbox.outboxTick(new Date())]);
    } finally { delete process.env.ALERT_FAKE_DELAY_MS; }
    const sent = outbox._fakeSent().filter((s) => s.ticketIds.includes(ticketId));
    expect(sent).toHaveLength(roster.primaries.length); // a pure delivery race: never doubled
    expect((await rows(ticketId)).every((x) => x.status === 'sent')).toBe(true);
  });


  it('only verified, active experts are alerted — not a pending expert, a member, or an account being deleted (L103)', async () => {
    const mk = async (role: string, status: string, deleting: boolean) => {
      const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash, deletion_requested_at) VALUES ($1, $2, $3, 'x', $4) RETURNING id`, ['obx_' + randomBytes(5).toString('hex'), role, status, deleting ? new Date() : null])).rows[0].id as string;
      await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [id]);
      return id;
    };
    const bad = [await mk('expert', 'pending', false), await mk('member', 'none', false), await mk('expert', 'verified', true)];
    try {
      const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
      await outbox.outboxTick(new Date());
      const recipients = (await rows(ticketId)).map((x) => x.recipient);
      for (const b of bad) expect(recipients).not.toContain(b);
      expect(recipients.sort()).toEqual([...roster.primaries].sort());
    } finally {
      for (const b of bad) await owner.query(`DELETE FROM operational.on_call WHERE account_id = $1`, [b]);
    }
  });

  it('a flood of help requests is ONE message per expert per tick, saying how many — never one per request (L103)', async () => {
    outbox._resetFakeSent();
    const ids: string[] = [];
    for (let i = 0; i < 12; i++) ids.push((await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId);
    await outbox.outboxTick(new Date());
    const sent = outbox._fakeSent();
    for (const p of roster.primaries) {
      const mine = sent.filter((s) => s.recipient === p);
      expect(mine).toHaveLength(1); // one message, not twelve
      for (const id of ids) expect(mine[0].ticketIds).toContain(id); // …covering every request
      expect(mine[0].text).toMatch(/12 people/);
    }
    for (const id of ids) expect((await rows(id)).filter((x) => x.step === 'push').every((x) => x.status === 'sent')).toBe(true);
  });

  it('an old backlog never starves a new request: the newest is in the same tick message (L103)', async () => {
    process.env.ALERT_SENDER = 'none';
    try { for (let i = 0; i < 30; i++) await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }); await outbox.outboxTick(new Date()); }
    finally { process.env.ALERT_SENDER = 'fake'; }
    const fresh = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    outbox._resetFakeSent();
    await outbox.outboxTick(new Date());
    for (const p of roster.primaries) expect(outbox._fakeSent().some((s) => s.recipient === p && s.ticketIds.includes(fresh))).toBe(true);
  });

  it('no cap: with more than 5000 alerts waiting, one tick covers every one of them (L110)', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    // 5200 waiting alerts for synthetic recipients (no accounts needed: the outbox stores pseudonymous uuids)
    await owner.query(
      `INSERT INTO clinical.alert_outbox (ticket_id, recipient, step, created_at)
       SELECT $1, gen_random_uuid(), 'push', now() - make_interval(secs => g) FROM generate_series(1, 5200) g`, [ticketId]);
    outbox._resetFakeSent();
    await outbox.outboxTick(new Date());
    const left = (await cl.query(`SELECT count(*)::int n FROM clinical.alert_outbox WHERE ticket_id = $1 AND status = 'pending'`, [ticketId])).rows[0].n;
    expect(left).toBe(0); // the oldest are not left behind
    expect(outbox._fakeSent().filter((s) => s.ticketIds.includes(ticketId)).length).toBeGreaterThanOrEqual(5200);
  });

  it('the immediate tick on a new request is debounced: a burst starts at most one (L103)', async () => {
    const before = outbox._ticksStarted();
    for (let i = 0; i < 50; i++) outbox.requestTick();
    await new Promise((r) => setTimeout(r, 300));
    expect(outbox._ticksStarted() - before).toBeLessThanOrEqual(1);
  });

  it('not Tier 1: no alert (the human queue handles it)', async () => {
    const { ticketId, tier } = await triage.raiseTicket({ raisedBy: null, source: 'manual' });
    expect(tier).not.toBe(1);
    await outbox.outboxTick(later(3600));
    expect(await rows(ticketId)).toEqual([]);
  });

  it('still unclaimed: SMS after the push window, then escalation — each once', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await outbox.outboxTick(new Date());
    await outbox.outboxTick(later(cfg.smsAfterSeconds + 1));
    await outbox.outboxTick(later(cfg.smsAfterSeconds + 2));
    const afterSms = await rows(ticketId);
    expect(afterSms.filter((x) => x.step === 'sms')).toHaveLength(roster.primaries.length);
    expect(afterSms.filter((x) => x.step === 'escalate'), 'no escalation before its window').toEqual([]);
    await outbox.outboxTick(later(cfg.escalateAfterSeconds + 1));
    await outbox.outboxTick(later(cfg.escalateAfterSeconds + 2));
    const esc = (await rows(ticketId)).filter((x) => x.step === 'escalate');
    // L129: this used to assert esc.length >= 0, which is always true — a missing escalation passed
    expect(esc.filter((x) => x.recipient === roster.escalation), 'the escalation-role account is alerted exactly once').toHaveLength(1);
    expect(new Set(esc.map((x) => x.recipient)).size, 'never doubled').toBe(esc.length);
    for (const p of [...roster.primaries, roster.backup, roster.inactive]) expect(esc.map((x) => x.recipient)).not.toContain(p);
  });

  it('claimed: nothing new is sent, and anything still waiting is cancelled', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await outbox.outboxTick(new Date());
    expect(await triage.claimTicket(ticketId, roster.primaries[0])).toBe(true);
    await outbox.outboxTick(later(cfg.escalateAfterSeconds + 60));
    const r = await rows(ticketId);
    expect(r.filter((x) => x.step !== 'push')).toEqual([]);
  });

  it('fallen back (nobody claimed in time): the backup roster is alerted, once', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await outbox.outboxTick(new Date());
    await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = $1`, [ticketId]);
    await triage.sweepTimeouts();
    await outbox.outboxTick(new Date());
    await outbox.outboxTick(new Date());
    const backup = (await rows(ticketId)).filter((x) => x.recipient === roster.backup);
    expect(backup.map((x) => x.step)).toEqual(['backup']);
  });

  it('a claim that lapses with no contact returns the ticket: a NEW round alerts the primaries again, and the backup (L108)', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await outbox.outboxTick(new Date()); // round 0: push to every primary
    expect(await triage.claimTicket(ticketId, roster.primaries[0])).toBe(true);
    // the expert never records contact: his lease lapses, and the sweep returns the ticket
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second', claimed_at = now() - interval '1 hour', created_at = now() - interval '26 hours' WHERE id = $1`, [ticketId]);
    await triage.sweepTimeouts();
    expect((await cl.query(`SELECT status FROM clinical.crisis_tickets WHERE id = $1`, [ticketId])).rows[0].status).toBe('fallback');
    outbox._resetFakeSent();
    await outbox.outboxTick(new Date());
    const r = (await cl.query(`SELECT recipient, step, round, status FROM clinical.alert_outbox WHERE ticket_id = $1 AND round = 1`, [ticketId])).rows;
    expect(r.filter((x) => x.step === 'push').map((x) => x.recipient).sort()).toEqual([...roster.primaries].sort());
    expect(r.filter((x) => x.step === 'backup').map((x) => x.recipient)).toEqual([roster.backup]);
    expect(r.some((x) => x.step === 'sms')).toBe(false); // the new round's clock starts at the return, not at the 26 h old raise
    expect(outbox._fakeSent().some((s) => s.ticketIds.includes(ticketId))).toBe(true);
    await outbox.outboxTick(later(cfg.smsAfterSeconds + 1));
    const sms = (await cl.query(`SELECT recipient FROM clinical.alert_outbox WHERE ticket_id = $1 AND round = 1 AND step = 'sms'`, [ticketId])).rows;
    expect(sms).toHaveLength(roster.primaries.length);
  });

  it('the alert text names no man, no ticket and no reason', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    outbox._resetFakeSent();
    await outbox.outboxTick(new Date());
    const texts = outbox._fakeSent().filter((s) => s.ticketIds.includes(ticketId)).map((s) => s.text);
    expect(texts.length).toBeGreaterThan(0);
    for (const t of texts) {
      expect(t).not.toContain(ticketId);
      expect(t).not.toMatch(/not.?safe|suicid|crisis|kill|harm/i);
      expect(t.length).toBeLessThanOrEqual(80);
    }
  });

  it('with no sender configured, alerts wait as pending and are counted (never silently dropped)', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    process.env.ALERT_SENDER = 'none';
    try {
      await outbox.outboxTick(new Date());
      const r = await rows(ticketId);
      expect(r.length).toBe(roster.primaries.length);
      expect(r.every((x) => x.status === 'pending')).toBe(true);
      expect(await outbox.undeliveredCount()).toBeGreaterThanOrEqual(roster.primaries.length);
      // the monitor pages on it, through its own metadata-only credential, once the grace period has passed
      const { runDetectors } = await import('../../src/lib/server/monitor-core.js' as string);
      const monCfg = (await import('../../config/monitor.v0.json')).default;
      const mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
      try {
        const q = (s: string, p?: unknown[]) => mon.query(s, p);
        const fired = await runDetectors({ q, now: later(60), cfg: monCfg, only: ['alerts_undelivered'] });
        expect(fired.map((x: { detector: string }) => x.detector)).toEqual(['alerts_undelivered']);
        expect(Object.keys(fired[0].summary)).toEqual(['undeliveredAlerts']); // a count, nothing else
      } finally { await mon.end(); }
    } finally {
      process.env.ALERT_SENDER = 'fake';
      await outbox.outboxTick(new Date()); // the fake sender now delivers what waited
    }
    expect((await rows(ticketId)).every((x) => x.status === 'sent')).toBe(true);
  });

  // L925b (gate): the tick runs in one clinical transaction; the roles end a session idle in a transaction for 30 s
  // (L925). A slow sender must not hold it open: each send is cut, and the tick stops starting sends after its budget.
  it('a slow sender: each send is cut at the send timeout, and sends past the tick budget wait for the next tick', async () => {
    const acfg = (await import('../../config/alerting.v0.json')).default as { sendTimeoutMs: number; tickSendBudgetMs: number; sendConcurrency: number };
    const saved = { ...acfg };
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    acfg.sendTimeoutMs = 400; acfg.tickSendBudgetMs = 600; acfg.sendConcurrency = 1; // one at a time: sends start at ~0 and ~400 ms, the third at ~800 (past 600)
    process.env.ALERT_FAKE_DELAY_MS = '1000';
    const t0 = Date.now();
    let second: { status: string; attempts: number }[] = [];
    try {
      await outbox.outboxTick(new Date());
      expect(Date.now() - t0, 'the tick did not wait for the slow sends').toBeLessThan(2_000);
      const r = (await cl.query(`SELECT status, attempts FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'push'`, [ticketId])).rows as { status: string; attempts: number }[];
      expect(r.length).toBe(roster.primaries.length);
      expect(r.every((x) => x.status === 'pending'), 'a timed-out send is not marked sent').toBe(true);
      expect(r.filter((x) => x.attempts === 1).length, 'two sends started inside the budget and timed out').toBe(2);
      expect(r.filter((x) => x.attempts === 0).length, 'the third waits, untouched, for the next tick').toBe(1);
      // L925c (gate): the next tick, still slow, starts with the person never tried, so the same tail is never starved
      await outbox.outboxTick(new Date());
      second = (await cl.query(`SELECT status, attempts FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'push'`, [ticketId])).rows as { status: string; attempts: number }[];
    } finally { Object.assign(acfg, saved); delete process.env.ALERT_FAKE_DELAY_MS; }
    expect(second.every((x) => x.attempts >= 1), 'after two slow ticks every recipient has been tried').toBe(true);
    await new Promise((res) => setTimeout(res, 1_100)); // the late fake deliveries land in this process
    await outbox.outboxTick(new Date()); // the next tick, normal sender: everything goes
    expect((await rows(ticketId)).filter((x) => x.step === 'push').every((x) => x.status === 'sent')).toBe(true);
  });

  it('L925c: sends in a batch go out together, so slow endpoints cost one send timeout per batch, not one each', async () => {
    const acfg = (await import('../../config/alerting.v0.json')).default as { sendTimeoutMs: number; tickSendBudgetMs: number; sendConcurrency: number };
    const saved = { ...acfg };
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    acfg.sendTimeoutMs = 200; acfg.tickSendBudgetMs = 300; acfg.sendConcurrency = 8;
    process.env.ALERT_FAKE_DELAY_MS = '600';
    try { await outbox.outboxTick(new Date()); } finally { Object.assign(acfg, saved); delete process.env.ALERT_FAKE_DELAY_MS; }
    const r = (await cl.query(`SELECT attempts FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'push'`, [ticketId])).rows as { attempts: number }[];
    expect(r.length).toBe(roster.primaries.length);
    expect(r.every((x) => x.attempts === 1), 'every recipient tried in the first tick, inside one send timeout').toBe(true);
    await new Promise((res) => setTimeout(res, 700));
    await outbox.outboxTick(new Date());
  });

  it('L928c: once shutdown has begun the tick starts no send; the next instance sends them', async () => {
    const bg = await import('../../src/lib/server/background');
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    bg._setStoppingForTest(true);
    try { await outbox.outboxTick(new Date()); } finally { bg._setStoppingForTest(false); }
    const r = (await cl.query(`SELECT status, attempts FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'push'`, [ticketId])).rows as { status: string; attempts: number }[];
    expect(r.length).toBe(roster.primaries.length);
    expect(r.every((x) => x.status === 'pending' && x.attempts === 0), 'nothing started, nothing marked').toBe(true);
    await outbox.outboxTick(new Date());
    expect((await rows(ticketId)).filter((x) => x.step === 'push').every((x) => x.status === 'sent')).toBe(true);
  });

  it('L928c: in one batch, a refused send stays pending and only the sends that went are marked sent', async () => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    const refused = roster.primaries[1];
    process.env.ALERT_FAKE_FAIL_FOR = refused;
    try { await outbox.outboxTick(new Date()); } finally { delete process.env.ALERT_FAKE_FAIL_FOR; }
    const r = (await cl.query(`SELECT recipient, status, attempts FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'push'`, [ticketId])).rows as { recipient: string; status: string; attempts: number }[];
    for (const x of r) expect([x.recipient === refused ? 'pending' : 'sent', x.attempts]).toEqual([x.status, 1]);
    await outbox.outboxTick(new Date());
  });

  it('L928c: the send concurrency is clamped to 1–32 and never 0 or NaN', async () => {
    expect([outbox.sendConcurrency(0), outbox.sendConcurrency(-3), outbox.sendConcurrency(1), outbox.sendConcurrency(8), outbox.sendConcurrency(99)]).toEqual([1, 1, 1, 8, 32]);
    // null, not undefined: undefined would take the default parameter and read the config, which also says 8
    expect([outbox.sendConcurrency(null), outbox.sendConcurrency(NaN), outbox.sendConcurrency('4'), outbox.sendConcurrency(2.5)]).toEqual([8, 8, 8, 8]);
    // L928e: the path the tick uses, no argument, reads the config
    const acfg = (await import('../../config/alerting.v0.json')).default as { sendConcurrency: unknown };
    const saved = acfg.sendConcurrency;
    try {
      const read = [0, 99, '4', undefined].map((v) => { acfg.sendConcurrency = v; return outbox.sendConcurrency(); });
      expect(read).toEqual([1, 32, 8, 8]);
    } finally { acfg.sendConcurrency = saved; }
  });
});
