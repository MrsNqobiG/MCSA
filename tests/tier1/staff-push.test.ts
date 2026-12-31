import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import pg from 'pg';
import { createECDH, randomBytes } from 'node:crypto';
import { generateVAPIDKeys } from 'web-push';

const words = vi.hoisted(() => [] as string[]); // what goes to the phone, before it is encrypted
vi.mock('web-push', async (real) => { const m = await real<typeof import('web-push')>(); return { ...m, generateVAPIDKeys: m.generateVAPIDKeys, generateRequestDetails: (...a: Parameters<typeof m.generateRequestDetails>) => { words.push(String(a[1])); return m.generateRequestDetails(...a); } }; });

/**
 * SG4 (operator, 23 Dec: real staff push; SMS built, switched off) — the carrier under the alert ladder. The push service
 * is a stand-in (fetch), so nothing leaves this machine; the encryption, the ladder and the database are real.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-push SKIPPED: database not configured. Not closable on a skip.');

type Call = { url: string; init: RequestInit & { headers: Record<string, string> } };

describe.skipIf(!HAVE_DB)('staff push alerts (Tier 1)', () => {
  let push: typeof import('../../src/lib/server/staff-push');
  let sms: typeof import('../../src/lib/server/staff-sms');
  let outbox: typeof import('../../src/lib/server/alert-outbox');
  let triage: typeof import('../../src/lib/server/triage');
  let receipt: (e: unknown) => Promise<Response>;
  let owner: pg.Client;
  let calls: Call[] = [];
  let answer: (url: string) => number | Error | object = () => 201;
  const saved = { ...process.env };
  const sub = (host = 'fcm.googleapis.com', path = randomBytes(12).toString('hex')) => {
    const e = createECDH('prime256v1'); e.generateKeys();
    return { endpoint: `https://${host}/send/${path}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } };
  };
  const made: string[] = [];
  const expert = async () => {
    const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, 'expert', 'verified', 'x') RETURNING id`, ['sp_' + randomBytes(5).toString('hex')])).rows[0].id as string;
    made.push(id);
    return id;
  };
  const add = (id: string, s: unknown = sub(), old?: string) => push.addDevice(id, { subscription: s, old, userAgent: 'Mozilla/5.0 (Linux; Android 14)' });
  const token = async (id: string) => (await owner.query(`SELECT last_token FROM operational.staff_alert_devices WHERE account_id = $1`, [id])).rows[0].last_token as string;
  const say = (t: unknown, what: unknown) => receipt({ request: new Request('https://localhost/', { method: 'POST', body: JSON.stringify({ t, what }) }), getClientAddress: () => randomBytes(4).toString('hex') });

  beforeAll(async () => {
    const k = generateVAPIDKeys();
    Object.assign(process.env, { VAPID_PUBLIC_KEY: k.publicKey, VAPID_PRIVATE_KEY: k.privateKey, VAPID_SUBJECT: 'https://example.org' });
    push = await import('../../src/lib/server/staff-push');
    sms = await import('../../src/lib/server/staff-sms');
    outbox = await import('../../src/lib/server/alert-outbox');
    triage = await import('../../src/lib/server/triage');
    receipt = (await import('../../src/routes/api/alerts/receipt/+server')).POST as never;
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    // other files' roster and waiting requests are set aside for this file and put back (as alert-outbox.test.ts)
    const roster = (await owner.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id);
    const waiting = (await owner.query(`WITH w AS (SELECT id, status FROM clinical.crisis_tickets WHERE severity_tier = 1 AND status IN ('broadcast','fallback') FOR UPDATE)
      UPDATE clinical.crisis_tickets t SET status = 'closed' FROM w WHERE t.id = w.id RETURNING t.id, w.status AS was`)).rows as { id: string; was: string }[];
    return async () => {
      await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [made]);
      await owner.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [roster]);
      for (const was of ['broadcast', 'fallback']) await owner.query(`UPDATE clinical.crisis_tickets SET status = $1 WHERE id = ANY($2::uuid[])`, [was, waiting.filter((w) => w.was === was).map((w) => w.id)]);
      await owner.end();
    };
  });
  beforeEach(() => {
    calls = []; answer = () => 201; push._resetBreakers();
    process.env.ALERT_SENDER = 'push'; delete process.env.SMS_SENDER; delete process.env.WINSMS_API_KEY;
    vi.stubGlobal('fetch', async (url: string, init: Call['init']) => {
      calls.push({ url, init });
      const a = answer(url);
      if (a instanceof Error) throw a;
      return typeof a === 'number' ? new Response(null, { status: a }) : Response.json(a);
    });
  });
  afterEach(() => { vi.unstubAllGlobals(); for (const k of ['ALERT_SENDER', 'SMS_SENDER', 'WINSMS_API_KEY']) { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; } });

  it('the phone is given the line and its receipt number, and for a reply that it is one, so that it never takes the place of a waiting alert', async () => {
    const id = await expert(); await add(id); words.length = 0;
    await push.pushTo(id, 'MCSA: a line'); expect(JSON.parse(words[0])).toEqual({ t: await token(id), b: 'MCSA: a line' });
    await push.pushTo(id, 'MCSA: a reply', 'reply'); expect(JSON.parse(words[1])).toEqual({ t: await token(id), b: 'MCSA: a reply', k: 'reply' });
  });

  it('only the listed push services can ever be called', async () => {
    const id = await expert();
    for (const e of ['http://fcm.googleapis.com/x', 'https://localhost/x', 'https://169.254.169.254/x', 'https://fcm.googleapis.com.evil.test/x', 'https://evilpush.apple.com.test/', 'https://evil-push.apple.com/x', 'https://fcm.googleapis.com:8443/x', 'https://a:b@fcm.googleapis.com/x', 'nonsense'])
      expect(await add(id, { ...sub(), endpoint: e }), e).toBe('bad');
    for (const h of ['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com']) expect(await add(id, sub(h)), h).toBe('added');
    expect(await add(id, null)).toBe('bad');
    expect(calls).toHaveLength(0);
  });

  it('every phone gets it, urgent and encrypted; the line is nowhere in the clear, and no redirect is followed', async () => {
    const id = await expert();
    await add(id); await add(id);
    expect(await push.pushTo(id, 'MCSA: a line')).toBe(true);
    expect(calls).toHaveLength(2);
    for (const c of calls) {
      expect(c.init.headers).toMatchObject({ Urgency: 'high', TTL: '600', 'Content-Encoding': 'aes128gcm' });
      expect(c.init.redirect).toBe('manual');
      expect(c.init.signal).toBeInstanceOf(AbortSignal);
      expect(Buffer.from(c.init.body as Uint8Array).includes('MCSA')).toBe(false);
    }
    const raw = JSON.stringify((await owner.query(`SELECT *, sub_enc::text AS s FROM operational.staff_alert_devices WHERE account_id = $1`, [id])).rows);
    expect(raw).not.toContain('googleapis'); // the address is stored encrypted
  });

  it('sent, shown and opened are separate facts, each only for the newest alert, and only by its own token', async () => {
    const id = await expert();
    await add(id);
    const facts = async () => { const [d] = await push.devicesOf(id); return [d.accepted, d.shown, d.opened]; };
    expect(await facts()).toEqual([false, false, false]);
    expect((await push.devicesOf(id))[0].sent, 'nothing sent yet').toBeNull();
    answer = () => 500; await push.pushTo(id, 'x');
    expect(await facts()).toEqual([false, false, false]);
    answer = () => 201; await push.pushTo(id, 'x');
    const t = await token(id);
    expect(Date.now() - Date.parse(String((await push.devicesOf(id))[0].sent))).toBeLessThan(60_000);
    expect(await facts()).toEqual([true, false, false]);
    expect((await say('00000000-0000-4000-8000-000000000000', 'shown')).status).toBe(200); // a guess learns nothing
    expect((await say('x', 'shown')).status).toBe(400);
    expect(await facts()).toEqual([true, false, false]);
    await say(t, 'shown'); expect(await facts()).toEqual([true, true, false]);
    await say(t, 'opened'); expect(await facts()).toEqual([true, true, true]);
    await push.pushTo(id, 'y');
    expect(await facts()).toEqual([true, false, false]);
    await say(t, 'opened'); expect(await facts()).toEqual([true, false, false]); // the old alert's token
  });

  it('the list of who no alert can reach is grouped by what they are there for, then by name', async () => {
    const ids: string[] = [], tag = randomBytes(4).toString('hex');
    for (const [name, backup] of [['a', false], ['b', true], ['c', false]] as const) { const x = await expert(); ids.push(x); await owner.query(`UPDATE operational.accounts SET handle = $2 WHERE id = $1`, [x, `${tag}_${name}`]); await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, true)`, [x, backup]); }
    const all = await push.unreachable(); expect(all.filter((u) => u.handle.startsWith(tag)).map((u) => u.handle.at(-1))).toEqual(['b', 'a', 'c']); expect(all.map((u) => u.why)).toEqual(all.map((u) => u.why).sort());
    await owner.query(`DELETE FROM operational.on_call WHERE account_id = ANY($1::uuid[])`, [ids]);
  });
  it('a phone the service has dropped is marked, never called again, and its owner counts as unreachable', async () => {
    const id = await expert();
    await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [id]);
    const handle = (await owner.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [id])).rows[0].handle;
    const listed = async () => (await push.unreachable()).some((u) => u.handle === handle && u.why === 'on call');
    expect([await listed(), await push.canBeTold(id)]).toEqual([true, false]);
    await add(id);
    expect([await listed(), await push.canBeTold(id)]).toEqual([false, true]);
    const key = process.env.VAPID_PUBLIC_KEY; process.env.VAPID_PUBLIC_KEY = '';
    try { expect(await push.canBeTold(id), 'alerts are not set up on this server').toBe(false); } finally { process.env.VAPID_PUBLIC_KEY = key; }
    answer = () => 410;
    expect(await push.pushTo(id, 'x')).toBe(false);
    expect((await push.devicesOf(id))[0].gone).toBe(true);
    expect([await listed(), await push.canBeTold(id)]).toEqual([true, false]);
    await add(id); await owner.query(`UPDATE operational.staff_alert_devices SET sub_enc = 'junk' WHERE account_id = $1 AND gone_at IS NULL`, [id]);
    expect([await listed(), await push.canBeTold(id)], 'one dropped, one whose address is lost: nothing reaches him').toEqual([true, false]);
    answer = () => 201; await add(id); expect([await listed(), await push.canBeTold(id)], 'one good phone among them is enough').toEqual([false, true]);
    await owner.query(`UPDATE operational.staff_alert_devices SET gone_at = now() WHERE account_id = $1`, [id]);
    calls = []; expect(await push.pushTo(id, 'x')).toBe(false); expect(calls).toHaveLength(0);
    await owner.query(`DELETE FROM operational.on_call WHERE account_id = $1`, [id]);
  });

  it('one dead or broken phone never stops the others; a failing service is left alone, the others are not', async () => {
    const id = await expert();
    await add(id, sub('fcm.googleapis.com')); await add(id, sub('web.push.apple.com')); await add(id);
    await owner.query(`UPDATE operational.staff_alert_devices SET sub_enc = 'junk' WHERE id = $1`, [(await push.devicesOf(id))[2].id]); // a record that cannot be read
    answer = (u) => (u.includes('googleapis') ? new Error('timeout') : 201);
    for (let i = 0; i < 7; i++) expect(await push.pushTo(id, 'x')).toBe(true);
    expect(calls.filter((c) => c.url.includes('googleapis'))).toHaveLength(5);
    expect(calls.filter((c) => c.url.includes('apple'))).toHaveLength(7);
  });

  it('five phones at most; adding again replaces the old address; a shared phone follows the person who added it last', async () => {
    const id = await expert(), next = await expert();
    const first = sub();
    await add(id, first);
    for (let i = 0; i < 4; i++) expect(await add(id)).toBe('added');
    expect(await add(id)).toBe('too_many');
    expect(await add(id, sub(), first.endpoint)).toBe('added');
    expect(await push.devicesOf(id)).toHaveLength(5);
    // what is not an address is no old phone: nothing is taken off his list, and nothing half done stays
    const spare = await expert(); for (const old of [null, 7, '', { a: 1 }]) expect(await push.addDevice(spare, { subscription: sub(), old, userAgent: '' })).toBe('added');
    expect(await push.devicesOf(spare)).toHaveLength(4);
    const shared = sub();
    await add(next, shared, (sub()).endpoint);
    const third = await expert();
    await add(third, shared);
    expect(await push.devicesOf(next)).toHaveLength(0);
    // and nobody can remove or test another person's phone
    const [d] = await push.devicesOf(third);
    expect(await push.removeDevice(next, d.id)).toBe(false);
    calls = []; expect(await push.testDevice(next, d.id)).toBe(false); expect(calls).toHaveLength(0);
    expect(await push.removeDevice(third, d.id)).toBe(true);
  });

  it('the new phone can\'t be stored: the old one is still on his list, and the fault is said', async () => {
    const id = await expert(), first = sub(); await add(id, first);
    const pool = (await import('../../src/lib/server/db')).getPool('operational'), real = await pool.connect(), ask = real.query.bind(real) as (...a: unknown[]) => unknown;
    const spy = vi.spyOn(pool, 'connect').mockImplementationOnce(async () => real); (real as { query: unknown }).query = (...a: unknown[]) => String(a[0]).includes('INSERT INTO') ? Promise.reject(new Error('synthetic')) : ask(...a);
    try { await expect(push.addDevice(id, { subscription: sub(), old: first.endpoint, userAgent: '' })).rejects.toThrow('synthetic'); } finally { spy.mockRestore(); (real as { query: unknown }).query = ask; }
    for (let i = 0; i < 3; i++) expect(await push.devicesOf(id)).toHaveLength(1);
  });

  it('the ladder: with no phone the alert waits and is counted; the moment one is added it goes out; the SMS step is never called sent', async () => {
    const id = await expert();
    await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [id]);
    const { ticketId: ticket } = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' });
    await outbox.outboxTick();
    const rows = async () => Object.fromEntries((await owner.query(`SELECT step, status FROM clinical.alert_outbox WHERE ticket_id = $1 AND recipient = $2`, [ticket, id])).rows.map((r) => [r.step, r.status]));
    expect(await rows()).toEqual({ push: 'pending' });
    await add(id);
    await outbox.outboxTick(new Date(Date.now() + 130_000));
    expect(await rows()).toEqual({ push: 'sent', sms: 'pending' });
    expect(calls).toHaveLength(1);
    // the monitor: SMS that is switched off is not a failure and does not page; a push that did not go out does
    const { runDetectors } = await import('../../src/lib/server/monitor-core.js' as string);
    const cfg = (await import('../../config/monitor.v0.json')).default;
    const mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    const paged = async (smsOff: boolean) => (await runDetectors({ q: (s: string, p?: unknown[]) => mon.query(s, p), now: new Date(Date.now() + 200_000), cfg, only: ['alerts_undelivered'], smsOff })).map((a: { summary: object }) => a.summary);
    try {
      // the escalation role has no phone here, so its own alerts are set aside: only this expert's steps are measured
      await owner.query(`UPDATE clinical.alert_outbox SET status = 'cancelled' WHERE status = 'pending' AND recipient <> $1`, [id]);
      expect(await paged(true)).toEqual([]);
      expect(await paged(false)).toEqual([{ undeliveredAlerts: 1 }]); // switched on and stuck: that one is a failure
      await owner.query(`UPDATE clinical.alert_outbox SET status = 'pending' WHERE ticket_id = $1 AND recipient = $2 AND step = 'push'`, [ticket, id]);
      expect(await paged(true)).toEqual([{ undeliveredAlerts: 1, smsSwitchedOff: 1 }]);
    } finally { await mon.end(); }
    await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticket]);
    await owner.query(`DELETE FROM operational.on_call WHERE account_id = $1`, [id]);
  });

  it('SMS: off unless switched on with a key; then sent only on an explicit yes', async () => {
    const id = await expert();
    expect(await sms.savePhone(id, '0821234567')).toBe(false); // not even kept while SMS is off
    process.env.SMS_SENDER = 'winsms';
    expect(sms.smsOn()).toBe(false);
    expect(await sms.smsTo(id, 'x')).toBe(false);
    process.env.WINSMS_API_KEY = 'test-only';
    expect(await sms.savePhone(id, '12345')).toBe(false);
    expect(await sms.savePhone(id, '+27 82 123 4567')).toBe(true);
    for (const [a, sent] of [[{ recipients: [{ accepted: true }] }, true], [{ recipients: [{ accepted: false }] }, false], [{}, false], [{ recipients: [] }, false], [500, false]] as const) {
      answer = () => a as object;
      expect(await sms.smsTo(id, 'MCSA: x'), JSON.stringify(a)).toBe(sent);
    }
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ message: 'MCSA: x', recipients: [{ mobileNumber: '27821234567' }] });
    expect(await sms.savePhone(id, '')).toBe(true);
    expect(await sms.phoneState(id)).toBe('none');
  });

  it('his download holds the phones he added and his own expert file, never the push address', async () => {
    const { exportData } = await import('../../src/lib/server/rights');
    const id = await expert();
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Counsellor', '3–5', '{English}')`, [id]);
    await add(id);
    const data = await exportData(id);
    expect(data.staffAlerts.phones).toHaveLength(1);
    expect(data.expertFile?.profession).toBe('Counsellor');
    expect(JSON.stringify(data)).not.toContain('googleapis');
  });

  it('switched to push without its keys, the server refuses to start', async () => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(40), CLINICAL_RULES_MODE: 'demo', ALERT_SENDER: 'push' } }));
    const { env } = await import('../../src/lib/server/env');
    expect(() => env()).toThrow(/ALERT_SENDER/);
    vi.doUnmock('$lib/server/private-env.js');
  });
});
