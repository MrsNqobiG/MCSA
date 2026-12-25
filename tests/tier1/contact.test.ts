import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

/** F38 (ST-27): a note to the team is his alone, counts once, is answered once, and the read is in his own log. Real database. */
describe.skipIf(!process.env.PG_URL_OPERATIONAL || !process.env.PG_URL_OWNER)('Contact us (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), c: typeof import('../../src/lib/server/contact'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log'), owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); c = await import('../../src/lib/server/contact'); rights = await import('../../src/lib/server/rights'); log = await import('../../src/lib/server/access-log');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return () => owner.end();
  });
  const man = async () => {
    const r = (await id.signUp({ handle: 'ct_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return (await auth.getSession(r.sessionId))!.accountId;
  };
  const note = (words = 'The page froze ' + randomBytes(4).toString('hex')) => ({ ref: randomUUID(), topic: 'broken' as const, words });

  it('is kept encrypted, counts once when sent twice, and is seen by nobody else', async () => {
    const a = await man(), b = await man(), n = note();
    expect(await c.sendNote(a, n)).toEqual({ ok: true });
    expect(await c.sendNote(a, n)).toEqual({ ok: true });
    expect((await c.myNotes(a)).map((x) => [x.words, x.answer])).toEqual([[n.words, null]]);
    expect(await c.myNotes(b)).toEqual([]);
    const raw = (await owner.query('SELECT body_enc FROM operational.contact_notes WHERE account_id = $1', [a])).rows[0].body_enc as Buffer;
    expect(raw.toString('latin1')).not.toContain(n.words);
    expect(await c.deleteNote(b, { id: (await c.myNotes(a))[0].id })).toBe(false);
    expect(await c.deleteNote(b, { ref: n.ref })).toBe(false);
    expect(JSON.stringify((await rights.exportData(a)).whatYouWroteToTheTeam)).toContain(n.words);
  });

  it('F161: a note about walking with a man comes before older ones at the desk', async () => {
    const a = await man(), g = await man(), staff = await man(), n = { ref: randomUUID(), topic: 'grootman' as const, words: 'synthetic ' + randomBytes(4).toString('hex') };
    await c.sendNote(a, note()); await c.sendNote(g, n);
    const desk = await c.contactDesk({ accountId: staff, role: 'admin' });
    expect(desk.map((d) => d.words)).toContain(n.words); expect(desk.findIndex((d) => d.topic !== 'grootman')).toBeGreaterThan(desk.findIndex((d) => d.words === n.words));
  });

  it('two sent at the same moment never pass five waiting', async () => {
    const a = await man();
    const all = await Promise.all(Array.from({ length: 8 }, () => c.sendNote(a, note())));
    expect(all.filter((r) => r.ok)).toHaveLength(5);
  });

  it('an admin reads and answers it once; he is told, and sees who read it by role', async () => {
    const a = await man(), admin = await man(), n = note();
    await c.sendNote(a, n);
    const before = await c.contactWaiting();
    const [seen] = (await c.contactDesk({ accountId: admin, role: 'admin' })).filter((x) => x.words === n.words);
    expect((await log.accessLogFor(a)).map((l) => l.purpose)).toEqual(['read what you wrote to the team, to answer it']);
    expect((await Promise.all([c.answerNote(admin, seen.id, 'Fixed now.'), c.answerNote(admin, seen.id, 'Also fixed.')])).filter(Boolean)).toHaveLength(1);
    expect(await c.contactWaiting()).toBe(before - 1);
    expect((await c.myNotes(a))[0].answer).toMatch(/ixed/);
    await expect.poll(async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'contact'`, [a])).rows).toEqual([{ text: 'MCSA answered what you wrote to us.' }]);
    expect(await c.deleteNote(a, { ref: n.ref })).toBe(true);
    expect(await c.myNotes(a)).toEqual([]);
  });

  it('a man on his way out is not on the desk', async () => {
    const a = await man(), admin = await man(), n = note();
    await c.sendNote(a, n); await rights.requestDeletion(a);
    expect((await c.contactDesk({ accountId: admin, role: 'admin' })).map((x) => x.words)).not.toContain(n.words);
  });
});
