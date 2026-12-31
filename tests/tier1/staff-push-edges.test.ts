import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import pg from 'pg';
import { createECDH, randomBytes } from 'node:crypto';
import { generateVAPIDKeys } from 'web-push';
import cfg from '../../config/alerting.v0.json';

/**
 * L808: what the push sender does when a service is down, busy or back again, and who the admin is told cannot be reached.
 * The push service is a stand-in (fetch), as in staff-push.test.ts; the database and the encryption are real.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 staff-push-edges SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('staff push alerts, the edges (Tier 1)', () => {
  let push: typeof import('../../src/lib/server/staff-push');
  let owner: pg.Client;
  let calls: { url: string; headers: Record<string, string> }[] = [];
  let answer: () => number | Error = () => 201;
  const saved = { ...process.env }, made: string[] = [];
  const GOOGLE = 'fcm.googleapis.com', MOZILLA = 'updates.push.services.mozilla.com';
  const sub = (host = GOOGLE) => {
    const e = createECDH('prime256v1'); e.generateKeys();
    return { endpoint: `https://${host}/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } };
  };
  const person = async (role = 'expert', status = 'verified') => {
    const handle = 'spe_' + randomBytes(5).toString('hex');
    const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, expert_status, pass_hash) VALUES ($1, $2, $3, 'x') RETURNING id`, [handle, role, status])).rows[0].id as string;
    made.push(id);
    return { id, handle };
  };
  const add = (id: string, s: unknown = sub(), userAgent = 'Mozilla/5.0 (Linux; Android 14)') => push.addDevice(id, { subscription: s, userAgent });

  beforeAll(async () => {
    const k = generateVAPIDKeys();
    Object.assign(process.env, { VAPID_PUBLIC_KEY: k.publicKey, VAPID_PRIVATE_KEY: k.privateKey, VAPID_SUBJECT: 'https://example.org' });
    push = await import('../../src/lib/server/staff-push');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    return async () => {
      await owner.query(`DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])`, [made]);
      await owner.end();
      for (const v of ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']) { if (saved[v] === undefined) delete process.env[v]; else process.env[v] = saved[v]; }
    };
  });
  beforeEach(() => {
    calls = []; answer = () => 201; push._resetBreakers(); process.env.ALERT_SENDER = 'push';
    vi.stubGlobal('fetch', async (url: string, init: { headers: Record<string, string> }) => {
      calls.push({ url, headers: init.headers });
      const a = answer();
      if (a instanceof Error) throw a;
      return new Response(null, { status: a });
    });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); if (saved.ALERT_SENDER === undefined) delete process.env.ALERT_SENDER; else process.env.ALERT_SENDER = saved.ALERT_SENDER; });

  it('a service that keeps failing is tried again after the pause: one more failure pauses it again, one success clears the count', async () => {
    const { id } = await person();
    await add(id);
    vi.useFakeTimers({ toFake: ['Date'] });
    const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);
    const tries = async (n: number) => { calls = []; for (let i = 0; i < n; i++) await push.pushTo(id, 'x'); return calls.length; };
    answer = () => 503;
    expect(await tries(cfg.breakerFailures + 3)).toBe(cfg.breakerFailures);
    wait(cfg.breakerSeconds * 1000 - 1);
    expect(await tries(2), 'a moment before the pause ends').toBe(0);
    wait(2);
    expect(await tries(3), 'one try after the pause, then left alone again').toBe(1);
    wait(cfg.breakerSeconds * 1000 + 1);
    answer = () => 201;
    expect(await push.pushTo(id, 'x'), 'the service is back: the alert goes').toBe(true);
    answer = () => 503;
    expect(await tries(cfg.breakerFailures + 1), 'the count started again').toBe(cfg.breakerFailures);
  });

  it('no answer, "too many" and a server error pause a service; a refusal of one phone does not, and only "gone" drops the phone', async () => {
    for (const [a, pauses, gone] of [[new Error('no answer'), true, false], [429, true, false], [500, true, false], [599, true, false], [400, false, false], [403, false, false], [413, false, false], [302, false, false], [404, false, true], [410, false, true]] as const) {
      push._resetBreakers(); answer = () => a; calls = [];
      const { id } = await person(), what = String(a);
      await add(id);
      for (let i = 0; i < cfg.breakerFailures + 2; i++) expect(await push.pushTo(id, 'x'), what).toBe(false);
      expect(calls.length, what).toBe(gone ? 1 : pauses ? cfg.breakerFailures : cfg.breakerFailures + 2);
      expect((await push.devicesOf(id))[0], what).toMatchObject({ gone, accepted: false });
    }
  });

  it('a phone that was dropped works again once it is added again, with nothing left over from before', async () => {
    const { id } = await person(), phone = sub();
    await add(id, phone);
    answer = () => 410; await push.pushTo(id, 'x');
    expect((await push.devicesOf(id))[0].gone).toBe(true);
    expect(await push.testDevice(id, (await push.devicesOf(id))[0].id), 'a dropped phone is not tested').toBe(false);
    expect(await add(id, phone)).toBe('added');
    expect(await push.devicesOf(id)).toMatchObject([{ gone: false, sent: null, accepted: false, shown: false, opened: false }]);
    answer = () => 201;
    expect(await push.testDevice(id, (await push.devicesOf(id))[0].id)).toBe(true);
    expect((await push.devicesOf(id))[0]).toMatchObject({ gone: false, accepted: true });
  });

  it('a reply from a man can never push out a waiting "someone needs help": the service is told they are different', async () => {
    const { id } = await person();
    await add(id); await add(id, sub(MOZILLA));
    await push.pushTo(id, 'x'); await push.pushTo(id, 'x', 'reply');
    const topics = calls.map((c) => c.headers.Topic);
    expect(topics.slice(0, 2)).toEqual(['staff-alert', 'staff-alert']);
    expect(topics.slice(2)).toEqual(['staff-reply', 'staff-reply']);
  });

  it('the admin sees who cannot be reached and why; never someone who would not be alerted', async () => {
    const roster = async (a: { id: string }, backup: boolean, active = true) => owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, $3)`, [a.id, backup, active]);
    const [first, backup, off, pending, leaving, admin, phoned] = [await person(), await person(), await person(), await person('expert', 'pending'), await person(), await person('admin', 'none'), await person()];
    await roster(first, false); await roster(backup, true); await roster(off, false, false); await roster(pending, false); await roster(leaving, false); await roster(phoned, false);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [leaving.id]);
    await add(phoned.id);
    const all = await push.unreachable(), why = (p: { handle: string }) => all.find((x) => x.handle === p.handle)?.why ?? null;
    expect([first, backup, off, pending, leaving, admin, phoned].map(why)).toEqual(['on call', 'backup', null, null, null, 'escalation', null]);
  });

  it('each phone has a name its owner will know; with alerts off nothing is sent and no key is given', async () => {
    const { id } = await person();
    for (const ua of ['(iPhone; CPU iPhone OS 17)', '(iPad; CPU OS 17)', '(Linux; Android 14)', '(Windows NT 10.0)']) await add(id, sub(), ua);
    expect((await push.devicesOf(id)).map((d) => d.label)).toEqual(['iPhone', 'iPad', 'Android phone', 'Computer']);
    expect(push.pushPublicKey()).toBe(process.env.VAPID_PUBLIC_KEY);
    process.env.ALERT_SENDER = 'none';
    expect(push.pushPublicKey()).toBeNull();
    expect(await push.pushTo(id, 'x')).toBe(false);
    expect(calls).toHaveLength(0);
  });
});
