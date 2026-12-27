import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/worried.v0.json';
import copy from '../../config/worried-page.v0.json';

/**
 * The pages of "I'm worried about him" and "Open to it?", through their own form actions on the real database: MJ-14, MS-16, MS-17,
 * GM-23, GM-24 (the man who sends), PR-11, PR-12 (the professional), MD-14 (the staff moderator), HP-06 (the man who is asked).
 * What the server functions guarantee is in worried.test.ts and check-in-ask.test.ts; here: who may open each page, and that no
 * page says more than the server knows. Synthetic words only.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 worried-pages SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the pages of "I\'m worried about him"', () => {
  let id: typeof import('../../src/lib/server/identity');
  let w: typeof import('../../src/lib/server/worried');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;
  let wasOn: string[] = [];
  const pros: string[] = [];
  type Who = { id: string; handle: string };
  const WORDS = 'something-synthetic he wrote';
  const man = async (): Promise<Who> => {
    const handle = 'P_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (onCall = true): Promise<Who> => {
    const p = await man();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]);
    await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, $2)`, [p.id, onCall]);
    pros.push(p.id);
    return p;
  };
  const session = (who: Who | null, role = 'member') => (who ? { accountId: who.id, handle: who.handle, role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } : null);
  /** a page's own load or action, as SvelteKit calls it. A redirect or an error comes back as its status. */
  const call = async (fn: any, who: Who | null, o: { role?: string; params?: Record<string, string>; form?: Record<string, string>; q?: string; more?: Record<string, unknown> } = {}): Promise<any> => {
    const body = new FormData();
    for (const [k, v] of Object.entries(o.form ?? {})) body.set(k, v);
    try {
      const r = await fn({ locals: { session: session(who, o.role) }, params: o.params ?? {}, url: new URL(`http://x/${o.q ?? ''}`), setHeaders: () => {}, isDataRequest: false,
        request: new Request('http://x', { method: 'POST', body }), ...o.more });
      return r && 'data' in r && 'status' in r ? { ...r.data, status: r.status } : r;
    } catch (e: any) { if (typeof e?.status === 'number') return { status: e.status, location: e.location, body: e.body }; throw e; }
  };
  const caseOf = async (m: Who) => (await cl.query(`SELECT * FROM clinical.worries WHERE about_ref = $1 ORDER BY opened_at DESC LIMIT 1`, [m.id])).rows[0];
  const send = async (from: Who | null, about: string, note = WORDS, ref: string = randomUUID()) => call((await import('../../src/routes/worried/+page.server')).actions.send, from, { form: { handle: about, note, ref } });
  const raised = async () => { const him = await man(), from = await man(); expect(await send(from, him.handle)).toMatchObject({ sent: true }); return { him, from, c: (await caseOf(him)).id as string }; };

  beforeAll(async () => {
    // the real limits, not the test-only x10 (as signin-step.test.ts)
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    id = await import('../../src/lib/server/identity');
    w = await import('../../src/lib/server/worried');
    guard = await import('../../src/lib/server/decrypt-guard');
    [op, cl, au] = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    wasOn = (await op.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id);
  });
  beforeEach(async () => {
    guard._resetForTests();
    cfg.askOn = false;
    await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
  });
  afterAll(async () => {
    cfg.askOn = false;
    if (pros.length) await op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [pros]);
    if (wasOn.length) await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [wasOn]);
    await Promise.all([op, cl, au].map((p) => p?.end()));
  });

  describe('the man who sends (MJ-14, MS-16, MS-17, GM-23, GM-24)', () => {
    it('F308: past 20 wrong names in an hour a right and a wrong name get one answer, and the right one is still taken', async () => {
      const him = await man(), from = await man(), bad = () => 'nobody_' + randomBytes(5).toString('hex');
      for (let i = 0; i < 19; i++) expect(await send(from, bad())).toMatchObject({ status: 400, message: copy.refused.not_found });
      expect(await send(from, him.handle), 'a name that is here does not count').toMatchObject({ sent: true, onDuty: false });
      expect(await send(from, from.handle)).toMatchObject({ status: 400, message: copy.refused.yourself });
      expect(await send(from, bad())).toMatchObject({ status: 400 });
      const real = await man(), ref = randomUUID(), wrong = await send(from, bad()), right = await send(from, real.handle, WORDS, ref);
      expect(wrong).toEqual({ sent: true, unsaid: true }); expect(right, 'the same answer, to the letter').toEqual(wrong);
      expect(await caseOf(real), 'and it is there for the team').toBeTruthy();
      expect(await send(from, real.handle, WORDS, ref), 'a second press is the same answer, and the same worry').toEqual(wrong);
      expect((await cl.query('SELECT 1 FROM clinical.worry_reports WHERE raised_by = $1', [from.id])).rowCount).toBe(2);
      expect(await send(await man(), real.handle), 'another man is not touched').toMatchObject({ sent: true, onDuty: false });
    });
    it('F308: those tries end after a day\'s worth, whatever names they were; so nothing else he can see tells him much', async () => {
      const from = await man(), bad = () => 'nobody_' + randomBytes(5).toString('hex');
      for (let i = 0; i < 20; i++) await send(from, bad());
      for (let i = 0; i < cfg.perDay; i++) expect(await send(from, bad())).toEqual({ sent: true, unsaid: true });
      for (const h of [bad(), (await man()).handle]) expect(await send(from, h)).toMatchObject({ status: 429, message: copy.refused.limit, note: WORDS });
      expect(copy.refused.limit).toMatch(/use a number on this page/);
    });
    it('F308: the day\'s limit is the same answer for a right and a wrong name', async () => {
      const from = await man(), him = await man();
      for (let i = 0; i < cfg.perDay; i++) expect(await send(from, him.handle, `${WORDS} ${i}`)).toMatchObject({ sent: true });
      for (const h of ['nobody_' + randomBytes(5).toString('hex'), (await man()).handle]) expect(await send(from, h)).toMatchObject({ status: 429, message: copy.refused.limit });
    });

    it('it is stored for the on-call team, and he is told whether anyone is on call', async () => {
      const him = await man();
      expect(await send(await man(), him.handle)).toEqual({ sent: true, onDuty: false });
      await pro();
      expect(await send(await man(), ` ${him.handle.toUpperCase()} `)).toEqual({ sent: true, onDuty: true });
      const { rows } = await cl.query(`SELECT sent_as FROM clinical.worry_reports WHERE worry_id = $1`, [(await caseOf(him)).id]);
      expect(rows).toEqual([{ sent_as: 'brother' }, { sent_as: 'brother' }]);
      expect((await op.query(`SELECT 1 FROM operational.reports WHERE lower(target_ref) = $1`, [him.handle.toLowerCase()])).rowCount, 'never a report').toBe(0);
    });

    it('he is a grootman only if he mentors a man, whatever the page sends', async () => {
      const him = await man(), g = await man(), other = await man();
      await op.query(`INSERT INTO operational.mentorship (grootman_id, member_id, status) VALUES ($1, $2, 'active')`, [g.id, other.id]);
      await send(g, him.handle);
      await call((await import('../../src/routes/worried/+page.server')).actions.send, await man(), { form: { handle: him.handle, from: 'grootman' }, q: '?from=grootman' });
      const { rows } = await cl.query(`SELECT sent_as FROM clinical.worry_reports WHERE worry_id = $1 ORDER BY at`, [(await caseOf(him)).id]);
      expect(rows.map((r) => r.sent_as)).toEqual(['grootman', 'brother']);
    });

    it('refused: he reads why, nothing is stored, and his words come back', async () => {
      const him = await man(), from = await man();
      const back = { handle: him.handle, note: WORDS };
      expect(await send(null, him.handle)).toEqual({ status: 401, ...back, message: copy.refused.signedOut });
      expect(await send(from, '  ')).toMatchObject({ status: 400, note: WORDS, message: copy.refused.noName });
      expect(await send(from, 'nobody-by-this-name')).toMatchObject({ status: 400, message: copy.refused.not_found });
      expect(await send(from, from.handle)).toMatchObject({ status: 400, message: copy.refused.yourself });
      expect(await send(from, him.handle, 'x'.repeat(1001))).toMatchObject({ status: 400, message: copy.refused.too_long });
      expect(await caseOf(him)).toBeUndefined();
      for (let i = 0; i < cfg.perDay; i++) expect(await send(from, him.handle, `synthetic ${i}`)).toMatchObject({ sent: true });
      expect(await send(from, him.handle)).toEqual({ status: 429, ...back, message: copy.refused.limit });
      const down = vi.spyOn((await import('../../src/lib/server/db')).getPool('clinical'), 'connect').mockRejectedValue(new Error('synthetic: down') as never);
      try { expect(await send(await man(), him.handle)).toEqual({ status: 503, ...back, message: copy.refused.failed }); } finally { down.mockRestore(); }
    });

    it('sent again because the answer was lost: one report', async () => {
      const him = await man(), from = await man(), ref = randomUUID();
      for (let i = 0; i < 3; i++) expect(await send(from, him.handle, WORDS, ref)).toMatchObject({ sent: true });
      expect((await cl.query(`SELECT 1 FROM clinical.worry_reports WHERE worry_id = $1`, [(await caseOf(him)).id])).rowCount).toBe(1);
    });
  });

  const list = () => import('../../src/routes/expert/worries/+page.server');
  const one = () => import('../../src/routes/expert/worries/[id]/+page.server');
  const as = { role: 'expert' };
  const claimed = async () => {
    const p = await pro(), r = await raised();
    expect(await call((await list()).actions.claim, p, { ...as, form: { id: r.c } })).toMatchObject({ status: 303, location: `/expert/worries/${r.c}` });
    return { p, ...r };
  };
  const read = async (p: Who, c: string, why = 'synthetic reason') => call((await one()).actions.read, p, { ...as, params: { id: c }, form: { why } });

  describe('the professional (PR-11, PR-12)', () => {
    it('only a verified professional opens the pages; only one on call sees what waits, and never a name before he claims', async () => {
      const { him, c } = await raised(), off = await pro(false), on = await pro();
      const { load, actions } = await list();
      for (const who of [null, him]) {
        expect((await call(load, who)).status).toBe(403);
        expect((await call(actions.claim, who, { form: { id: c } })).status).toBe(403);
        expect((await call((await one()).load, who, { params: { id: c } })).status).toBe(403);
        for (const a of Object.values((await one()).actions)) expect((await call(a, who, { params: { id: c } })).status).toBe(403);
      }
      expect(await call(load, off, as)).toMatchObject({ onCall: false, waiting: [] });
      const seen = await call(load, on, as);
      expect(seen).toMatchObject({ onCall: true });
      expect(seen.waiting.find((x: { id: string }) => x.id === c)).toMatchObject({ reports: 1 });
      expect(JSON.stringify(seen)).not.toMatch(new RegExp(`${him.handle}|${him.id}|${WORDS}`));
      expect((await call((await one()).load, on, { ...as, params: { id: c } })).status, 'not claimed: nothing to open').toBe(404);
    });

    it('first to claim. Then, after a reason, he reads who it is about and the words, but never who sent them', async () => {
      const { p, him, from, c } = await claimed(), p2 = await pro();
      expect(await call((await list()).actions.claim, p2, { ...as, form: { id: c } })).toMatchObject({ status: 409 });
      expect((await call((await one()).load, p2, { ...as, params: { id: c } })).status).toBe(404);
      const before = await call((await one()).load, p, { ...as, params: { id: c } });
      expect(JSON.stringify(before)).not.toMatch(new RegExp(`${him.handle}|${him.id}|${WORDS}`));
      expect(await read(p, c, ' ')).toMatchObject({ status: 400 });
      const r = await read(p, c);
      expect(r).toMatchObject({ about: him.handle, reports: [{ from: 'brother', note: WORDS }] });
      expect(JSON.stringify(r)).not.toMatch(new RegExp(`${from.handle}|${from.id}`));
      expect((await au.query(`SELECT meta FROM audit.log WHERE event_type = 'worry.decrypt' AND meta->>'worryId' = $1`, [c])).rows.map((x) => x.meta.reason)).toEqual(['synthetic reason']);
      expect((await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = ANY($1::uuid[])`, [[him.id, from.id]])).rowCount, 'neither man is told').toBe(0);
    });

    it('in a lockdown nobody can claim, and the page says so; the one he already holds can still be read', async () => {
      const { p, c } = await claimed(), { c: other } = await raised();
      const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
      try {
        await owner.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', gen_random_uuid(), 'synthetic')`);
        expect((await call((await list()).actions.claim, p, { ...as, form: { id: other } })).message).toMatch(/lockdown/);
        expect(await read(p, c)).toMatchObject({ reports: [{ note: WORDS }] });
      } finally {
        await owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL`);
        await owner.query(`UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`).catch(() => {});
        await owner.end();
      }
    });

    it('he records no action with a reason, only once he has read everything; or he puts it back', async () => {
      const { p, him, c } = await claimed();
      const act = async (name: 'close' | 'putBack', form = {}) => call((await one()).actions[name], p, { ...as, params: { id: c }, form });
      expect(await act('close', { reason: 'spoke to nobody' })).toMatchObject({ status: 409, reason: 'spoke to nobody' });
      await read(p, c);
      expect(await act('close', { reason: ' ' })).toMatchObject({ status: 400 });
      expect(await act('close', { reason: 'nothing more needed' })).toMatchObject({ status: 303, location: '/expert/worries?done=closed' });
      expect((await caseOf(him)).closed_at).not.toBeNull();
      const again = await claimed();
      expect(await call((await one()).actions.putBack, again.p, { ...as, params: { id: again.c } })).toMatchObject({ status: 303, location: '/expert/worries?done=back' });
      expect((await caseOf(again.him)).claimed_by).toBeNull();
      expect((await call((await one()).actions.putBack, again.p, { ...as, params: { id: again.c } })).status).toBe(404);
    });

    it('asking him ships switched off: the page says so and the action refuses. On: once, and the page shows only what is known', async () => {
      const { p, him, c } = await claimed();
      const look = async () => call((await one()).load, p, { ...as, params: { id: c } });
      const ask = async () => call((await one()).actions.ask, p, { ...as, params: { id: c } });
      await read(p, c);
      expect(await look()).toMatchObject({ askOn: false, ask: null });
      expect(await ask()).toMatchObject({ status: 409 });
      cfg.askOn = true;
      expect(await ask()).toMatchObject({ status: 303, location: `/expert/worries/${c}` });
      expect((await look()).ask).toMatchObject({ seenAt: null, answer: null });
      expect(await ask()).toMatchObject({ status: 409 });
      await w.myCheckInAsk(him.id);
      expect((await look()).ask.seenAt).not.toBeNull();
    });

    it('the desk says how many wait; when that cannot be read, the desk still opens and says it is not known', async () => {
      await raised();
      const p = await pro(), { load } = await import('../../src/routes/expert/+page.server');
      expect((await call(load, p, as)).worries.waiting).toBeGreaterThan(0);
      const pool = (await import('../../src/lib/server/db')).getPool('clinical'), q = pool.query;
      const down = vi.spyOn(pool, 'query').mockImplementation(function (...a: unknown[]) { return /clinical\.worries/.test(String(a[0])) ? Promise.reject(new Error('synthetic: down')) : (q as (...x: unknown[]) => unknown).apply(pool, a); } as never);
      try { expect((await call(load, p, as)).worries).toBeNull(); } finally { down.mockRestore(); }
    });
  });

  describe('the staff moderator (MD-14)', () => {
    const marker = async (who: Who | null, role: string, report: string) => call((await import('../../src/routes/moderate/worried/[report]/+page.server')).load, who, { role, params: { report } });
    const report = async (about: Who) => (await op.query(`INSERT INTO operational.reports (reporter_account_id, target_kind, target_ref, reason) VALUES ($1, 'member', $2, 'synthetic') RETURNING id`, [(await man()).id, about.handle])).rows[0].id as string;

    it('he learns that one is open about the man in the report, and nothing else', async () => {
      const mod = await man(), { him, c } = await raised(), calm = await man();
      expect(await marker(mod, 'moderator', await report(him))).toEqual({ flag: true });
      expect(await marker(mod, 'moderator', await report(calm))).toEqual({ flag: false });
      const p = await pro();
      await w.claimWorry(c, p.id); await w.openWorry({ id: c, expertId: p.id, reason: 'synthetic' });
      expect(await w.closeWorry({ id: c, expertId: p.id, reason: 'synthetic' })).toEqual({ ok: true });
      expect(await marker(mod, 'moderator', await report(him))).toEqual({ flag: false });
    });

    it('nobody else: not a man, not an expert, not an admin. About himself, or a report that names nobody: not known', async () => {
      const { him } = await raised(), r = await report(him);
      for (const role of ['member', 'expert', 'admin']) expect((await marker(await man(), role, r)).status, role).toBe(403);
      expect((await marker(null, '', r)).status).toBe(403);
      expect(await marker(him, 'moderator', r)).toEqual({ flag: null });
      expect((await marker(await man(), 'moderator', randomUUID())).status).toBe(404);
    });

    it('his look is on the log, without what he saw or who it is about', async () => {
      const mod = await man(), { him } = await raised(), r = await report(him);
      await marker(mod, 'moderator', r);
      const { rows } = await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'moderate.worry_marker_viewed'`, [mod.id]);
      expect(rows).toEqual([{ meta: { reportId: r } }]);
    });
  });

  describe('the man who is asked (HP-06)', () => {
    const his = () => import('../../src/routes/care/question/+page.server');
    const open = async (m: Who | null, more = {}) => call((await his()).load, m, { more });
    const answer = async (m: Who | null, i: string, a: string) => call((await his()).actions.answer, m, { form: { id: i, answer: a } });
    const asked = async () => {
      const h = await claimed(); cfg.askOn = true; await read(h.p, h.c);
      expect(await w.askHim({ id: h.c, expertId: h.p.id })).toEqual({ ok: true });
      return h;
    };

    it('off, signed out, or never asked: no question, and the page still opens', async () => {
      const { him } = await asked();
      expect(await open(null)).toMatchObject({ signedIn: false, ask: null });
      expect(await open(await man())).toMatchObject({ signedIn: true, ask: null, down: false });
      cfg.askOn = false;
      expect(await open(him)).toMatchObject({ ask: null });
    });

    it('he sees the question, never that someone worried; a page fetched ahead does not count as seen', async () => {
      const { him, from, c } = await asked();
      expect(await open(him, { isDataRequest: true })).toMatchObject({ ask: null });
      expect((await caseOf(him)).seen_at).toBeNull();
      const seen = await open(him);
      expect(seen.ask.question).toBe(cfg.ask.question);
      expect((await caseOf(him)).seen_at).not.toBeNull();
      expect(JSON.stringify(seen)).not.toMatch(new RegExp(`worr|${from.handle}|${c}|${WORDS}`, 'i'));
      const line = (await op.query(`SELECT why, ref, text FROM operational.notifications WHERE account_id = $1`, [him.id])).rows;
      expect(line).toMatchObject([{ why: 'check_in', ref: null }]);
      const { hrefFor } = await import('../../src/lib/server/notifications');
      expect(hrefFor('check_in', null)).toBe('/care/question');
    });

    it('not now: nothing opens, and he may still say yes. Yes: one thread, and he is taken to it', async () => {
      const { him } = await asked(), q = (await open(him)).ask.id;
      expect(await answer(him, q, 'no')).toMatchObject({ said: 'no', id: q });
      expect((await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1`, [him.id])).rowCount).toBe(0);
      const y = await answer(him, q, 'yes');
      const t = (await cl.query(`SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1`, [him.id])).rows;
      expect(t).toHaveLength(1);
      expect(y).toMatchObject({ status: 303, location: `/care?t=${t[0].id}#messages` });
    });

    it("another man's question, a made-up answer, or our side down: refused in plain words, nothing opens", async () => {
      const { him } = await asked(), other = await man(), q = (await open(him)).ask.id;
      expect(await answer(other, q, 'yes')).toMatchObject({ status: 410 });
      expect(await answer(null, q, 'yes')).toMatchObject({ status: 401 });
      expect(await answer(him, q, 'maybe')).toMatchObject({ status: 400 });
      const pool = (await import('../../src/lib/server/db')).getPool('clinical');
      const down = vi.spyOn(pool, 'query').mockRejectedValue(new Error('synthetic: down') as never);
      try {
        expect(await open(him)).toMatchObject({ down: true, ask: null });
        expect(await answer(him, q, 'yes')).toMatchObject({ status: 503, id: q });
      } finally { down.mockRestore(); }
      expect((await cl.query(`SELECT 1 FROM clinical.crisis_tickets WHERE raised_by = $1`, [him.id])).rowCount).toBe(0);
    });
  });
});
