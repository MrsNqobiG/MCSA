import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/net.v0.json';

/** His Net (N15 to N18, HP-16 to HP-18) — Tier 1, real database, synthetic words only. */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]);
if (!HAVE_DB) console.error('TIER-1 net SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('his Net', () => {
  let net: typeof import('../../src/lib/server/net'), dm: typeof import('../../src/lib/server/dm'), id: typeof import('../../src/lib/server/identity');
  let op: pg.Pool, au: pg.Pool, cl: pg.Pool;
  type Who = { id: string; handle: string };
  const c = cfg as { on: boolean; invitesPerDay: number | null; callsPerDay: number | null; alertsPerMemberPerWeek: number | null };
  const LINE = 'synthetic line for my net';
  const man = async (): Promise<Who> => {
    const handle = 'N_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const join = async (o: Who, m: Who) => { expect(await net.invite(o.id, m.handle)).toEqual({ ok: true }); expect(await net.answer(m.id, o.handle, true)).toBe(true); };
  const lines = async (m: Who) => (await op.query(`SELECT text, why, ref FROM operational.notifications WHERE account_id = $1 AND why LIKE 'net%'`, [m.id])).rows;
  const call = (o: Who, line = '', ref = randomUUID()) => net.callNet(o.id, line, ref);

  beforeAll(async () => {
    // the real limits, not the test-only x10 (as signin-step.test.ts)
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    [net, dm, id] = await Promise.all([import('../../src/lib/server/net'), import('../../src/lib/server/dm'), import('../../src/lib/server/identity')]);
    [op, au, cl] = ['OPERATIONAL', 'AUDIT', 'CLINICAL'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
  });
  beforeEach(() => Object.assign(c, { on: true, invitesPerDay: 20, callsPerDay: 5, alertsPerMemberPerWeek: 5 }));
  afterAll(async () => { Object.assign(c, { on: false, invitesPerDay: 5, callsPerDay: 3, alertsPerMemberPerWeek: 10 }); await Promise.all([op, au, cl].map((p) => p?.end())); });

  it('F308: names that are not in MCSA are counted, so he can not go on trying names to learn who is here', async () => {
    const { actions } = await import('../../src/routes/net/invite/+page.server'), me = await man(), him = await man();
    const ask = async (handle: string): Promise<any> => { const body = new FormData(); body.set('handle', handle);
      try { return await (actions.default as any)({ locals: { session: { accountId: me.id, handle: me.handle, role: 'member' } }, request: new Request('http://x', { method: 'POST', body }) }); } catch (e: any) { return { status: e.status }; } };
    const no = () => ask('nobody_' + randomBytes(5).toString('hex'));
    for (let i = 0; i < 19; i++) expect(await no()).toMatchObject({ status: 409 });
    expect((await ask(him.handle)).status, 'a name that is here is asked, and does not count').toBe(303);
    expect(await no()).toMatchObject({ status: 409 });
    for (const h of ['nobody_' + randomBytes(5).toString('hex'), (await man()).handle]) expect(await ask(h)).toMatchObject({ status: 429, data: { handle: h, message: "Not sent. You've tried too many names we can't find. Try again in an hour." } });
  });

  it('ships closed; one missing limit keeps it closed, and then nothing is written', async () => {
    expect(JSON.parse(fs.readFileSync('config/net.v0.json', 'utf8'))).toMatchObject({ on: false, invitesPerDay: 5, callsPerDay: 3, alertsPerMemberPerWeek: 10 }); // operator, 25 Dec
    const a = await man(), b = await man();
    for (const off of [{ on: false }, { on: true, callsPerDay: null }, { on: true, callsPerDay: 5, invitesPerDay: null }, { on: true, invitesPerDay: 20, alertsPerMemberPerWeek: null }]) {
      Object.assign(c, off);
      expect(net.netOpen()).toBe(false);
      expect(await net.invite(a.id, b.handle)).toEqual({ ok: false, reason: 'closed' });
      expect(await call(a)).toEqual({ ok: false, reason: 'closed' });
    }
    expect((await op.query('SELECT 1 FROM operational.net_members WHERE owner_id = $1', [a.id])).rowCount).toBe(0);
  });

  describe('who is in it', () => {
    it('nobody is in before he says yes; then he is, and he can see whose Net it is', async () => {
      const a = await man(), b = await man();
      await net.invite(a.id, b.handle);
      expect(await net.mine(a.id)).toMatchObject({ members: [{ handle: b.handle, state: 'not_yet' }], asks: [], nets: [] });
      expect(await net.mine(b.id)).toMatchObject({ members: [], asks: [{ handle: a.handle }], nets: [] });
      expect(await net.answer(b.id, a.handle, true)).toBe(true);
      expect(await net.mine(a.id)).toMatchObject({ members: [{ handle: b.handle, state: 'in' }] });
      expect(await net.mine(b.id)).toMatchObject({ asks: [], nets: [{ handle: a.handle }] });
    });
    it('a no reads as "not yet" to the man who asked, and he is never asked again', async () => {
      const a = await man(), b = await man();
      await net.invite(a.id, b.handle);
      const before = await net.mine(a.id);
      expect(await net.answer(b.id, a.handle, false)).toBe(true);
      expect(await net.mine(a.id)).toEqual(before);
      expect(await net.remove(a.id, b.handle)).toBe(true);
      expect((await net.mine(a.id)).members).toEqual([]);
      expect(await net.invite(a.id, b.handle)).toEqual({ ok: true });
      expect((await net.mine(a.id)).members).toMatchObject([{ handle: b.handle, state: 'not_yet' }]);
      expect((await net.mine(b.id)).asks).toEqual([]);
      expect(await lines(b)).toHaveLength(1); // the first ask only
    });
    it('blocked either way, staff, himself or no such man: one same answer', async () => {
      const a = await man(), b = await man(), d = await man(), staff = await man();
      await dm.setBlock(a.id, b.handle, true); await dm.setBlock(d.id, a.handle, true);
      await op.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [staff.id]);
      for (const h of [b.handle, d.handle, staff.handle, a.handle, 'nobody_' + randomBytes(3).toString('hex')]) expect(await net.invite(a.id, h), h).toEqual({ ok: false, reason: 'not_found' });
    });
    it('never more than five, also when seven are asked at once; and a limit a day', async () => {
      const a = await man(), them = await Promise.all(Array.from({ length: 7 }, man));
      const r = await Promise.all(them.map((m) => net.invite(a.id, m.handle)));
      expect(r.filter((x) => x.ok)).toHaveLength(5);
      expect(r.filter((x) => !x.ok).every((x) => !x.ok && x.reason === 'full')).toBe(true);
      c.invitesPerDay = 1;
      const o = await man(), [x, y] = [await man(), await man()];
      await net.invite(o.id, x.handle);
      expect(await net.invite(o.id, y.handle)).toEqual({ ok: false, reason: 'limit' });
      await net.remove(o.id, x.handle); // taking one back does not buy another
      expect(await net.invite(o.id, y.handle)).toEqual({ ok: false, reason: 'limit' });
    });
    it('either side ends it, in silence; a block ends it both ways, and an unblock does not bring it back', async () => {
      const a = await man(), b = await man();
      await join(a, b); const n = (await lines(a)).length;
      expect(await net.leave(b.id, a.handle)).toBe(true);
      expect((await net.mine(a.id)).members).toEqual([]);
      expect(await lines(a)).toHaveLength(n);
      const d = await man(), e = await man();
      await join(d, e); await join(e, d);
      await dm.setBlock(d.id, e.handle, true); await dm.setBlock(d.id, e.handle, false);
      for (const w of [d, e]) expect(await net.mine(w.id)).toMatchObject({ members: [], nets: [] });
    });
    it('blocking and unblocking wipes neither his "no" nor the day\'s limit (review finding 5)', async () => {
      const a = await man(), b = await man(), c = await man();
      expect(await net.invite(a.id, b.handle)).toEqual({ ok: true }); expect(await net.answer(b.id, a.handle, false)).toBe(true);
      expect(await net.invite(a.id, c.handle)).toEqual({ ok: true });
      const askedToday = async () => (await op.query(`SELECT count(*)::int n FROM operational.net_members WHERE owner_id = $1 AND asked_at > now() - interval '1 day'`, [a.id])).rows[0].n;
      for (const x of [b, c]) { await dm.setBlock(a.id, x.handle, true); await dm.setBlock(a.id, x.handle, false); }
      expect(await askedToday()).toBe(2);
      expect((await net.mine(a.id)).members).toEqual([]);
      const before = (await lines(b)).length;
      await net.invite(a.id, b.handle); await net.invite(a.id, c.handle);
      expect(await lines(b), 'the man who said no is not asked again').toHaveLength(before);
      expect(await net.answer(b.id, a.handle, true), 'and there is nothing for him to answer').toBe(false);
      expect((await lines(c)).filter((l) => l.why === 'net_ask')).toHaveLength(1);
    });
    it('a yes opens direct messages between the two, once, and leaving does not take the conversation away', async () => {
      const a = await man(), b = await man();
      const acc = (await dm.account('handle', b.handle))!;
      await op.query('INSERT INTO operational.net_members (owner_id, member_id) VALUES ($1, $2)', [a.id, b.id]);
      expect(await dm.metKind(a.id, b.id)).toBeNull(); // an ask opens nothing
      await net.answer(b.id, a.handle, true);
      expect(await dm.metKind(a.id, b.id)).toBe('net'); expect(await dm.metKind(b.id, a.id)).toBe('net');
      // LOCKED: messages are earned first. A yes takes away the "Can we talk?" step and nothing else
      expect(await dm.openTo(a.id, acc)).toEqual({ ok: false, reason: 'locked' });
    });
    it('two men in one man\'s Net are not told of each other', async () => {
      const a = await man(), b = await man(), d = await man();
      await join(a, b); await join(a, d);
      expect(JSON.stringify(await net.mine(b.id))).not.toContain(d.handle);
      expect(await dm.metKind(b.id, d.id)).toBeNull();
    });
  });

  describe('calling it', () => {
    it('reaches those who said yes and nobody else; the notice never says from whom or why', async () => {
      const a = await man(), b = await man(), asked = await man(), out = await man();
      await join(a, b); await net.invite(a.id, asked.handle);
      const r = await call(a, LINE);
      expect(r).toMatchObject({ ok: true, to: 1 });
      const got = (await lines(b)).filter((l) => l.why === 'net_call');
      expect(got).toHaveLength(1);
      expect(got[0].text).not.toMatch(new RegExp(`${a.handle}|synthetic|help|safe|crisis|support`, 'i'));
      const callId = got[0].ref as string;
      expect(await net.incoming(b.id, callId)).toMatchObject({ from: a.handle, line: LINE });
      for (const w of [asked, out, a]) expect(await net.incoming(w.id, callId)).toBeNull();
      expect((await lines(asked)).filter((l) => l.why === 'net_call')).toEqual([]);
    });
    it('an empty Net sends nothing and says so', async () => {
      const a = await man(); await net.invite(a.id, (await man()).handle);
      expect(await call(a, LINE)).toEqual({ ok: false, reason: 'empty' });
      expect((await op.query('SELECT 1 FROM operational.net_calls WHERE owner_id = $1', [a.id])).rowCount).toBe(0);
    });
    it('pressed twice is one call; the limits hold, and a man past his week\'s limit is not counted as reached', async () => {
      const a = await man(), b = await man(), ref = randomUUID();
      await join(a, b);
      const [x, y] = await Promise.all([call(a, LINE, ref), call(a, LINE, ref)]);
      expect(x).toEqual(y);
      expect((await lines(b)).filter((l) => l.why === 'net_call')).toHaveLength(1);
      c.alertsPerMemberPerWeek = 1;
      expect(await call(a)).toEqual({ ok: false, reason: 'nobody_now' });
      c.alertsPerMemberPerWeek = 5; c.callsPerDay = 1;
      expect(await call(a)).toEqual({ ok: false, reason: 'limit' });
    });
    it('his line is sealed, in no log, and not in the clinical store; nothing about a check-in or a request goes with it', async () => {
      const a = await man(), b = await man();
      await join(a, b); await call(a, LINE);
      const row = (await op.query('SELECT * FROM operational.net_calls WHERE owner_id = $1', [a.id])).rows[0];
      expect(Buffer.from(row.line_enc).toString('utf8')).not.toContain(LINE);
      expect((await au.query(`SELECT 1 FROM audit.log WHERE meta::text LIKE $1`, [`%${LINE}%`])).rowCount).toBe(0);
      expect((await cl.query('SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1', [a.id])).rowCount).toBe(0);
      expect(fs.readFileSync('src/lib/server/net.ts', 'utf8')).not.toMatch(/'clinical'|checkins|crisis_tickets|lexicon/);
    });
    it('"I can\'t right now" is private; when either leaves, the card is gone', async () => {
      const a = await man(), b = await man();
      await join(a, b); await call(a, LINE);
      const callId = (await lines(b)).find((l) => l.why === 'net_call').ref;
      const seen = JSON.stringify(await net.callPage(a.id)), told = await lines(a);
      await net.stepBack(b.id, callId);
      expect(JSON.stringify(await net.callPage(a.id))).toBe(seen);
      expect(await lines(a)).toEqual(told);
      await net.remove(a.id, b.handle);
      expect(await net.incoming(b.id, callId)).toBeNull();
    });
    it('"Did that help?" comes the next day, once, and only for him', async () => {
      const a = await man(), b = await man();
      await join(a, b); await call(a);
      expect((await net.callPage(a.id)).ask).toBeNull();
      await op.query(`UPDATE operational.net_calls SET at = at - interval '1 day' WHERE owner_id = $1`, [a.id]);
      const { ask } = await net.callPage(a.id);
      expect(ask).toBeTruthy();
      expect(await net.didHelp(b.id, ask!, 'yes')).toBe(false);
      expect(await net.didHelp(a.id, ask!, 'a_bit')).toBe(true);
      expect((await net.callPage(a.id)).ask).toBeNull();
    });
  });

  it('his download lists what he took back and what he said no to, and never tells the other man of the no (review finding 10)', async () => {
    const a = await man(), b = await man(), c = await man();
    await net.invite(a.id, b.handle); await net.invite(a.id, c.handle);
    await net.answer(b.id, a.handle, false); expect(await net.remove(a.id, c.handle)).toBe(true);
    const mine = await net.netExport(a.id), his = await net.netExport(b.id);
    expect(mine.youTookBack).toEqual([{ handle: c.handle, askedAt: expect.any(Date) }]);
    expect(mine.youSaidNo).toEqual([]);
    expect(his.youSaidNo).toEqual([{ handle: a.handle, askedAt: expect.any(Date), answeredAt: expect.any(Date) }]);
    expect(JSON.stringify(mine)).not.toMatch(/"no"|said_no|declined/);
  });
  it('a block, either way, never shows in a download as "you took back", and asking and answering still work after it', async () => {
    const a = await man(), b = await man(), c = await man(), back = async () => (await net.netExport(a.id)).youTookBack.map((x) => x.handle);
    await net.invite(a.id, b.handle); await net.invite(a.id, c.handle);
    await dm.setBlock(b.id, a.handle, true); await dm.setBlock(a.id, c.handle, true);
    expect(await back(), 'B blocked him, he blocked C: he took nothing back').toEqual([]);
    await dm.setBlock(b.id, a.handle, false); await dm.setBlock(a.id, c.handle, false);
    expect(await back()).toEqual([]);
    expect(await net.invite(a.id, b.handle)).toEqual({ ok: true });
    expect(await net.remove(a.id, b.handle)).toBe(true); expect(await back()).toEqual([b.handle]);
    await dm.setBlock(b.id, a.handle, true); await dm.setBlock(b.id, a.handle, false); expect(await back(), 'this one he did take back').toEqual([b.handle]);
    expect(await net.invite(a.id, b.handle)).toEqual({ ok: true }); expect(await back(), 'asked again').toEqual([]);
    expect(await net.answer(b.id, a.handle, true)).toBe(true);
    expect((await net.mine(a.id)).members).toEqual([{ handle: b.handle, state: 'in' }]);
  });
  it('is in his download, and goes with his account', async () => {
    const a = await man(), b = await man();
    await join(a, b); await call(a, LINE);
    const mine = JSON.stringify(await net.netExport(a.id)), his = JSON.stringify(await net.netExport(b.id));
    expect(mine).toContain(LINE); expect(mine).toContain(b.handle);
    expect(his).toContain(a.handle); expect(his, 'the other man\'s words are not his').not.toContain(LINE);
    expect(fs.readFileSync('src/lib/server/rights.ts', 'utf8')).toContain('netExport(accountId)');
    const fks = (await op.query(`SELECT count(*)::int AS n FROM pg_constraint WHERE contype = 'f' AND confdeltype = 'c' AND confrelid = 'operational.accounts'::regclass AND conrelid IN ('operational.net_members'::regclass, 'operational.net_calls'::regclass, 'operational.net_call_to'::regclass)`)).rows[0].n;
    expect(fks).toBe(4);
  });
});
