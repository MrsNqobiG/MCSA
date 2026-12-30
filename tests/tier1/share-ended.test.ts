// L835 (operator, 26 Dec 2026): a share that ended without him says one thing, whatever ended it. Real database, real deletion calls, the pages' own loads.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';
import { cosignState, stillAsked } from '../../src/lib/plans.js';
import { endedForOwner, endedForSupporter } from '../../src/lib/share-ended';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 share-ended SKIPPED: database not configured.');

it('the words name nobody and give no reason', () => {
  expect(endedForOwner('plan')).toBe('This plan is no longer shared. You can ask someone else.');
  expect(endedForOwner('goal')).toBe('This goal is no longer shared. You can ask someone else.');
  expect([endedForSupporter('plan'), endedForSupporter('goal')]).toEqual(['This plan is no longer shared.', 'This goal is no longer shared.']);
});

describe.skipIf(!HAVE_DB)('a share that ended', async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await owner.connect();
  const crews: string[] = [];
  afterAll(async () => { for (const k of crews) await owner.query(`DELETE FROM operational.rooms WHERE id = $1`, [k]); await owner.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const rights = await import('../../src/lib/server/rights');
  const s = await import('../../src/lib/server/plan-backers');
  const gm = await import('../../src/lib/server/grootman');
  const { decryptField } = await import('../../src/lib/server/crypto');
  const plansLayout = await import('../../src/routes/better-man/plans/+layout.server');
  const mine = await import('../../src/routes/cosign/+page.server');
  const api = await import('../../src/routes/api/cosign/+server');
  const apiOne = await import('../../src/routes/api/cosign/[id]/+server');
  const askPage = await import('../../src/routes/cosign/[id]/+page.server');
  const goalPage = await import('../../src/routes/grootman/[id]/cosign/[shareId]/+page.server');
  const menPage = await import('../../src/routes/grootman/[id]/+page.server');

  type Man = { id: string; handle: string };
  const man = async (): Promise<Man> => {
    const handle = 'se_' + randomBytes(5).toString('hex');
    const r = await signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return { id: r.accountId, handle };
  };
  const event = (who: Man, params: Record<string, string> = {}, form: Record<string, string> = {}) => {
    const body = new FormData();
    for (const [k, v] of Object.entries(form)) body.set(k, v);
    return { locals: { session: { accountId: who.id, handle: who.handle, role: 'member' } }, params, setHeaders: () => {}, url: new URL('https://x.test/'), request: new Request('https://x.test/', { method: 'POST', body }) } as never;
  };
  /** everything his own pages are given about it, with the share's random numbers taken out */
  const whatTheOwnerSees = async (a: Man, ids: string[]) => {
    const l = (await plansLayout.load(event(a))) as { shares: unknown[] };
    const c = (await mine.load(event(a))) as { mine: unknown[] };
    const j = await (await api.GET(event(a))).json();
    let all = JSON.stringify({ plans: l.shares, mine: c.mine, shares: j.shares, backers: j.backers });
    ids.forEach((x, i) => { all = all.replaceAll(x, `#${i}`); });
    return all.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'when he shared it');
  };
  const refusal = async (p: unknown) => Promise.resolve(p).then(() => 'opened', (e) => `${e.status} ${e.body?.message}`);

  describe('a Plan, with a crew brother', () => {
    const PLAN = { title: 'Call my father', step: 'When Sunday comes, I will call him.', days: 3 };
    const asked = async (answer?: 'cosigned' | 'declined' | 'tweak') => {
      const a = await man(), b = await man(), crew = 'k-' + randomBytes(5).toString('hex'); crews.push(crew);
      await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Test crew', '', 'crew', true)`, [crew]);
      await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Test crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
      for (const m of [a, b]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [crew, m.id]);
      const ref = randomUUID(), r = await s.askBrother(a.id, { ...PLAN, ref, to: b.handle });
      if (!r.ok) throw new Error('ask failed');
      if (answer) await s.answerAsk(b.id, r.id, answer === 'tweak' ? { as: 'tweak', line: 'Try the morning' } : { as: answer });
      return { a, b, crew, ref, id: r.id };
    };
    type It = Awaited<ReturnType<typeof asked>>;
    const ENDINGS: Record<string, (p: It) => Promise<unknown>> = {
      'the brother is leaving': (p) => rights.requestDeletion(p.b.id, randomBytes(8).toString('hex')),
      'the brother was leaving and changed his mind': async (p) => { await rights.requestDeletion(p.b.id, randomBytes(8).toString('hex')); await rights.cancelDeletion(p.b.id); },
      'the brother blocked him': (p) => owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [p.b.id, p.a.id]),
      'the brother left the crew': (p) => owner.query(`DELETE FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2`, [p.crew, p.b.id]),
      'the crew closed': (p) => owner.query(`UPDATE operational.crews SET status = 'closed' WHERE id = $1`, [p.crew])
    };

    it('the owner sees exactly the same for every ending, whatever the brother had answered', async () => {
      const seen = new Map<string, string>();
      for (const [name, end] of Object.entries(ENDINGS)) for (const answer of [undefined, 'cosigned', 'declined', 'tweak'] as const) {
        const p = await asked(answer);
        await end(p);
        const all = await whatTheOwnerSees(p.a, [p.id, p.ref]);
        expect(all, name).not.toContain(p.b.handle);
        seen.set(`${name}, ${answer ?? 'no answer'}`, all);
        const cs = cosignState({ title: PLAN.title, ref: p.ref }, await s.myBackers(p.a.id));
        expect([cs.state, stillAsked(cs)], name).toEqual(['gone', false]);
      }
      expect([...new Set(seen.values())]).toHaveLength(1);
    }, 120_000);

    it('the brother gets one line, whether it was taken back, the owner is leaving or blocked him, or it was never his', async () => {
      const said: string[] = [];
      for (const end of [
        (p: It) => s.takeBackAsk(p.a.id, p.id),
        (p: It) => rights.requestDeletion(p.a.id, randomBytes(8).toString('hex')),
        (p: It) => owner.query(`INSERT INTO operational.dm_blocks (blocker_id, blocked_id) VALUES ($1, $2)`, [p.a.id, p.b.id])
      ]) {
        const p = await asked();
        await end(p);
        said.push(await refusal(askPage.load(event(p.b, { id: p.id }))));
        said.push(((await askPage.actions.cosign(event(p.b, { id: p.id }))) as unknown as { data: { message: string } }).data.message);
      }
      said.push(await refusal(askPage.load(event(await man(), { id: randomUUID() }))));
      expect([...new Set(said)].sort()).toEqual(['404 This plan is no longer shared.', 'This plan is no longer shared.']);
    }, 60_000);

    it('what is kept is his own title, encrypted, with no other man and no time it ended; asking again, clearing it or leaving removes it', async () => {
      const kept = async (a: Man) => (await owner.query(`SELECT * FROM operational.ended_shares WHERE owner_id = $1`, [a.id])).rows;
      const p = await asked('cosigned');
      const at = (await owner.query(`SELECT captured_at FROM operational.plan_backers WHERE id = $1`, [p.id])).rows[0].captured_at;
      await rights.requestDeletion(p.b.id, randomBytes(8).toString('hex'));
      const [row] = await kept(p.a);
      expect(row.captured_at).toEqual(at); // when he shared it, never when it ended
      expect(row.title_enc.toString('latin1')).not.toContain('father');
      expect(JSON.stringify(row)).not.toContain(p.b.id);
      expect(JSON.stringify((await rights.exportData(p.a.id) as unknown as { planCosigns: object[] }).planCosigns)).toContain('"noLongerShared":true');
      await rights.cancelDeletion(p.b.id);
      expect((await s.askBrother(p.a.id, { ...PLAN, ref: p.ref, to: p.b.handle })).ok).toBe(true);
      expect(await kept(p.a)).toEqual([]);
      expect(await s.myBackers(p.a.id)).toMatchObject([{ by: p.b.handle, ended: false }]);

      await rights.requestDeletion(p.b.id, randomBytes(8).toString('hex'));
      const again = (await kept(p.a))[0].id;
      expect((await apiOne.DELETE(event(p.b, { id: again }))).status).toBe(404); // only his own
      expect((await apiOne.DELETE(event(p.a, { id: again }))).status).toBe(200);
      expect(await s.myBackers(p.a.id)).toEqual([]);

      const q = await asked();
      await rights.requestDeletion(q.b.id, randomBytes(8).toString('hex'));
      await rights.requestDeletion(q.a.id, randomBytes(8).toString('hex'));
      expect(await kept(q.a)).toEqual([]);
      const both = await asked();
      await Promise.all([both.a, both.b].map((m) => rights.requestDeletion(m.id, randomBytes(8).toString('hex'))));
      expect(await kept(both.a)).toEqual([]);
      const gone = await asked();
      await rights.requestDeletion(gone.b.id, randomBytes(8).toString('hex'));
      await owner.query(`DELETE FROM operational.accounts WHERE id = $1`, [gone.a.id]);
      expect(await kept(gone.a), 'his line goes with his account').toEqual([]);
    }, 60_000);
  });

  describe('a goal, with a grootman', () => {
    const GOAL = { title: 'Walk daily', step: 'before work', daysShowedUp: 3, consented: true };
    const pair = async (answered = false) => {
      const a = await man(), g = await man();
      const link = (await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2) RETURNING id`, [a.id, g.id])).rows[0].id as string;
      const r = await gm.shareGoal(a.id, GOAL);
      if (!r.ok) throw new Error('share failed');
      if (answered) { await gm.coSign(g.id, r.shareId); await gm.suggestTweak(g.id, r.shareId, 'Try the weekend'); }
      return { a, g, link, id: r.shareId };
    };
    const end = (link: string) => owner.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [link]);

    it('the owner sees the same whether the grootman is leaving or no longer walks with him; sharing again starts clean', async () => {
      const seen = new Set<string>();
      for (const leaving of [true, false]) for (const answered of [true, false]) {
        const p = await pair(answered);
        await (leaving ? rights.requestDeletion(p.g.id) : end(p.link));
        const all = await whatTheOwnerSees(p.a, [p.id]);
        expect(all).not.toContain(p.g.handle);
        expect(cosignState({ title: GOAL.title }, await gm.mySharedGoals(p.a.id)).state).toBe('gone');
        expect((await gm.grootmanExport(p.a.id)).sharedGoals).toMatchObject([{ title: GOAL.title, noLongerShared: true }]);
        expect((await gm.grootmanExport(p.a.id)).grootman, 'his data copy says what his screens say (L1001)').toBeNull();
        seen.add(all);
        const next = await man();
        await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [p.a.id, next.id]);
        expect((await gm.shareGoal(p.a.id, GOAL)).ok).toBe(true);
        expect(await gm.mySharedGoals(p.a.id)).toMatchObject([{ title: GOAL.title, ended: false }]);
        expect((await gm.sharedForGrootman(next.id)).map((x) => x.title)).toEqual([GOAL.title]);
      }
      expect(seen.size).toBe(1);
    }, 60_000);

    it('L1001: a grootman\'s data copy lists his men by alias: no handle, and the same whether a man is there, is leaving or no longer walks with him', async () => {
      const copies = new Set<string>();
      for (const change of [null, (p: Awaited<ReturnType<typeof pair>>) => rights.requestDeletion(p.a.id), (p: Awaited<ReturnType<typeof pair>>) => end(p.link)]) {
        const p = await pair(), second = await man();
        await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [second.id, p.g.id]);
        await change?.(p);
        const his = (await gm.grootmanExport(p.g.id)).mentees;
        for (const m of [p.a, second]) expect(JSON.stringify(his)).not.toContain(m.handle);
        copies.add(JSON.stringify(his));
      }
      expect([...copies]).toEqual([JSON.stringify([{ alias: 'Man 1' }, { alias: 'Man 2' }])]);
    }, 60_000);

    it('the grootman gets one line, whether it was taken back, the man is leaving, or it was never one of his men\'s', async () => {
      const said = new Set<string>();
      for (const stop of [(p: Awaited<ReturnType<typeof pair>>) => gm.stopSharing(p.a.id, p.id), (p: Awaited<ReturnType<typeof pair>>) => rights.requestDeletion(p.a.id), null]) {
        const p = await pair(), who = stop ? p.g : await man();
        await stop?.(p);
        const at = { id: p.link, shareId: p.id };
        said.add((await refusal(goalPage.load(event(who, at)))).replace('404 ', ''));
        for (const r of [await goalPage.actions.cosign(event(who, at)), await goalPage.actions.tweak(event(who, at, { line: 'x' })),
          await menPage.actions.cosign(event(who, at, { shareId: p.id })), await menPage.actions.tweak(event(who, at, { shareId: p.id, line: 'x' }))]) said.add((r as { data: { message: string } }).data.message);
      }
      expect([...said]).toEqual(['This goal is no longer shared.']);
    }, 60_000);
  });

  describe('L966: the accounts are really deleted, by the deletion job', () => {
    const GOAL = { title: 'Walk daily', step: 'before work', daysShowedUp: 3, consented: true };
    /** a man with a Plan at a crew brother and a goal at his grootman, as his pages would send them */
    const shared = async () => {
      const a = await man(), b = await man(), g = await man(), crew = 'k-' + randomBytes(5).toString('hex'); crews.push(crew);
      await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Test crew', '', 'crew', true)`, [crew]);
      await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Test crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 1, 0)`, [crew]);
      for (const m of [a, b]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [crew, m.id]);
      await owner.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [a.id, g.id]);
      expect((await s.askBrother(a.id, { title: 'Call my father', step: 'When Sunday comes, I will call him.', days: 3, ref: randomUUID(), to: b.handle })).ok).toBe(true);
      expect((await gm.shareGoal(a.id, GOAL)).ok).toBe(true);
      return { a, b, g };
    };
    const ask = (m: Man) => rights.requestDeletion(m.id, randomBytes(8).toString('hex'));
    /** his 30 days are over, and the job runs */
    const deleted = async (...men: Man[]) => {
      await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '31 days' WHERE id = ANY($1)`, [men.map((m) => m.id)]);
      expect((await rights.purgeDueDeletions()).purged).toEqual(expect.arrayContaining(men.map((m) => m.id)));
    };
    const rows = async (a: Man) => (await owner.query(`SELECT * FROM operational.ended_shares WHERE owner_id = $1 ORDER BY kind`, [a.id])).rows;

    it('the men it was shared with are deleted: his two lines stay, his own, with nothing that points to either of them', async () => {
      const { a, b, g } = await shared(); await ask(b); await ask(g); await deleted(b, g);
      const kept = await rows(a); expect(kept.map((r) => r.kind)).toEqual(['goal', 'plan']);
      for (const m of [b, g]) for (const r of kept) { expect(JSON.stringify(r)).not.toContain(m.id); expect(JSON.stringify(r)).not.toContain(m.handle); expect(decryptField(r.title_enc)).not.toContain(m.handle); }
      expect((await s.myBackers(a.id)).map((x) => x.ended)).toEqual([true]); expect(await gm.mySharedGoals(a.id)).toMatchObject([{ title: GOAL.title, ended: true }]);
      await ask(a); expect(await rows(a), 'and they go the moment he asks for his own deletion').toEqual([]); await deleted(a); expect(await rows(a)).toEqual([]);
    }, 60_000);

    it('the man who shared is deleted: no line of his is left, also one that was written after he asked', async () => {
      const { a, b, g } = await shared(); await ask(a); await ask(b); await ask(g); expect(await rows(a)).toEqual([]);
      for (const [kind, ref] of [['plan', randomUUID()], ['goal', null]]) await owner.query(`INSERT INTO operational.ended_shares (id, owner_id, kind, plan_ref, title_enc, captured_at, derived_from) VALUES ($1, $2, $3, $4, '\\x00', now(), 'test')`, [randomUUID(), a.id, kind, ref]);
      expect(await rows(a)).toHaveLength(2); await deleted(a, b, g); expect(await rows(a)).toEqual([]);
    }, 60_000);
  });
});
