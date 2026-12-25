import { describe, it, expect, beforeAll } from 'vitest';
import { randomBytes } from 'node:crypto';

describe.skipIf(!process.env.PG_URL_OPERATIONAL)('Where he is signed in (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), m: typeof import('../../src/lib/server/my-sessions');
  beforeAll(async () => { id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); m = await import('../../src/lib/server/my-sessions'); });
  const man = async () => {
    const r = (await id.signUp({ handle: 'ms_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return { here: r.sessionId, me: (await auth.getSession(r.sessionId))!.accountId };
  };
  it('lists his own, without any key; signing out the others leaves this one and other men alone', async () => {
    const a = await man(), b = await man(), second = await auth.createSession(a.me), third = await auth.createSession(a.me);
    const list = await m.mySessions(a.me, a.here);
    expect(list.map((s) => s.here)).toEqual([true, false, false]);
    for (const key of [a.here, second, third, b.here]) expect(JSON.stringify(list)).not.toContain(key);
    expect(await m.signOutOthers(a.me, a.here)).toBe(2);
    expect(await auth.getSession(second)).toBeNull(); expect(await auth.getSession(third)).toBeNull();
    expect(await auth.getSession(a.here)).not.toBeNull(); expect(await auth.getSession(b.here)).not.toBeNull();
    expect(await m.signOutOthers(a.me, a.here)).toBe(0);
  });
});
