import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/follow-up.v0.json';
import { lastMorning } from '../../src/lib/server/morning';

/**
 * The follow-ups (PR-16, PR-17, HP-10, HP-11) — Tier 1, real database, synthetic words only:
 *  - a request nobody took overnight is listed in the morning, and following it up is a claim like any other;
 *  - one gentle message per silence, only after the time a clinician sets, never after he closed the conversation;
 *  - nothing is ever sent by itself, and he is told in the app only when that is switched on.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 follow-up SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the follow-ups', () => {
  let id: typeof import('../../src/lib/server/identity');
  let fu: typeof import('../../src/lib/server/follow-up');
  let care: typeof import('../../src/lib/server/care');
  let triage: typeof import('../../src/lib/server/triage');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let op: pg.Pool, cl: pg.Pool;
  type Who = { id: string; handle: string };
  const c = cfg as { gentleAfterHours: number | null; tellHimOn: boolean };
  const man = async (): Promise<Who> => {
    const handle = 'F_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (): Promise<Who> => { const p = await man(); await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]); return p; };
  const raise = async (him: Who, ago = '0 hours') => {
    const t = (await triage.raiseTicket({ raisedBy: him.id, source: 'help', hint: 'not_safe' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() - $2::interval WHERE id = $1`, [t, ago]);
    return t;
  };
  const talking = async () => {
    const him = await man(), p = await pro(), t = await raise(him);
    await triage.claimTicket(t, p.id);
    await care.postCareMessage({ ticketId: t, senderId: him.id, text: 'synthetic' }, async () => {});
    await care.postCareMessage({ ticketId: t, senderId: p.id, text: 'synthetic answer' });
    return { him, p, t };
  };
  /** every message so far was this long ago */
  const age = (t: string, hours: number) => cl.query(`UPDATE clinical.care_messages SET created_at = created_at - make_interval(hours => $2) WHERE ticket_id = $1`, [t, hours]);
  const kinds = async (t: string) => (await cl.query(`SELECT kind FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [t])).rows.map((r) => r.kind);
  const lines = async (m: Who) => (await op.query(`SELECT text, why, ref FROM operational.notifications WHERE account_id = $1`, [m.id])).rows;

  beforeAll(async () => {
    [id, fu, care, triage, guard] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/follow-up'), import('../../src/lib/server/care'), import('../../src/lib/server/triage'), import('../../src/lib/server/decrypt-guard')]);
    [op, cl] = ['OPERATIONAL', 'CLINICAL'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
  });
  beforeEach(() => { guard._resetForTests(); c.gentleAfterHours = 12; c.tellHimOn = false; });
  afterAll(async () => { c.gentleAfterHours = null; c.tellHimOn = false; await Promise.all([op, cl].map((p) => p?.end())); });

  it('ships with the gentle message and the line in his app switched off', async () => {
    const fs = await import('node:fs');
    expect(JSON.parse(fs.readFileSync('config/follow-up.v0.json', 'utf8'))).toMatchObject({ gentleAfterHours: null, tellHimOn: false });
    c.gentleAfterHours = null;
    const { p, t } = await talking();
    await age(t, 100);
    expect(await fu.sendGentle(t, p.id)).toEqual({ ok: false, reason: 'off' });
  });

  describe('from last night (PR-17)', () => {
    const at = (s: string) => new Date(s);
    it('the morning starts at 07:00 South African time', () => {
      expect(lastMorning(at('2026-12-25T04:59:00Z')).toISOString()).toBe('2026-12-24T05:00:00.000Z');
      expect(lastMorning(at('2026-12-25T05:00:00Z')).toISOString()).toBe('2026-12-25T05:00:00.000Z');
      expect(lastMorning(at('2026-12-25T21:59:00Z')).toISOString()).toBe('2026-12-25T05:00:00.000Z');
      expect(lastMorning(at('2027-01-01T00:30:00Z')).toISOString()).toBe('2026-12-31T05:00:00.000Z');
    });
    it('lists what nobody took, not what is new, held, or closed by him, and no name', async () => {
      const him = await man(), old = await raise(him, '30 hours'), fresh = await raise(await man()), held = await raise(await man(), '30 hours');
      const ended = await man(), done = await raise(ended, '30 hours');
      await triage.claimTicket(held, (await pro()).id);
      await care.closeThread(done, ended.id);
      const list = await fu.fromLastNight(), ids = list.map((x) => x.id);
      expect(ids).toContain(old);
      for (const x of [held, done]) expect(ids).not.toContain(x);
      if (Date.now() - +lastMorning(new Date()) > 5_000) expect(ids).not.toContain(fresh);
      expect(JSON.stringify(list)).not.toContain(him.handle);
      expect(JSON.stringify(list)).not.toContain(him.id);
    });
    it('following up is a claim: the first wins; his first message is marked, and only the first', async () => {
      const t = await raise(await man(), '30 hours'), a = await pro(), b = await pro();
      expect((await Promise.all([fu.followUp(t, a.id), fu.followUp(t, b.id)])).filter((r) => r === 'yours')).toHaveLength(1);
      const who = (await cl.query(`SELECT claimed_by FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].claimed_by;
      expect(await fu.morningLine(t, who)).toBe(cfg.morning);
      await care.postCareMessage({ ticketId: t, senderId: who, text: cfg.morning });
      await care.postCareMessage({ ticketId: t, senderId: who, text: 'synthetic' });
      expect(await kinds(t)).toEqual(['morning', null]);
      expect(await fu.morningLine(t, who)).toBeNull();
    });
    it('a request from now has no morning message', async () => {
      const t = await raise(await man()), p = await pro();
      await cl.query(`UPDATE clinical.crisis_tickets SET created_at = now() + interval '1 second' WHERE id = $1`, [t]);
      await triage.claimTicket(t, p.id);
      expect(await fu.morningLine(t, p.id)).toBeNull();
      await care.postCareMessage({ ticketId: t, senderId: p.id, text: 'synthetic' });
      expect(await kinds(t)).toEqual([null]);
    });
  });

  describe('quiet after a reply (PR-16)', () => {
    it('one gentle message, only after the set time; a new one only after he has written again', async () => {
      const { him, p, t } = await talking();
      expect(await fu.sendGentle(t, p.id)).toEqual({ ok: false, reason: 'too_soon' });
      await age(t, 13);
      expect((await fu.quiet(t, p.id))).toMatchObject({ can: true, sent: null });
      const all = await Promise.all([1, 2, 3].map(() => fu.sendGentle(t, p.id)));
      expect(all.some((r) => r.ok)).toBe(true);
      expect((await kinds(t)).filter((k) => k === 'gentle')).toHaveLength(1);
      await age(t, 100);
      expect(await fu.sendGentle(t, p.id)).toEqual({ ok: false, reason: 'already_sent' });
      await care.postCareMessage({ ticketId: t, senderId: him.id, text: 'synthetic' }, async () => {});
      expect(await fu.sendGentle(t, p.id)).toEqual({ ok: false, reason: 'he_waits' }); // he wrote last: answer him
      await care.postCareMessage({ ticketId: t, senderId: p.id, text: 'synthetic' });
      await age(t, 13);
      expect(await fu.sendGentle(t, p.id)).toEqual({ ok: true });
    });
    it('he writes at the very moment it is sent: his message wins, and no gentle message goes (review finding 2)', async () => {
      const { him, p, t } = await talking();
      await age(t, 13);
      const his = await cl.connect();
      try {
        await his.query('BEGIN');
        await his.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES (gen_random_uuid(), $1, 'member', $2, '\\x00')`, [t, him.id]);
        const going = fu.sendGentle(t, p.id); // it can't see his message yet
        await new Promise((r) => setTimeout(r, 400));
        await his.query('COMMIT');
        expect(await going).toEqual({ ok: false, reason: 'he_waits' });
      } finally { his.release(); }
      expect((await kinds(t)).includes('gentle')).toBe(false);
    });
    it('another professional who takes over does not send a second one', async () => {
      const { p, t } = await talking(), q = await pro();
      await age(t, 13);
      expect((await fu.sendGentle(t, p.id)).ok).toBe(true);
      await cl.query(`UPDATE clinical.crisis_tickets SET claimed_by = $2 WHERE id = $1`, [t, q.id]);
      await age(t, 100);
      expect(await fu.sendGentle(t, q.id)).toEqual({ ok: false, reason: 'already_sent' });
    });
    it('never after he closed the conversation, never by someone who does not hold it, never before a first reply', async () => {
      const { him, p, t } = await talking();
      await age(t, 13);
      expect(await fu.sendGentle(t, (await pro()).id)).toEqual({ ok: false, reason: 'not_yours' });
      await care.closeThread(t, him.id);
      expect(await fu.sendGentle(t, p.id)).toEqual({ ok: false, reason: 'closed' });
      const t2 = await raise(await man()), p2 = await pro();
      await triage.claimTicket(t2, p2.id);
      expect(await fu.sendGentle(t2, p2.id)).toEqual({ ok: false, reason: 'he_waits' });
    });
  });

  it('he gets one neutral line in the app, only when that is on, and only for these two', async () => {
    const { him, p, t } = await talking();
    await age(t, 13);
    await fu.sendGentle(t, p.id);
    expect(await lines(him)).toEqual([]);
    c.tellHimOn = true;
    const h = await talking(); await age(h.t, 13);
    expect(await lines(h.him)).toEqual([]); // an ordinary reply sends none
    await fu.sendGentle(h.t, h.p.id);
    const got = await lines(h.him);
    expect(got).toMatchObject([{ why: 'care', ref: null }]);
    expect(got[0].text).not.toMatch(/help|safe|crisis|counsel|professional/i);
    expect((await import('../../src/lib/server/notifications')).hrefFor('care', null)).toBe('/care');
  });

  it('his page: the gentle message, then the door stays open; both pages refuse everyone else', async () => {
    const { him, p, t } = await talking(), page = await import('../../src/routes/care/+page.server');
    const load = async () => (await page.load({ locals: { session: { accountId: him.id, handle: him.handle, role: 'member' } }, url: new URL('http://x/care') } as never)) as any;
    expect((await load()).doorOpen).toBe(false);
    await age(t, 13); await fu.sendGentle(t, p.id);
    expect((await load()).doorOpen).toBe(true);
    await care.postCareMessage({ ticketId: t, senderId: him.id, text: 'synthetic' }, async () => {});
    expect((await load()).doorOpen).toBe(false);
    const f = await import('../../src/routes/expert/follow-ups/+page.server'), e = await import('../../src/routes/expert/care/[id]/+page.server');
    for (const role of ['member', 'moderator']) for (const fn of [f.load, f.actions.followUp, e.actions.gentle]) {
      const go = async () => (fn as any)({ locals: { session: { accountId: p.id, handle: p.handle, role, expertStatus: 'none', mfaEnrolled: true } }, params: { id: t }, setHeaders() {}, url: new URL('http://x/'), request: new Request('http://x', { method: 'POST', body: new FormData() }) });
      await expect(go()).rejects.toMatchObject({ status: 403 });
    }
  });
});
