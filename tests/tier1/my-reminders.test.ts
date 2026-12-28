import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { createECDH, randomBytes } from 'node:crypto';
import { generateVAPIDKeys } from 'web-push';
import notices from '../../config/notifications.v0.json';

/** F392 (MS-26, X-13, X-14, HP-27): a man's own phone. The push service is a stand-in (fetch): nothing leaves this machine. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 my-reminders SKIPPED: database not configured. Not closable on a skip.');
const T = { at: '18:00', from: '22:00', to: '07:00' }, at = (hm: string, day = '2027-04-06') => new Date(`${day}T${hm}:00+02:00`);
const sub = () => { const e = createECDH('prime256v1'); e.generateKeys(); return { endpoint: `https://fcm.googleapis.com/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } }; };

describe.skipIf(!HAVE_DB)('reminders on his own phone (Tier 1)', () => {
  let my: typeof import('../../src/lib/server/my-reminders'), staff: typeof import('../../src/lib/server/staff-push'), owner: pg.Client;
  let calls: { url: string; headers: Record<string, string> }[] = [], status = 201;
  const saved = { ...process.env };
  const man = async (role = 'member') => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['mr_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const waits = async (id: string, when: Date, why: string | null = null, ref: string | null = null) => (await owner.query(`INSERT INTO operational.notifications (account_id, kind, text, created_at, why, ref) VALUES ($1, 'System', 'made up', $2, $3, $4) RETURNING id`, [id, when, why, ref])).rows[0].id as string;
  const added = async (id: string, s = sub(), t = T) => { expect(await my.addPhone(id, s, t, 'Mozilla/5.0 (Linux; Android 14)')).toEqual({ ok: true }); return s; };
  const told = async (id: string, now: Date) => { calls = []; const men = await my.remindMen(now); return men.includes(id); };

  beforeAll(async () => {
    const k = generateVAPIDKeys();
    Object.assign(process.env, { VAPID_PUBLIC_KEY: k.publicKey, VAPID_PRIVATE_KEY: k.privateKey, VAPID_SUBJECT: 'https://example.org' });
    my = await import('../../src/lib/server/my-reminders'); staff = await import('../../src/lib/server/staff-push');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return async () => { process.env = saved; await owner.end(); };
  });
  beforeEach(() => {
    Object.assign(process.env, { ALERT_SENDER: 'push', MEMBER_REMINDERS: 'on' }); status = 201; calls = []; staff._resetBreakers();
    vi.stubGlobal('fetch', async (url: string, init: { headers: Record<string, string> }) => { calls.push({ url: String(url), headers: init.headers }); return new Response(null, { status }); });
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it('knows quiet hours across midnight; the same time twice means none', () => {
    expect([1320, 1439, 0, 419].map((m) => my.isQuiet(m, 1320, 420))).toEqual([true, true, true, true]); expect([420, 1080, 1319].map((m) => my.isQuiet(m, 1320, 420))).toEqual([false, false, false]);
    expect(my.isQuiet(600, 540, 720)).toBe(true); expect(my.isQuiet(720, 540, 720)).toBe(false); expect(my.isQuiet(0, 0, 0)).toBe(false);
  });

  it('is off by its own switch: staff alerts being on gives no key, adds no phone and sends nothing', async () => {
    const id = await man(); await added(id); await waits(id, at('09:00'));
    for (const v of ['off', undefined]) { if (v) process.env.MEMBER_REMINDERS = v; else delete process.env.MEMBER_REMINDERS; expect((await my.myReminders(id)).key).toBeNull(); expect(await my.addPhone(id, sub(), T, '')).toEqual({ ok: false, reason: 'off' }); expect(await my.remindMen(at('18:00'))).toEqual([]); }
    expect(staff.pushPublicKey()).toBeTruthy(); expect(calls).toEqual([]);
  });

  it('at his time, once a day, only when something is unread; and the line is always the same one', async () => {
    const id = await man(), s = await added(id);
    expect(await told(id, at('18:05'))).toBe(false); // nothing waits
    const n = await waits(id, at('09:00'));
    expect(await told(id, at('17:55'))).toBe(false); expect(await told(id, at('18:05'))).toBe(true); expect(calls.map((c) => c.url)).toContain(s.endpoint);
    expect(await told(id, at('18:10'))).toBe(false); // once a day
    expect(await told(id, at('18:00', '2027-04-07'))).toBe(true); expect(await told(id, at('19:00', '2027-04-08'))).toBe(false); // an hour late is too late
    await owner.query('UPDATE operational.notifications SET read_at = now() WHERE id = $1', [n]); expect(await told(id, at('18:00', '2027-04-09'))).toBe(false);
    expect(notices.lockScreenLine).toBe('You have something waiting in MCSA.');
  });

  it('a time inside his quiet hours is refused, and so is a time that is not one', async () => {
    const id = await man(); expect(await my.addPhone(id, sub(), { ...T, at: '23:00' }, '')).toEqual({ ok: false, reason: 'quiet' }); expect((await my.myReminders(id)).phones).toEqual([]);
    for (const bad of ['24:00', '18:15', '', '6pm']) expect(await my.saveTimes(id, { ...T, at: bad })).toEqual({ ok: false, reason: 'bad_time' });
    expect(await my.addPhone(id, { endpoint: 'https://evil.example/send/x', keys: sub().keys }, T, '')).toEqual({ ok: false, reason: 'bad_phone' });
    expect(await my.saveTimes(id, { at: '06:30', from: '21:00', to: '05:00' })).toEqual({ ok: true }); expect(await my.myReminders(id)).toMatchObject({ at: '06:30', from: '21:00', to: '05:00' });
  });

  it('a session reminder he switched on goes at once, waits for the end of quiet hours, and is dropped once the session began', async () => {
    const id = await man(), pro = await man('expert'); await added(id); await owner.query(`UPDATE operational.my_reminders SET last_session_at = $2, last_day = '2027-12-31' WHERE account_id = $1`, [id, at('00:01')]);
    const book = async (starts: Date) => (await owner.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Text', 'Tue 6 Apr', '10:00', $3, 'confirmed') RETURNING id`, [id, pro, starts])).rows[0].id as string;
    const one = await book(at('11:00')); await waits(id, at('10:05'), 'booking_reminder', one);
    expect(await told(id, at('10:10'))).toBe(true); expect(await told(id, at('10:15'))).toBe(false);
    const night = await book(at('08:00', '2027-04-07')); await waits(id, at('23:00'), 'booking_reminder', night);
    expect(await told(id, at('23:05'))).toBe(false); expect(await told(id, at('06:55', '2027-04-07'))).toBe(false); expect(await told(id, at('07:00', '2027-04-07'))).toBe(true);
    const early = await book(at('06:00', '2027-04-08')); await waits(id, at('05:10', '2027-04-08'), 'booking_reminder', early); expect(await told(id, at('07:00', '2027-04-08'))).toBe(false);
  });

  it('a phone the service dropped is marked and left alone; a man who asked to be deleted is told nothing', async () => {
    const id = await man(); await added(id); await waits(id, at('09:00')); status = 410; expect(await told(id, at('18:00'))).toBe(true);
    expect((await my.myReminders(id)).phones[0].gone).toBe(true); expect(await told(id, at('18:00', '2027-04-07'))).toBe(false);
    const leaving = await man(); await added(leaving); await waits(leaving, at('09:00')); await owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [leaving]); expect(await told(leaving, at('18:00'))).toBe(false);
  });

  it('a log-out ends it for this phone, with no session, and leaves an on-call person\'s alerts on the same phone alone', async () => {
    const id = await man(), s = await added(id); expect(await my.forgetPhone(s.endpoint)).toEqual({ alone: true }); expect((await my.myReminders(id)).phones).toEqual([]); expect(await my.forgetPhone(s.endpoint)).toEqual({ alone: true });
    const pro = await man('expert'), both = sub(); expect(await staff.addDevice(pro, { subscription: both, userAgent: '' })).toBe('added'); await added(pro, both);
    expect(await my.forgetPhone(both.endpoint)).toEqual({ alone: false }); expect(await staff.devicesOf(pro)).toHaveLength(1);
  });

  it('a shared phone tells only the man who turned it on last; nobody can stop or test another man\'s phone', async () => {
    const a = await man(), b = await man(), s = await added(a); await added(b, s); expect((await my.myReminders(a)).phones).toEqual([]);
    const h = (await my.myReminders(b)).phones[0].h; calls = []; expect(await my.testPhone(a, h)).toBe(false); expect(calls).toEqual([]); await my.removePhone(a, h); expect((await my.myReminders(b)).phones).toHaveLength(1);
    expect(await my.testPhone(b, h)).toBe(true); await my.removePhone(b, h); expect((await my.myReminders(b)).phones).toEqual([]);
    for (let i = 0; i < 5; i++) await added(b); expect(await my.addPhone(b, sub(), T, '')).toEqual({ ok: false, reason: 'too_many' });
  });

  it('nothing about him is kept in the clear, and his data file says which phones without the address', async () => {
    const id = await man(), s = await added(id), raw = JSON.stringify((await owner.query('SELECT * FROM operational.my_reminder_phones WHERE account_id = $1', [id])).rows); expect(raw).not.toContain('fcm.googleapis.com');
    const file = JSON.stringify((await (await import('../../src/lib/server/rights')).exportData(id)).reminders); expect(file).toContain('Android phone'); expect(file).toContain('18:00'); expect(file).not.toContain(s.endpoint);
  });
});
