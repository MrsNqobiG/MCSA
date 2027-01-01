// F12 (N116, N117, BM-07, BM-08): a brother from his crew backs a Plan. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 cosign SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)('F12: a brother backs a Plan', async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await owner.connect();
  const crews: string[] = [];
  afterAll(async () => { for (const k of crews) await owner.query(`DELETE FROM operational.rooms WHERE id = $1`, [k]); await owner.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const s = await import('../../src/lib/server/plan-backers');
  const make = async () => {
    const handle = 'cb_' + randomBytes(5).toString('hex');
    const r = await signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return { id: r.accountId, handle };
  };
  let line: Promise<unknown> = Promise.resolve();
  const man = () => { const next = line.then(make); line = next; return next; }; // one at a time: five password hashes at once starved the database connection on a busy machine
  const crewOf = async (...men: { id: string }[]) => {
    const id = 'k-' + randomBytes(5).toString('hex'); crews.push(id);
    await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Test crew', '', 'crew', true)`, [id]);
    await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Test crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [id]);
    for (const m of men) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [id, m.id]);
    return id;
  };
  const plan = () => ({ ref: randomUUID(), ...PLAN });
  const PLAN = { title: 'Call my father', step: 'When Sunday comes, I will call him.', days: 3 };

  it('he can ask only a crew brother who shows his row; every "no" is the same answer', async () => {
    const [a, b, hidden, blocked, stranger] = await Promise.all([man(), man(), man(), man(), man()]);
    const crew = await crewOf(a, b, hidden, blocked);
    await owner.query(`UPDATE operational.crew_members SET hide_row = true WHERE crew_id = $1 AND account_id = $2`, [crew, hidden.id]);
    await owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [blocked.id, a.id]);
    expect(await s.whoCanBack(a.id)).toEqual([b.handle]);
    for (const to of [hidden.handle, blocked.handle, stranger.handle, a.handle, 'no_such_man']) expect(await s.askBrother(a.id, { ...plan(), to })).toEqual({ ok: false, reason: 'not_allowed' });
    expect((await s.askBrother(a.id, { ...plan(), to: b.handle })).ok).toBe(true);
  });

  it('ask, seen, tweak, co-sign: only the man he picked sees it, and his words are encrypted', async () => {
    const [a, b, c] = await Promise.all([man(), man(), man()]);
    await crewOf(a, b, c);
    const it = plan();
    const [r1, r2] = await Promise.all([s.askBrother(a.id, { ...it, to: b.handle }), s.askBrother(a.id, { ...it, to: b.handle })]);
    if (!r1.ok || !r2.ok) throw new Error('ask failed');
    expect(r2.id).toBe(r1.id); // a double tap is one request
    expect(await s.askBrother(a.id, { ...it, to: c.handle })).toEqual({ ok: false, reason: 'already_asked' });
    const raw = (await owner.query(`SELECT title_enc, step_enc FROM operational.plan_backers WHERE id = $1`, [r1.id])).rows[0];
    expect(Buffer.concat([raw.title_enc, raw.step_enc]).toString('latin1')).not.toMatch(/father|Sunday/);
    expect(await s.openAsk(c.id, r1.id)).toBeNull();
    expect(await s.openAsk(a.id, r1.id)).toBeNull();
    expect((await s.myBackers(a.id))[0]).toMatchObject({ by: b.handle, seen: false, cosignedAt: null });
    expect(await s.askedOfMe(b.id)).toEqual([{ id: r1.id, handle: a.handle, ...PLAN, answer: null, tweak: null, done: null }]);
    await s.openAsk(b.id, r1.id);
    expect((await s.myBackers(a.id))[0].seen).toBe(true);
    expect(await s.answerAsk(c.id, r1.id, { as: 'cosigned' })).toEqual({ ok: false, reason: 'not_found' });
    expect(await s.answerAsk(b.id, r1.id, { as: 'tweak', line: '  ' })).toEqual({ ok: false, reason: 'empty' });
    expect(await s.answerAsk(b.id, r1.id, { as: 'tweak', line: 'call him\nafter supper' })).toEqual({ ok: true });
    expect((await s.myBackers(a.id))[0]).toMatchObject({ tweak: 'call him after supper', cosignedAt: null });
    expect(await s.answerAsk(b.id, r1.id, { as: 'tweak', line: 'again' })).toEqual({ ok: false, reason: 'answered' });
    expect(await s.answerAsk(b.id, r1.id, { as: 'cosigned' })).toEqual({ ok: true });
    expect(await s.answerAsk(b.id, r1.id, { as: 'declined' })).toEqual({ ok: false, reason: 'answered' });
    expect((await s.myBackers(a.id))[0]).toMatchObject({ tweak: 'call him after supper', cosignedAt: expect.any(String) });
    const heard = async (id: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 ORDER BY created_at`, [id])).rows.map((r) => r.text);
    await expect.poll(() => heard(b.id)).toEqual([`${a.handle} asked you to back a Plan.`]);
    await expect.poll(() => heard(a.id)).toEqual([`${b.handle} suggested a small change to your Plan.`, `${b.handle} co-signed your Plan.`]);
  });

  it('he passes: another may be asked for the same Plan; leaving the crew or a block ends it for the backer', async () => {
    const [a, b, c] = await Promise.all([man(), man(), man()]);
    const crew = await crewOf(a, b, c);
    const it = plan();
    const r = await s.askBrother(a.id, { ...it, to: b.handle });
    if (!r.ok) throw new Error('ask failed');
    await s.answerAsk(b.id, r.id, { as: 'declined' });
    expect((await s.myBackers(a.id))[0]).toMatchObject({ declined: true, by: b.handle });
    expect(await s.askedOfMe(b.id)).toEqual([]);
    expect(await s.askBrother(a.id, { ...it, to: b.handle })).toEqual({ ok: false, reason: 'passed' });
    const n = await s.askBrother(a.id, { ...it, to: c.handle });
    if (!n.ok) throw new Error('second ask failed');
    expect(await s.myBackers(a.id)).toHaveLength(1);
    await owner.query(`DELETE FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2`, [crew, c.id]);
    expect(await s.openAsk(c.id, n.id)).toBeNull();
    expect((await s.myBackers(a.id))[0].by).toBeNull();
    await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [crew, c.id]);
    expect(await s.openAsk(c.id, n.id)).not.toBeNull();
    await owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [a.id, c.id]);
    expect(await s.openAsk(c.id, n.id)).toBeNull();
    expect(await s.askedOfMe(c.id)).toEqual([]);
  });

  it('cancel deletes the copy, only by its owner; ten may wait; his data file holds both sides without the other man\'s Plan', async () => {
    const [a, b] = await Promise.all([man(), man()]);
    await crewOf(a, b);
    const ids: string[] = [];
    for (let i = 0; i < 10; i++) { const r = await s.askBrother(a.id, { ...plan(), title: `Plan ${i}`, to: b.handle }); if (r.ok) ids.push(r.id); }
    expect(ids).toHaveLength(10);
    expect(await s.askBrother(a.id, { ...plan(), to: b.handle })).toEqual({ ok: false, reason: 'too_many' });
    expect(await s.takeBackAsk(b.id, ids[0])).toBe(false);
    expect(await s.takeBackAsk(a.id, ids[0])).toBe(true);
    expect((await owner.query(`SELECT 1 FROM operational.plan_backers WHERE id = $1`, [ids[0]])).rowCount).toBe(0);
    const { exportData } = await import('../../src/lib/server/rights');
    expect((await exportData(a.id) as unknown as { planCosigns: object[] }).planCosigns[0]).toMatchObject({ direction: 'asked', otherMan: b.handle, title: 'Plan 1' });
    const his = (await exportData(b.id) as unknown as { planCosigns: object[] }).planCosigns;
    expect(his).toHaveLength(9);
    expect(JSON.stringify(his)).not.toMatch(/Plan 1|Sunday/);
    await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [b.id]);
    expect(await s.myBackers(a.id)).toEqual([]);
  });

  it('asking, cancelling and asking again rings once a day; a man who left does not use up the ten; hiding his row later changes nothing', async () => {
    const [a, b] = await Promise.all([man(), man()]);
    const crew = await crewOf(a, b);
    const rung = async () => (await owner.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [b.id])).rowCount;
    const r = await s.askBrother(a.id, { ...plan(), to: b.handle });
    await expect.poll(rung).toBe(1);
    if (r.ok) await s.takeBackAsk(a.id, r.id);
    const again = await s.askBrother(a.id, { ...plan(), to: b.handle });
    await new Promise((ok) => setTimeout(ok, 300));
    expect(await rung()).toBe(1);
    await owner.query(`UPDATE operational.crew_members SET hide_row = true WHERE crew_id = $1 AND account_id = $2`, [crew, b.id]);
    if (!again.ok) throw new Error('ask failed');
    expect(await s.openAsk(b.id, again.id)).not.toBeNull();
    await owner.query(`UPDATE operational.crew_members SET hide_row = false WHERE crew_id = $1`, [crew]);
    for (let i = 0; i < 9; i++) await s.askBrother(a.id, { ...plan(), to: b.handle });
    await owner.query(`DELETE FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2`, [crew, b.id]);
    const c = await man();
    await crewOf(a, c);
    expect((await s.askBrother(a.id, { ...plan(), to: c.handle })).ok).toBe(true);
  });

  it('a man who asked for deletion, or a closed crew, ends it on both sides', async () => {
    const [a, b] = await Promise.all([man(), man()]);
    const crew = await crewOf(a, b);
    const r = await s.askBrother(a.id, { ...plan(), to: b.handle });
    if (!r.ok) throw new Error('ask failed');
    await owner.query(`UPDATE operational.crews SET status = 'closed' WHERE id = $1`, [crew]);
    expect(await s.openAsk(b.id, r.id)).toBeNull();
    expect(await s.whoCanBack(a.id)).toEqual([]);
    await owner.query(`UPDATE operational.crews SET status = 'open' WHERE id = $1`, [crew]);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [a.id]);
    expect(await s.askedOfMe(b.id)).toEqual([]);
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = CASE WHEN id = $1 THEN NULL ELSE now() END WHERE id = ANY($2)`, [a.id, [a.id, b.id]]);
    expect(await s.myBackers(a.id)).toEqual([]); // L833: the copy went with the request, so the Plan is his to ask about again
    expect(await s.whoCanBack(a.id)).toEqual([]);
  });

  it('L1129: "finished" is his to say, only to the man who co-signed; that man answers once, and nobody else can', async () => {
    const [me, him, other] = [await man(), await man(), await man()], p = plan();
    await crewOf(me, him, other);
    const ask = await s.askBrother(me.id, { ...p, to: him.handle }); if (!ask.ok) throw new Error(ask.reason);
    expect(await s.tellDone(me.id, ask.id, true)).toBe(false); // he has not co-signed
    expect(await s.answerDone(him.id, ask.id, 'confirmed')).toEqual({ ok: false, reason: 'not_found' }); // not told
    await s.answerAsk(him.id, ask.id, { as: 'cosigned' });
    expect(await s.tellDone(other.id, ask.id, true)).toBe(false); expect(await s.tellDone(him.id, ask.id, true)).toBe(false);
    const both = await Promise.all([s.tellDone(me.id, ask.id, true), s.tellDone(me.id, ask.id, true)]); expect(both).toEqual([true, true]); // two taps are one
    expect((await s.askedOfMe(him.id))[0]).toMatchObject({ id: ask.id, done: 'told' });
    expect(await s.answerDone(other.id, ask.id, 'confirmed')).toEqual({ ok: false, reason: 'not_found' });
    expect(await s.answerDone(him.id, ask.id, 'not_yet')).toEqual({ ok: true }); expect(await s.answerDone(him.id, ask.id, 'confirmed')).toEqual({ ok: false, reason: 'answered' });
    expect((await s.myBackers(me.id))[0].done).toBe('not_yet');
    expect(await s.tellDone(me.id, ask.id, true)).toBe(true); expect(await s.tellDone(me.id, ask.id, false)).toBe(true); expect((await s.askedOfMe(him.id))[0].done).toBeNull(); // taken back
    await s.tellDone(me.id, ask.id, true); expect(await s.answerDone(him.id, ask.id, 'confirmed')).toEqual({ ok: true });
    expect(await s.tellDone(me.id, ask.id, false)).toBe(false); // confirmed stays
    expect((await s.backersExport(me.id))[0]).toMatchObject({ finishedAnswer: 'confirmed' });
    await expect.poll(async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND text LIKE '%finished a Plan%'`, [him.id])).rowCount).toBe(1); // told three times in a day: one notice
  });

  it('L1129: once they no longer share a crew, neither can be told nor answer', async () => {
    const [me, him] = [await man(), await man()], p = plan(), crew = await crewOf(me, him);
    const ask = await s.askBrother(me.id, { ...p, to: him.handle }); if (!ask.ok) throw new Error(ask.reason);
    await s.answerAsk(him.id, ask.id, { as: 'cosigned' }); await s.tellDone(me.id, ask.id, true);
    await owner.query(`DELETE FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2`, [crew, him.id]);
    expect(await s.answerDone(him.id, ask.id, 'confirmed')).toEqual({ ok: false, reason: 'not_found' });
  });

  // L833: the recorded answers of 1, 8 and 17 Dec on goal sharing ("stops all goal sharing straight away"), for a crew brother too
  describe('once a deletion is planned (L833)', async () => {
    const rights = await import('../../src/lib/server/rights');
    const code = () => randomBytes(8).toString('hex');
    const copies = async (a: { id: string }) => (await owner.query(`SELECT 1 FROM operational.plan_backers WHERE owner_id = $1`, [a.id])).rowCount;
    const asked = async () => {
      const [a, b] = await Promise.all([man(), man()]);
      await crewOf(a, b);
      const it = plan(), r = await s.askBrother(a.id, { ...it, to: b.handle });
      if (!r.ok) throw new Error('ask failed');
      return { a, b, it, id: r.id };
    };

    for (const leaver of ['the owner', 'the backer'] as const) it(`${leaver} asks: the copy goes at once, and a cancel does not bring it back`, async () => {
      const { a, b, it: p, id } = await asked(), who = leaver === 'the owner' ? a : b;
      await rights.requestDeletion(who.id, code());
      expect(await copies(a)).toBe(0);
      expect(await s.askedOfMe(b.id)).toEqual([]);
      expect(await s.openAsk(b.id, id)).toBeNull();
      expect(await s.answerAsk(b.id, id, { as: 'cosigned' })).toEqual({ ok: false, reason: 'not_found' });
      expect(await s.askBrother(a.id, { ...p, to: b.handle })).toEqual({ ok: false, reason: leaver === 'the owner' ? 'leaving' : 'not_allowed' });
      await rights.cancelDeletion(who.id);
      expect(await s.askedOfMe(b.id)).toEqual([]);
      expect((await s.myBackers(a.id)).map((x) => [x.by, x.ended])).toEqual(leaver === 'the owner' ? [] : [[null, true]]); // L835: he is told it ended
      expect((await s.askBrother(a.id, { ...p, to: b.handle })).ok).toBe(true);
      expect((await s.askedOfMe(b.id)).map((x) => x.title)).toEqual([PLAN.title]);
    });

    it('one asked for before this change: neither man reads on, and a cancel does not bring it back', async () => {
      for (const n of ['a', 'b'] as const) {
        const p = await asked();
        await owner.query('BEGIN');
        await owner.query(`SET LOCAL session_replication_role = 'replica'`); // this transaction alone skips the trigger
        await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1`, [p[n].id]);
        await owner.query('COMMIT');
        expect(await copies(p.a)).toBe(1);
        expect(await s.askedOfMe(p.b.id)).toEqual([]);
        expect(await s.openAsk(p.b.id, p.id)).toBeNull();
        await rights.cancelDeletion(p[n].id);
        expect(await copies(p.a)).toBe(0);
      }
    });

    it('asking, taking back and a deletion at the same moment: nothing is left behind and nothing blocks', async () => {
      for (let i = 0; i < 9; i++) {
        const { a, b, id } = await asked();
        const gone = i % 3 === 0 ? [a, b] : [i % 3 === 1 ? a : b];
        await Promise.all([...[1, 2, 3].map(() => s.askBrother(a.id, { ...plan(), to: b.handle })), s.takeBackAsk(a.id, id), ...gone.map((g) => rights.requestDeletion(g.id, code()))]);
        expect(await copies(a)).toBe(0);
      }
    }, 60_000);

    it('the page says why and points to Privacy', async () => {
      const { a, b } = await asked();
      await rights.requestDeletion(a.id, code());
      const form = new FormData();
      for (const [k, v] of Object.entries({ title: PLAN.title, step: PLAN.step, days: '3', consented: 'on', ref: randomUUID(), to: b.handle })) form.set(k, v);
      const { actions } = await import('../../src/routes/better-man/plans/cosign/choose/+page.server');
      const r = (await actions.brother({ locals: { session: { accountId: a.id, handle: a.handle, role: 'member' } }, url: new URL('https://x.test/?plan=1'), request: new Request('https://x.test/', { method: 'POST', body: form }) } as never)) as { status: number; data: { message: string } };
      expect(r.status).toBe(409);
      expect(r.data.message).toMatch(/asked us to delete your account.*Privacy/);
    });
  });
});
