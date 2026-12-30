import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F246 (PR-39) — a professional's live talk becomes an event only through an admin, and never outlives his being here. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 pro-talks SKIPPED: databases not configured. Not closable on a skip.');
describe.skipIf(!HAVE_DB)('live talks by professionals (Tier 1)', () => {
  let T: typeof import('../../src/lib/server/pro-talks'), E: typeof import('../../src/lib/server/events'), N: typeof import('../../src/lib/server/notifications'), db: pg.Client; type Me = { accountId: string; role: string; h: string }; let a: Me, b: Me, boss: Me, man: Me; const JOIN = 'https://example.org/talk', DAY = 86_400_000;
  const make = async (role: string): Promise<Me> => { const h = `pt_${randomBytes(4).toString('hex')}`; return { h, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  const talk = (x = {}) => ({ title: `Talk ${randomBytes(4).toString('hex').replace(/\d/g, (d) => 'ghijklmnop'[Number(d)])}` /* letters only: many digits read as a phone number, which is refused */, about: 'A made-up talk for a test.', from: new Date(Date.now() + 3 * DAY), minutes: 45, kind: 'audio' as const, wordsPlan: 'A written copy the same day', questions: true, mayRecord: false, ...x });
  const offer = async (who = a) => { const t = talk(); expect(await T.propose(who, t)).toEqual({ ok: true }); return (await T.myTalks(who)).find((x) => x.title === t.title)!; };
  const planned = async (who = a) => { const t = await offer(who), r = await T.schedule(boss, t.id, new Date(t.from), JOIN); if (!r.ok) throw new Error(r.reason); return { ...t, event: r.event }; };
  const told = async (id: string, why: string) => (await N.listNotifications(id)).filter((n) => n.why === why);
  beforeAll(async () => { [T, E, N] = [await import('../../src/lib/server/pro-talks'), await import('../../src/lib/server/events'), await import('../../src/lib/server/notifications')]; db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b, boss, man] = [await make('expert'), await make('expert'), await make('admin'), await make('member')]; return () => db.end(); });

  it('men see it only after an admin gave it a time and a link; the professional is told; two admins make one event', async () => {
    const t = await offer(), mine = async () => (await E.nextEvents(null, null, 'talk')).filter((e) => e.title === t.title); expect(await mine()).toEqual([]); const at = new Date(Date.now() + 5 * DAY);
    const both = await Promise.all([T.schedule(boss, t.id, at, JOIN), T.schedule(boss, t.id, at, JOIN)]); expect(both.filter((r) => r.ok)).toHaveLength(1);
    expect(await mine()).toEqual([expect.objectContaining({ host: a.h, tickets: JOIN, from: at.toISOString(), to: new Date(at.getTime() + 45 * 60_000).toISOString(), place: null })]); expect((await T.myTalks(a)).find((x) => x.id === t.id)).toMatchObject({ state: 'scheduled', from: at.toISOString() }); await expect.poll(async () => (await told(a.accountId, 'talk')).length).toBe(1);
  });
  it('F264: the event says if he may be recorded, if men may ask, and how a man who cannot hear follows it; no way to reach him in words men read', async () => {
    for (const mayRecord of [true, false]) { const t = talk({ mayRecord, questions: !mayRecord, wordsPlan: 'Captions while he talks.' }); await T.propose(a, t); const r = await T.schedule(boss, (await T.myTalks(a)).find((x) => x.title === t.title)!.id, t.from, JOIN); if (!r.ok) throw 0; expect((await E.oneEvent(null, r.event))!.talk).toEqual({ recorded: mayRecord, questions: !mayRecord, wordsPlan: 'Captions while he talks.' }); }
    expect(await T.propose(a, talk({ wordsPlan: 'Ask me on WhatsApp.' }))).toEqual({ ok: false, reason: 'leads_out' }); const p = await planned(); expect(await T.withdraw(a, p.id, 'Moved to www.example.org')).toEqual({ ok: false, reason: 'leads_out' }); expect((await E.oneEvent(null, p.event))!.off).toBeNull();
  });
  it('sent back with a note, and taken back before it has a time', async () => {
    const t = await offer(); expect(await T.sendBack(boss, t.id, ' ')).toEqual({ ok: false, reason: 'no_note' }); expect(await T.sendBack(boss, t.id, 'Pick an evening.')).toEqual({ ok: true }); expect((await T.myTalks(a)).find((x) => x.id === t.id)).toMatchObject({ state: 'returned', note: 'Pick an evening.' });
    expect(await T.schedule(boss, t.id, new Date(t.from), JOIN)).toEqual({ ok: false, reason: 'gone' }); expect(await T.withdraw(b, t.id, 'Not mine')).toEqual({ ok: false, reason: 'gone' }); expect(await T.withdraw(a, t.id, '')).toEqual({ ok: true, off: false }); expect((await T.myTalks(a)).some((x) => x.id === t.id)).toBe(false);
  });
  it('he calls it off: only his own, with a reason, and the men who said they were coming are told', async () => {
    const t = await planned(); expect(await E.setComing(man.accountId, t.event, true)).toBe(true); expect(await T.withdraw(b, t.id, 'Not mine')).toEqual({ ok: false, reason: 'gone' }); expect(await T.withdraw(a, t.id, '')).toEqual({ ok: false, reason: 'no_note' });
    expect(await T.withdraw(a, t.id, 'I am ill.')).toEqual({ ok: true, off: true }); expect((await E.oneEvent(null, t.event))!.off).toBe('I am ill.'); expect((await T.myTalks(a)).find((x) => x.id === t.id)).toMatchObject({ state: 'off', note: 'I am ill.' }); await expect.poll(async () => (await told(man.accountId, 'eventOff')).length).toBe(1);
  });
  it('he is no longer a checked professional, or leaves: called off, the men told, and his name goes with his account', async () => {
    const c = await make('expert'), t = await planned(c), other = await planned(b), m2 = await make('member'); await E.setComing(m2.accountId, t.event, true); await T.callOffLostTalks(); expect((await E.oneEvent(null, t.event))!.off).toBeNull();
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [c.accountId]); expect(await T.callOffLostTalks()).toBeGreaterThan(0); expect((await E.oneEvent(null, t.event))!.off).toContain('hold this talk'); expect((await E.oneEvent(null, other.event))!.off).toBeNull(); await expect.poll(async () => (await told(m2.accountId, 'eventOff')).length).toBe(1);
    await db.query('DELETE FROM operational.accounts WHERE id = $1', [c.accountId]); expect(await E.oneEvent(null, t.event)).toBeNull();
  });
  it('refused: a way to reach him, a time gone by, a sixth one waiting; an unchecked man\'s offer can\'t be planned', async () => {
    const c = await make('expert'); expect(await T.propose(c, talk({ about: 'Find me on WhatsApp for more.' }))).toEqual({ ok: false, reason: 'leads_out' }); expect(await T.propose(c, talk({ from: new Date(Date.now() - 1) }))).toEqual({ ok: false, reason: 'past' });
    const t = await offer(c); for (let i = 1; i < T.MOST_WAITING; i++) await offer(c); expect(await T.propose(c, talk())).toEqual({ ok: false, reason: 'too_many' }); expect(await T.schedule(boss, t.id, new Date(Date.now() - 1), JOIN)).toEqual({ ok: false, reason: 'past' });
    await db.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [c.accountId]); expect((await T.talksToPlan(boss)).some((x) => x.id === t.id)).toBe(false); expect(await T.schedule(boss, t.id, new Date(t.from), JOIN)).toEqual({ ok: false, reason: 'gone' });
  });
  it('his download holds them, and each part is only for its own role', async () => {
    const { exportData } = await import('../../src/lib/server/rights'); expect(((await exportData(a.accountId)) as { liveTalksYouProposed: unknown[] }).liveTalksYouProposed.length).toBeGreaterThan(0);
    for (const f of [T.myTalks(man), T.propose(boss, talk()), T.withdraw(man, a.accountId, 'x'), T.talksToPlan(a), T.schedule(a, a.accountId, new Date(), JOIN), T.sendBack(a, a.accountId, 'x')]) await expect(f).rejects.toThrow('forbidden');
  });
});
