import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** F200 (MD-10): a moderator asks, ONE admin agrees (never the one who asked), another admin answers the second look. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 bans SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('F200: bans', () => {
  let b: typeof import('../../src/lib/server/bans'), auth: typeof import('../../src/lib/server/auth'), n: typeof import('../../src/lib/server/notifications'), owner: pg.Pool;
  const one = async (role = 'member') => { const handle = 'bn_' + randomBytes(5).toString('hex'), id = (await owner.query('INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, $3) RETURNING id', [handle, role, 'x'])).rows[0].id as string; return { accountId: id, role, handle }; };
  const ASK = { rule: 'wrong_room', toHim: 'synthetic line to him', note: 'synthetic staff note' };
  const idOf = async (man: string) => (await owner.query('SELECT id FROM operational.bans WHERE account_id = $1 ORDER BY asked_at DESC LIMIT 1', [man])).rows[0].id as string;
  const banned = async (mod: Awaited<ReturnType<typeof one>>, admin: Awaited<ReturnType<typeof one>>) => { const man = await one(); expect(await b.askBan(mod, man.accountId, ASK)).toEqual({ ok: true }); const id = await idOf(man.accountId); expect(await b.decideBan(admin, id, true, '')).toEqual({ ok: true }); return { man, id }; };
  const whys = async (id: string) => (await n.listNotifications(id)).map((x) => x.why);
  beforeAll(async () => {
    [b, auth, n] = await Promise.all([import('../../src/lib/server/bans'), import('../../src/lib/server/auth'), import('../../src/lib/server/notifications')]);
    owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 2 });
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'bn\\_%'`); await owner.end(); };
  });

  it('asking changes nothing for him; one admin who did not ask agrees, and he is out everywhere and told', async () => {
    const [mod, admin, asker, man] = [await one('moderator'), await one('admin'), await one('admin'), await one()], sid = await auth.createSession(man.accountId);
    expect(await b.askBan(man, mod.accountId, ASK)).toEqual({ ok: false, reason: 'forbidden' });
    expect(await b.askBan({ ...man, role: 'moderator' }, admin.accountId, ASK)).toEqual({ ok: false, reason: 'forbidden' }); // his role ended while the page was open
    expect(await b.askBan(asker, man.accountId, ASK)).toEqual({ ok: true }); const id = await idOf(man.accountId);
    expect(await b.askBan(mod, man.accountId, ASK)).toEqual({ ok: false, reason: 'already' });
    expect([await b.bannedNow(man.accountId), await b.myBans(man.accountId), (await auth.getSession(sid))?.accountId]).toEqual([false, [], man.accountId]);
    expect(await b.decideBan(mod, id, true, '')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await b.decideBan(asker, id, true, '')).toEqual({ ok: false, reason: 'own' });
    await expect(owner.query(`UPDATE operational.bans SET outcome = 'agreed', decided_at = now(), decided_by = asked_by WHERE id = $1`, [id])).rejects.toThrow(/check/); // the database refuses it too
    expect(await b.decideBan(admin, id, true, '')).toEqual({ ok: true });
    expect([await b.bannedNow(man.accountId), await auth.getSession(sid)]).toEqual([true, null]);
    expect(await b.decideBan(admin, id, false, 'late')).toEqual({ ok: false, reason: 'gone' });
    const mine = await b.myBans(man.accountId); expect(mine).toEqual([{ holds: true, since: expect.any(String), until: null, reason: 'It did not fit what this room is for.', toHim: ASK.toHim, asked: null, answer: null, over: null }]);
    const copy = JSON.stringify((await (await import('../../src/lib/server/rights')).exportData(man.accountId)).bans);
    expect(copy).toContain(ASK.toHim); for (const never of [ASK.note, admin.handle, asker.handle]) expect(copy + JSON.stringify(mine)).not.toContain(never);
    await expect.poll(() => whys(man.accountId)).toContain('ban'); await expect.poll(() => whys(asker.accountId)).toContain('banDecided');
    expect((await owner.query(`SELECT event_type FROM audit.log WHERE meta->>'ban' = $1 ORDER BY id`, [id])).rows.map((r) => r.event_type)).toEqual(['ban.asked', 'ban.agreed']);
  });

  it('never staff, never himself, never without a rule, a note, and a line for "another rule"', async () => {
    const [mod, other, man] = [await one('moderator'), await one('moderator'), await one()];
    expect(await b.askBan(mod, other.accountId, ASK)).toEqual({ ok: false, reason: 'staff' });
    expect(await b.askBan(mod, mod.accountId, ASK)).toEqual({ ok: false, reason: 'own' });
    expect(await b.askBan(mod, randomUUID(), ASK)).toEqual({ ok: false, reason: 'not_found' });
    for (const bad of [{ ...ASK, rule: 'nope' }, { ...ASK, note: ' ' }, { ...ASK, note: 'x'.repeat(301) }, { ...ASK, toHim: 'x'.repeat(301) }, { rule: 'other', note: 'x' }]) expect(await b.askBan(mod, man.accountId, bad)).toEqual({ ok: false, reason: 'bad_request' });
    expect(await b.askBan(mod, man.accountId, ASK)).toEqual({ ok: true });
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [man.accountId]); // he became staff while it waited
    expect(await b.decideBan(await one('admin'), await idOf(man.accountId), true, '')).toEqual({ ok: false, reason: 'staff' });
  });

  it('refused or taken back: he is never told, and it can be asked again', async () => {
    const [mod, admin, man] = [await one('moderator'), await one('admin'), await one()];
    await b.askBan(mod, man.accountId, ASK); let id = await idOf(man.accountId);
    expect(await b.decideBan(admin, id, false, ' ')).toEqual({ ok: false, reason: 'bad_request' });
    expect(await b.decideBan(admin, id, false, 'a pause is enough')).toEqual({ ok: true });
    await b.askBan(mod, man.accountId, ASK); id = await idOf(man.accountId);
    expect(await b.withdrawBan(admin, id)).toEqual({ ok: false, reason: 'gone' }); expect(await b.withdrawBan(mod, id)).toEqual({ ok: true });
    expect([await b.bannedNow(man.accountId), await b.myBans(man.accountId), await whys(man.accountId)]).toEqual([false, [], []]);
    expect(await b.askBan(mod, man.accountId, ASK)).toEqual({ ok: true });
  });

  it('the second look: once, his words encrypted, answered only by an admin who neither asked nor agreed', async () => {
    const [mod, admin, second] = [await one('moderator'), await one('admin'), await one('admin')], { man, id } = await banned(mod, admin), words = 'synthetic: that was not me';
    expect(await b.askBanLook(man.accountId, ' ')).toEqual({ ok: false, reason: 'bad_request' });
    expect(await b.answerBanLook(second, id, 'lifted', 'x')).toEqual({ ok: false, reason: 'gone' }); // he has not asked
    expect(await b.askBanLook(man.accountId, words)).toEqual({ ok: true }); expect(await b.askBanLook(man.accountId, words)).toEqual({ ok: false, reason: 'gone' });
    expect((await owner.query('SELECT look_enc FROM operational.bans WHERE id = $1', [id])).rows[0].look_enc.toString('latin1')).not.toContain('synthetic');
    const seen = async (x: Parameters<typeof b.bansFor>[0]) => (await b.bansFor(x)).find((r) => r.id === id)?.look;
    expect(await seen(second)).toMatchObject({ words, mayAnswer: true }); expect(await seen(admin)).toMatchObject({ mayAnswer: false }); expect(await seen(mod)).toMatchObject({ words: null, mayAnswer: false });
    expect(await b.answerBanLook(admin, id, 'stays', 'x')).toEqual({ ok: false, reason: 'own' }); expect(await b.answerBanLook(mod, id, 'lifted', 'x')).toEqual({ ok: false, reason: 'forbidden' });
    expect(await b.answerBanLook(second, id, 'lifted', 'synthetic: wrong man')).toEqual({ ok: true });
    expect(await b.bannedNow(man.accountId)).toBe(false);
    expect((await b.myBans(man.accountId))[0]).toMatchObject({ holds: false, asked: { words }, answer: { outcome: 'lifted', reason: 'synthetic: wrong man' }, over: expect.any(String) });
    const stays = await banned(mod, admin); await b.askBanLook(stays.man.accountId, words); await b.answerBanLook(second, stays.id, 'stays', 'no'); expect(await b.bannedNow(stays.man.accountId)).toBe(true);
    expect(await b.liftBan(mod, stays.id)).toEqual({ ok: false, reason: 'forbidden' }); expect(await b.liftBan(admin, stays.id)).toEqual({ ok: true }); expect(await b.bannedNow(stays.man.accountId)).toBe(false);
  });

  it('two admins at one moment: one decision; a moderator sees only the ones he asked for', async () => {
    const [mod, other, a1, a2, man] = [await one('moderator'), await one('moderator'), await one('admin'), await one('admin'), await one()];
    await b.askBan(mod, man.accountId, ASK); const id = await idOf(man.accountId);
    const r = await Promise.all([b.decideBan(a1, id, true, ''), b.decideBan(a2, id, false, 'no')]); expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect((await b.bansFor(mod)).map((x) => x.id)).toContain(id); expect((await b.bansFor(other)).map((x) => x.id)).not.toContain(id); await expect(b.bansFor(man)).rejects.toThrow('forbidden');
  });

  it('what stays open to him: help, his care, his data and leaving; everything else is closed, a page nobody has thought of yet too', () => {
    const open = (p: string) => b.openToBanned(new URL('https://x.test' + p));
    for (const p of ['/help', '/help/numbers', '/help/__data.json', '/?screen=help', '/?screen=triage', '/?screen=privacy', '/api/crisis/tickets', '/api/consent', '/api/me/export', '/api/me/delete', '/api/auth/signout', '/banned', '/care', '/safety-plan', '/bookings', '/privacy/access', '/settings/contact', '/numbers', '/transparency', '/indicators', '/goodbye', '/_app/immutable/x.js', '/service-worker.js', '/manifest.webmanifest']) expect(open(p), p).toBe(true);
    for (const p of ['/', '/?screen=home', '/__data.json', '/?screen=room', '/firesides', '/wins', '/crews/x', '/grootman', '/events', '/messages/x', '/cosign', '/better-man/plans/cosign/sent', '/something-new', '/api/posts', '/api/feed', '/api/dm/x', '/api/something-new', '/api/helpful', '/helpful', '/api/rooms/x.js/posts', '/crews/x.js', '/api//posts', '/%61pi/posts']) expect(open(p), p).toBe(false);
  });
});
