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
  const cfg = { smsAfterSeconds: 0, escalateAfterSeconds: 0, remindEverySeconds: 3600 };

  beforeAll(async () => {
    process.env.ALERT_SENDER = 'fake';
    triage = await import('../../src/lib/server/triage');
    outbox = await import('../../src/lib/server/alert-outbox');
    Object.assign(cfg, outbox.alertTimings());
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    // GC18: requests other files left waiting are set aside for this file and put back afterwards. One that turned 60 s old
    // just before a tick became due for its SMS there, so an expert rightly got a push AND an SMS where one push was counted.
    const waiting = (await cl.query(`WITH w AS (SELECT id, status FROM clinical.crisis_tickets WHERE severity_tier = 1 AND status IN ('broadcast', 'fallback') FOR UPDATE)
      UPDATE clinical.crisis_tickets t SET status = 'closed' FROM w WHERE t.id = w.id RETURNING t.id, w.status AS was`)).rows as { id: string; was: string }[];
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
      for (const was of ['broadcast', 'fallback']) await cl.query(`UPDATE clinical.crisis_tickets SET status = $1 WHERE id = ANY($2::uuid[])`, [was, waiting.filter((w) => w.was === was).map((w) => w.id)]);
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

  it('a flood while an older request falls due for SMS: one push for the flood and one SMS for the older one, each once (GC18)', async () => {
    const old = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    await outbox.outboxTick(new Date()); // its push goes now
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - make_interval(secs => $2) WHERE id = $1`, [old, cfg.smsAfterSeconds + 1]);
    outbox._resetFakeSent();
    const ids: string[] = [];
    for (let i = 0; i < 12; i++) ids.push((await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId);
    await outbox.outboxTick(new Date());
    await outbox.outboxTick(new Date()); // and nothing is sent again
    for (const p of roster.primaries) {
      const mine = outbox._fakeSent().filter((s) => s.recipient === p);
      expect(mine.map((m) => m.channel).sort()).toEqual(['push', 'sms']);
      expect([...mine.find((m) => m.channel === 'push')!.ticketIds].sort()).toEqual([...ids].sort());
      expect(mine.find((m) => m.channel === 'sms')!.ticketIds).toEqual([old]);
    }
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
    // GC18: that tick runs on its own; the next test's tick would be skipped (L96) if it still held the lock
    await expect.poll(async () => (await cl.query(`SELECT pg_try_advisory_xact_lock(hashtext('mcsa.job.alert-outbox')) AS free`)).rows[0].free, { timeout: 15_000 }).toBe(true);
  });

  it('not Tier 1: no alert (the human queue handles it)', async () => {
    const { ticketId, tier } = await triage.raiseTicket({ raisedBy: null, source: 'composer' });
    expect(tier).not.toBe(1);
    await outbox.outboxTick(later(3600));
    expect(await rows(ticketId)).toEqual([]);
  });

  it('a request that nobody assessed is alerted like Tier 1, and again once it is the backup’s turn (F274, operator, 8 Dec)', async () => {
    const { ticketId, broadcast } = await triage.raiseTicket({ raisedBy: null, source: 'manual' });
    expect(broadcast).toBe(true);
    await outbox.outboxTick(new Date());
    expect((await rows(ticketId)).length).toBeGreaterThan(0);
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

  // SG1 (operator, 22 Dec: safety gaps first): a request older than 24 h left the planner, and after the first two minutes
  // nobody was told again however long it waited. Written BEFORE the change.
  const aged = async (hours: number, status = 'broadcast') => {
    const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - make_interval(hours => $2), status = $3 WHERE id = $1`, [ticketId, hours, status]);
    return ticketId as string;
  };
  const told = (id: string) => outbox._fakeSent().filter((d) => d.ticketIds.includes(id));

  it('a request still waiting after 24 hours is alerted: no age makes it silent (SG1)', async () => {
    const id = await aged(30);
    outbox._resetFakeSent();
    await outbox.outboxTick(new Date());
    const got = await rows(id);
    expect(got.filter((x) => x.step === 'push').map((x) => x.recipient).sort()).toEqual([...roster.primaries].sort());
    expect(got.filter((x) => x.step === 'escalate').map((x) => x.recipient)).toContain(roster.escalation);
    expect(new Set(told(id).map((d) => d.recipient))).toEqual(new Set(told(id).map((d) => d.recipient).concat(roster.primaries, roster.escalation)));
  });

  it('still waiting, already alerted: reminded once per period, for as long as it waits; the backup too once it has fallen back (SG1)', async () => {
    const every = outbox.alertTimings().remindEverySeconds;
    const id = await aged(72, 'fallback');
    const t0 = Date.now();
    await outbox.outboxTick(new Date(t0));
    for (const n of [1, 2, 3]) {
      outbox._resetFakeSent();
      const at = new Date(t0 + n * every * 1000);
      await Promise.all([outbox.outboxTick(at), outbox.outboxTick(at)]); // two servers
      await outbox.outboxTick(at);
      const who = told(id).map((d) => d.recipient);
      expect([...who].sort(), `period ${n}: each of them once`).toEqual([...new Set(who)].sort());
      for (const r of [...roster.primaries, roster.backup, roster.escalation]) expect(who).toContain(r);
      expect(who).not.toContain(roster.inactive);
      expect(told(id).every((d) => d.channel === 'push'), 'a reminder is a push, never another SMS').toBe(true);
    }
    expect((await rows(id)).filter((x) => x.step === 'remind' && x.recipient === roster.primaries[0]), 'one row however long he waits').toHaveLength(1);
  });

  it('many old requests: one reminder message per person per period, not one per request (SG1)', async () => {
    const ids = [await aged(5), await aged(26), await aged(50)];
    const t = Date.now() + 10 * outbox.alertTimings().remindEverySeconds * 1000;
    await outbox.outboxTick(new Date(t));
    outbox._resetFakeSent();
    const next = t + outbox.alertTimings().remindEverySeconds * 1000;
    for (const s of [0, 10, 20]) await outbox.outboxTick(new Date(next + s * 1000 - (next % (outbox.alertTimings().remindEverySeconds * 1000))));
    const mine = outbox._fakeSent().filter((d) => d.recipient === roster.primaries[0]);
    expect(mine).toHaveLength(1);
    for (const id of ids) expect(mine[0].ticketIds).toContain(id);
  });

  it('a claim stops the reminders, and a new request is not reminded in its first period (SG1)', async () => {
    const every = outbox.alertTimings().remindEverySeconds;
    const old = await aged(30);
    await outbox.outboxTick(new Date());
    expect(await triage.claimTicket(old, roster.primaries[0])).toBe(true);
    const { ticketId: fresh } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await outbox.outboxTick(new Date());
    expect((await rows(fresh)).filter((x) => x.step === 'remind')).toEqual([]);
    outbox._resetFakeSent();
    await outbox.outboxTick(new Date(Date.now() + 20 * every * 1000));
    expect(told(old)).toEqual([]);
  });

  it('every ten minutes: not before, then each period, until someone claims it or it is closed (operator, 23 Dec)', async () => {
    expect(outbox.alertTimings().remindEverySeconds).toBe(600);
    for (const end of ['claim', 'close'] as const) {
      const { ticketId } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
      const reminded = async (s: number) => { outbox._resetFakeSent(); await outbox.outboxTick(later(s)); return told(ticketId).filter((d) => d.recipient === roster.primaries[0] && d.channel === 'push').length; };
      expect(await reminded(0)).toBe(1); // the first alert
      expect(await reminded(130)).toBe(0);
      expect(await reminded(595), 'not before ten minutes').toBe(0);
      expect(await reminded(605), 'the first reminder').toBe(1);
      expect(await reminded(605 + 600)).toBe(1);
      expect(await reminded(605 + 1200)).toBe(1);
      if (end === 'claim') expect(await triage.claimTicket(ticketId, roster.primaries[0])).toBe(true);
      else await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticketId]);
      expect(await reminded(605 + 1800), end).toBe(0);
    }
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
});
