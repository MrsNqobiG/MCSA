import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

/** L1114 (ON-31): each code works once, only a hash is kept, and nothing says who used it or when. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER);
describe.skipIf(!HAVE_DB)('invites (Tier 1)', () => {
  let inv: typeof import('../../src/lib/server/invites'), id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth');
  let owner: pg.Client, admin: string;
  beforeAll(async () => {
    inv = await import('../../src/lib/server/invites'); id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    const r = (await id.signUp({ handle: 'inv_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    admin = (await auth.getSession(r.sessionId))!.accountId;
    return () => owner.end();
  });

  it('works once, even when many use it at the same moment', async () => {
    const [code] = (await inv.makeInvites(admin, randomUUID(), 'Conference attendees', 1))!;
    expect(code).toMatch(/^[2-9A-HJKMNP-Z]{5}-[2-9A-HJKMNP-Z]{5}$/);
    const plain = inv.plainCode(` ${code.toLowerCase()} `)!;
    expect(await inv.lookAtInvite(plain)).toBe('good');
    expect((await Promise.all(Array.from({ length: 6 }, () => inv.useInvite(plain)))).filter(Boolean)).toHaveLength(1);
    expect(await inv.lookAtInvite(plain)).toBe('used');
    expect(await inv.lookAtInvite('2345678923')).toBe('unknown');
  });

  it('keeps no code in the clear, and nothing about who used it or when', async () => {
    const [code] = (await inv.makeInvites(admin, randomUUID(), 'Podcast', 1))!, plain = inv.plainCode(code)!;
    const row = async () => (await owner.query("SELECT to_jsonb(i) AS r FROM operational.invites i WHERE label = 'Podcast' ORDER BY captured_at DESC LIMIT 1")).rows[0].r;
    const before = await row(); await inv.useInvite(plain); const after = await row();
    expect(JSON.stringify(before)).not.toContain(plain);
    expect({ ...after, used: false }).toEqual(before); // only the one flag changed
  });

  it('the same page sent twice makes one set, and the unused ones can be taken back', async () => {
    const batch = randomUUID(), codes = (await inv.makeInvites(admin, batch, 'CPUT', 3))!;
    expect(await inv.makeInvites(admin, batch, 'CPUT', 3)).toBeNull();
    await inv.useInvite(inv.plainCode(codes[0]!)!);
    expect((await inv.inviteBatches()).find((b) => b.batch === batch)).toMatchObject({ label: 'CPUT', left: 2, used: 1 });
    expect(await inv.cancelInvites(admin, batch)).toBe(2);
    expect(await inv.lookAtInvite(inv.plainCode(codes[1]!)!)).toBe('unknown');
    expect(await inv.lookAtInvite(inv.plainCode(codes[0]!)!)).toBe('used');
  });

  it('what is not a code is never looked up', () => {
    for (const x of ['', 'ABCDE', 'ABCDE-2345O', 'ABCDE-23456-7', "'; DROP TABLE x"]) expect(inv.plainCode(x)).toBeNull();
  });
});
