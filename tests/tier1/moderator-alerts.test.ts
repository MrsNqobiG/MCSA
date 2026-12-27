import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { createECDH, randomBytes } from 'node:crypto';

/** MD-24 (L979): who is told that something waits, when, and that the line on his phone never says what. Written first. Real database, no real push. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 moderator alerts SKIPPED: database not configured. Not closable on a skip.');
const at = (h: number) => new Date(`2026-12-27T${String((h + 22) % 24).padStart(2, '0')}:30:00Z`); // h:30 in South Africa

describe.skipIf(!HAVE_DB)('MD-24: alerts for moderators', () => {
  let alerts: typeof import('../../src/lib/server/moderator-alerts'), push: typeof import('../../src/lib/server/staff-push'), reports: typeof import('../../src/lib/server/reports'), db: pg.Client; const saved = { ...process.env }, ALL = ['report', 'held', 'look'];
  const account = async (role = 'moderator') => (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, mfa_totp_enc) VALUES ($1, $2, 'x', 'x') RETURNING id`, ['al_' + randomBytes(5).toString('hex'), role])).rows[0].id as string;
  const phone = async (id: string) => { const e = createECDH('prime256v1'); e.generateKeys(); expect(await push.addDevice(id, { subscription: { endpoint: `https://fcm.googleapis.com/send/${randomBytes(9).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } }, userAgent: 'Android' })).toBe('added'); };
  const sent = async (id: string) => (await db.query('SELECT sent_at IS NOT NULL AS yes FROM operational.staff_alert_devices WHERE account_id = $1', [id])).rows[0]?.yes as boolean;
  const again = (id: string) => db.query('UPDATE operational.staff_alert_devices SET sent_at = NULL WHERE account_id = $1', [id]);
  const ready = async (kinds: string[] = ALL, from: number | null = null, to: number | null = null, role = 'moderator') => { const id = await account(role); await phone(id); expect(await alerts.saveSettings(id, { kinds, from, to })).toBe(true); return id; };
  beforeAll(async () => {
    process.env.ALERT_SENDER = 'fake';
    [alerts, push, reports] = await Promise.all([import('../../src/lib/server/moderator-alerts'), import('../../src/lib/server/staff-push'), import('../../src/lib/server/reports')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); await (await import('../../src/lib/server/posts')).ensureRooms();
    return async () => { await db.query(`DELETE FROM operational.reports WHERE reporter_account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE 'al\\_%')`); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'al\\_%'`); await db.end(); process.env = saved; };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it('off until he turns it on; then only for what he picked', async () => {
    const off = await account(); await phone(off); expect(await alerts.settingsOf(off)).toEqual({ kinds: [], from: null, to: null });
    const some = await ready(['held']); await alerts.tellModerators('report', [], at(12)); expect([await sent(off), await sent(some)]).toEqual([false, false]);
    await alerts.tellModerators('held', [], at(12)); expect([await sent(off), await sent(some)]).toEqual([false, true]);
  });
  it('never a member, a professional, or one whose role or account is going; never the man it is about or the one who sent it', async () => {
    const ex = await ready(); await db.query(`UPDATE operational.accounts SET role = 'member' WHERE id = $1`, [ex]); const pro = await ready(ALL, null, null, 'expert'), going = await ready(); await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [going]);
    const noMfa = await ready(); await db.query('UPDATE operational.accounts SET mfa_totp_enc = NULL WHERE id = $1', [noMfa]);
    const about = await ready(), admin = await ready(ALL, null, null, 'admin'); await alerts.tellModerators('report', [about], at(12));
    expect(await Promise.all([ex, pro, going, noMfa, about, admin].map(sent))).toEqual([false, false, false, false, false, true]);
  });
  it('quiet hours, over midnight too; and a break in his shift', async () => {
    const night = await ready(ALL, 22, 6), day = await ready(ALL, 9, 17);
    await alerts.tellModerators('look', [], at(23)); expect([await sent(night), await sent(day)]).toEqual([false, true]); await again(day);
    await alerts.tellModerators('look', [], at(5)); expect(await sent(night)).toBe(false); await alerts.tellModerators('look', [], at(6)); expect(await sent(night)).toBe(true);
    const rests = await ready(); await db.query(`INSERT INTO operational.staff_shifts (account_id, rest_until) VALUES ($1, now() + interval '9 minutes')`, [rests]); await alerts.tellModerators('look', [], at(12)); expect(await sent(rests)).toBe(false);
  });
  it('many things at once are one line; one that did not go out does not use up his turn', async () => {
    const m = await ready(); await Promise.all([1, 2, 3].map(() => alerts.tellModerators('report', [], at(12)))); expect(await sent(m)).toBe(true); await again(m);
    await alerts.tellModerators('held', [], at(12)); expect(await sent(m)).toBe(false);
    await db.query(`UPDATE operational.moderator_alerts SET last_told_at = now() - interval '1 day' WHERE account_id = $1`, [m]); process.env.ALERT_SENDER = 'none'; await alerts.tellModerators('held', [], at(12)); process.env.ALERT_SENDER = 'fake';
    await again(m); await alerts.tellModerators('held', [], at(12)); expect(await sent(m)).toBe(true);
  });
  it('the settings: only the three kinds, whole hours, both or neither', async () => {
    const m = await account();
    for (const bad of [{ kinds: ['distress'], from: null, to: null }, { kinds: ALL, from: 22, to: null }, { kinds: ALL, from: 8, to: 8 }, { kinds: ALL, from: 24, to: 6 }, { kinds: ALL, from: 1.5, to: 6 }]) expect(await alerts.saveSettings(m, bad), JSON.stringify(bad)).toBe(false);
    expect(await alerts.saveSettings(m, { kinds: ['look', 'look'], from: 22, to: 6 })).toBe(true); expect(await alerts.settingsOf(m)).toEqual({ kinds: ['look'], from: 22, to: 6 });
    expect(await alerts.saveSettings(m, { kinds: [], from: null, to: null })).toBe(true); expect((await alerts.settingsOf(m)).kinds).toEqual([]);
  });
  it('a real report on a post tells him; a man who sends the same one again, or a demo post, tells nobody', async () => {
    const m = await ready(), man = await account('member'), mate = await account('member'), p = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [man])).rows[0].id;
    const file = () => reports.fileReport(mate, { kind: 'post', ref: p, roomId: 'father', reason: 'synthetic' }); const settle = () => new Promise((r) => setTimeout(r, 150));
    await db.query(`UPDATE operational.moderator_alerts SET quiet_from = NULL, quiet_to = NULL`); await file(); await vi.waitFor(async () => expect(await sent(m)).toBe(true));
    await again(m); await db.query('UPDATE operational.moderator_alerts SET last_told_at = NULL'); await file(); await settle(); expect(await sent(m)).toBe(false);
    await db.query('UPDATE operational.posts SET is_demo = true WHERE id = $1', [p]); await reports.fileReport(man, { kind: 'post', ref: p, roomId: 'father', reason: 'synthetic' }); await settle(); expect(await sent(m)).toBe(false);
  });
  it('on the real roads: a report about a moderator, his own held post and his own second look tell the others, never him', async () => {
    const [holds, notices] = await Promise.all([import('../../src/lib/server/post-holds'), import('../../src/lib/server/notices')]);
    await db.query('DELETE FROM operational.moderator_alerts'); const his = await ready(), other = await ready(), mate = await account('member'), handle = (await db.query('SELECT handle FROM operational.accounts WHERE id = $1', [his])).rows[0].handle;
    const p = (await db.query(`INSERT INTO operational.posts (account_id, room_id, body) VALUES ($1, 'father', 'synthetic') RETURNING id`, [his])).rows[0].id as string;
    const n = (await db.query(`INSERT INTO operational.staff_notices (account_id, kind, target_kind, target_ref, reason) VALUES ($1, 'removal', 'post', $2, 'synthetic') RETURNING id`, [his, p])).rows[0].id as string;
    const roads: [string, () => Promise<unknown>][] = [['a report on his post', () => reports.fileReport(mate, { kind: 'post', ref: p, roomId: 'father', reason: 'synthetic' })], ['a report on him', () => reports.fileReport(mate, { kind: 'member', ref: handle, reason: 'synthetic' })],
      ['his held post', () => holds.tellHeld(his, p)], ['his second look', async () => expect(await notices.askSecondLook(his, n, { answers: [] })).toEqual({ ok: true })]];
    for (const [road, go] of roads) {
      await again(his); await again(other); await db.query('UPDATE operational.moderator_alerts SET last_told_at = NULL'); await go();
      await vi.waitFor(async () => expect(await sent(other), road).toBe(true)); await new Promise((r) => setTimeout(r, 100)); expect(await sent(his), road).toBe(false);
    }
  });
  it('the line says nothing about what waits, and never takes the place of "someone is waiting for a person"', async () => {
    expect(alerts.LINE).not.toMatch(/report|post|held|room|man\b|brother|abuse|help|look|distress/i);
    const { generateVAPIDKeys } = await import('web-push'), k = generateVAPIDKeys(); Object.assign(process.env, { ALERT_SENDER: 'push', VAPID_PUBLIC_KEY: k.publicKey, VAPID_PRIVATE_KEY: k.privateKey, VAPID_SUBJECT: 'https://example.org' });
    const calls: any[] = []; vi.spyOn(globalThis, 'fetch').mockImplementation((async (_u: unknown, i: unknown) => { calls.push(i); return new Response(null, { status: 201 }); }) as never);
    await db.query(`DELETE FROM operational.moderator_alerts`); await ready(); await alerts.tellModerators('report', [], at(12)); process.env.ALERT_SENDER = 'fake';
    expect(calls).toHaveLength(1); expect(calls[0].headers.Topic).toBe('staff-queue');
  });
});
