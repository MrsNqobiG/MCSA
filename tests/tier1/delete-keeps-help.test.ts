import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * Deleting an account while a help request is open (operator, 29 Nov to 8 Dec and 26 Dec): the account goes on its day; his OWN help
 * request, and his yes to a check-in, stay with the team without his name. Everything else of his goes. Real database, synthetic words.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 delete-keeps-help SKIPPED: database not configured. Not closable on a skip.');
const DAY = 86_400_000;

describe.skipIf(!HAVE_DB)('deleting an account with a help request open', () => {
  let id: typeof import('../../src/lib/server/identity'), triage: typeof import('../../src/lib/server/triage'), care: typeof import('../../src/lib/server/care');
  let rights: typeof import('../../src/lib/server/rights'), guard: typeof import('../../src/lib/server/decrypt-guard'), desk: typeof import('../../src/lib/server/desk');
  let page: any;
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool, own: pg.Pool;
  const him = async () => {
    const r = await id.signUp({ handle: 'K_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  const purge = async (a: string) => {
    await rights.requestDeletion(a);
    return rights.purgeDueDeletions(new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY));
  };
  const row = async (t: string) => (await cl.query(`SELECT * FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0];
  const notSafe = async (a: string) => (await triage.raiseTicket({ raisedBy: a, source: 'help', hint: 'not_safe' })).ticketId;
  /** his own request, held by a professional, with a line from each */
  const talking = async () => {
    const a = await him(), p = await him(), t = await notSafe(a);
    expect(await triage.claimTicket(t, p)).toBe(true);
    expect((await care.postCareMessage({ ticketId: t, senderId: a, text: 'synthetic: his line' })).ok).toBe(true);
    expect((await care.postCareMessage({ ticketId: t, senderId: p, text: 'synthetic: our line' })).ok).toBe(true);
    return { a, p, t };
  };
  /** every column of every clinical table, looked at for his id */
  const left = async (a: string) => {
    const tables = (await cl.query(`SELECT table_name AS t FROM information_schema.tables WHERE table_schema = 'clinical' AND table_type = 'BASE TABLE'`)).rows.map((r) => r.t as string);
    const found: string[] = [];
    for (const t of tables) if ((await cl.query(`SELECT 1 FROM clinical."${t}" x WHERE to_jsonb(x)::text LIKE '%' || $1 || '%' LIMIT 1`, [a])).rowCount) found.push(t);
    return found;
  };
  const act = async (name: string, p: string, t: string, form: Record<string, string> = {}) => {
    const body = new FormData();
    for (const [k, v] of Object.entries({ why: 'synthetic reason', text: 'synthetic', ref: randomUUID(), ...form })) body.set(k, v);
    const r = await page.actions[name]({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t }, request: new Request('http://x', { method: 'POST', body }) });
    return r.data ?? r;
  };

  beforeAll(async () => {
    [id, triage, care, rights, guard, desk, page] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/triage'), import('../../src/lib/server/care'), import('../../src/lib/server/rights'),
      import('../../src/lib/server/decrypt-guard'), import('../../src/lib/server/desk'), import('../../src/routes/expert/care/[id]/+page.server')]);
    [op, cl, au, own] = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
  });
  beforeEach(() => guard._resetForTests());
  afterAll(async () => { guard?._setOverallCeilingForTests(null); await Promise.all([op, cl, au, own].map((p) => p?.end())); });

  it('his account goes on its day, and his open request stays where it was in the queue, without his name', async () => {
    const a = await him(), t = await notSafe(a), was = await row(t);
    expect((await purge(a)).purged).toContain(a);
    expect((await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [a])).rowCount).toBe(0);
    expect(await row(t)).toEqual({ ...was, raised_by: null, owner_gone_at: expect.any(Date) });
    expect(await left(a)).toEqual([]);
  });

  it('the disk will not let his papers go: his clinical records are gone all the same, his papers and his closed account wait, and the next run finishes', async () => {
    const papers = fs.mkdtempSync(path.join(os.tmpdir(), 'papers-')); vi.stubEnv('CREDENTIAL_DIR', papers); // a folder of this test's own
    const due = new Date(Date.now() + (rights.deletionGraceDays() + 1) * DAY);
    const a = await him(), t = await notSafe(a), handle = (await op.query(`SELECT handle FROM operational.accounts WHERE id = $1`, [a])).rows[0].handle as string;
    await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, '\\x00', 'app')`, [a]);
    const dir = path.join(papers, a), paper = path.join(dir, 'synthetic.pdf'); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(paper, '%PDF-synthetic');
    await rights.requestDeletion(a);
    const real = fs.rmSync, broken = vi.spyOn(fs, 'rmSync').mockImplementation((...x: Parameters<typeof fs.rmSync>) => { if (String(x[0]).includes(a)) throw Object.assign(new Error('synthetic: the disk refuses'), { code: 'EIO' }); return real(...x); });
    try { expect((await rights.purgeDueDeletions(due)).purged).not.toContain(a); } finally { broken.mockRestore(); }
    expect(await left(a), 'nothing of his health is held up by the disk').toEqual([]); expect((await row(t)).raised_by).toBeNull();
    expect(fs.existsSync(paper)).toBe(true);
    expect((await op.query(`SELECT purge_started_at IS NOT NULL AS shut FROM operational.accounts WHERE id = $1`, [a])).rows).toEqual([{ shut: true }]);
    expect(await rights.cancelDeletion(a), 'too late to keep it').toBe(false); expect(await (await import('../../src/lib/server/auth')).signIn(handle, 'correct horse battery'), 'and nobody can sign in to it').toBeNull();
    expect((await rights.purgeDueDeletions(due)).purged).toContain(a);
    expect(fs.existsSync(dir)).toBe(false); expect((await op.query(`SELECT 1 FROM operational.accounts WHERE id = $1`, [a])).rowCount).toBe(0); expect((await row(t)).raised_by).toBeNull();
    expect((await au.query(`SELECT 1 FROM audit.log WHERE event_type = 'subject.deleted' AND meta->>'accountRef' = $1`, [a])).rowCount).toBe(1);
    vi.unstubAllEnvs(); real(papers, { recursive: true, force: true });
  });

  it('a request without a severity that he raised himself stays too; a yes to a check-in stays', async () => {
    const a = await him(), t = (await triage.raiseTicket({ raisedBy: a, source: 'manual' })).ticketId;
    const yes = (await triage.raiseTicket({ raisedBy: a, source: 'manual', hint: 'check_in_yes' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET derived_from = $2 WHERE id = $1`, [yes, triage.CHECK_IN]);
    await purge(a);
    expect((await row(t)).raised_by).toBeNull();
    expect((await row(yes)).raised_by).toBeNull();
  });

  it('what he did not raise himself goes with him, and so does a request that was closed', async () => {
    const a = await him(), auto = [];
    for (const source of ['checkin', 'composer', 'dm'] as const) auto.push((await triage.raiseTicket({ raisedBy: a, source })).ticketId);
    const shut = await notSafe(a);
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [shut]);
    await purge(a);
    for (const t of [...auto, shut]) expect(await row(t)).toBeUndefined();
    expect(await left(a)).toEqual([]);
  });

  it('the lines in a kept request stay, with a blank mark where his id was; ours keep the professional', async () => {
    const { a, p, t } = await talking();
    await purge(a);
    const m = (await cl.query(`SELECT sender_role, sender_ref FROM clinical.care_messages WHERE ticket_id = $1 ORDER BY created_at, id`, [t])).rows;
    expect(m).toEqual([{ sender_role: 'member', sender_ref: rights.NIL_REF }, { sender_role: 'expert', sender_ref: p }]);
    expect(await left(a)).toEqual([]);
  });

  it('a request closed while the purge runs is judged as it is then: gone with him, never half kept', async () => {
    const { a, t } = await talking(), c = await cl.connect();
    await c.query('BEGIN');
    await c.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]);
    const run = purge(a);
    await new Promise((r) => setTimeout(r, 400));
    await c.query('COMMIT'); c.release();
    expect((await run).purged).toContain(a);
    expect(await row(t)).toBeUndefined();
    expect(await left(a)).toEqual([]);
  });

  it('the professional who holds it can read it with a reason, logged as today, and nobody can write in it', async () => {
    const { a, p, t } = await talking();
    await purge(a);
    const d = await page.load({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, params: { id: t } });
    expect(d).toMatchObject({ deleted: true, quiet: null, suggest: null });
    expect((await act('read', p, t, { why: '' })).messages).toBeUndefined();
    const seen = await act('read', p, t);
    expect(seen.messages.map((m: { role: string; text: string }) => [m.role, m.text])).toEqual([['member', 'synthetic: his line'], ['expert', 'synthetic: our line']]);
    expect(seen.handle).toBeUndefined();
    const logged = (await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type IN ('clinical.decrypt', 'clinical.care_read') AND meta->>'ticketId' = $2`, [p, t])).rows;
    expect(logged.map((r) => r.event_type).sort()).toEqual(['clinical.care_read', 'clinical.decrypt']);
    expect(logged.every((r) => r.meta.reason === 'synthetic reason')).toBe(true);

    expect((await act('reply', p, t)).message).toContain('He deleted his account');
    expect((await act('gentle', p, t)).message).toContain('He deleted his account');
    for (const senderId of [p, a, rights.NIL_REF]) expect((await care.postCareMessage({ ticketId: t, senderId, text: 'synthetic' })).ok).toBe(false);
    expect((await cl.query(`SELECT count(*)::int n FROM clinical.care_messages WHERE ticket_id = $1`, [t])).rows[0].n).toBe(2);
    expect((await desk.deskTicket(t, p))?.route).toBe('deleted');
  });

  it('nobody else can read it: not another professional, not one whose claim ran out, not the blank mark', async () => {
    const { a, p, t } = await talking(), other = await him();
    await purge(a);
    const read = (readerId: string) => care.readCareThread({ ticketId: t, readerId, reason: 'synthetic' });
    for (const who of [other, a, rights.NIL_REF]) expect((await read(who)).ok).toBe(false);
    await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
    expect((await read(p)).ok).toBe(false);
  });

  describe('its alerts (supervisor, 26 Dec: alerts nobody can act on teach people to ignore the real ones)', () => {
    let outbox: typeof import('../../src/lib/server/alert-outbox'), onCall: typeof import('../../src/lib/server/on-call');
    const was = process.env.ALERT_SENDER;
    beforeAll(async () => { process.env.ALERT_SENDER = 'fake'; [outbox, onCall] = await Promise.all([import('../../src/lib/server/alert-outbox'), import('../../src/lib/server/on-call')]); });
    afterAll(() => { if (was === undefined) delete process.env.ALERT_SENDER; else process.env.ALERT_SENDER = was; });
    const pro = async (backup = false) => {
      const p = await him();
      await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p]);
      await op.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, $2, true)`, [p, backup]);
      return p;
    };
    const off = (...ids: string[]) => op.query(`UPDATE operational.on_call SET active = false WHERE account_id = ANY($1::uuid[])`, [ids]);
    const later = (s: number) => new Date(Date.now() + s * 1000);
    const sent = async (t: string, who: string) => (await cl.query(`SELECT step, round FROM clinical.alert_outbox WHERE ticket_id = $1 AND recipient = $2 AND status = 'sent' ORDER BY id`, [t, who])).rows.map((r) => r.step as string);
    const told = (t: string) => outbox._fakeSent().filter((d) => d.ticketIds.includes(t)).length;

    it('an urgent one gets its alert and the backup alert once, and is never reminded of again; one that still has a man is', async () => {
      const p = await pro(), b = await pro(true), a = await him(), t = await notSafe(a), other = await notSafe(await him());
      await purge(a);
      await outbox.outboxTick();
      expect(await sent(t, p)).toEqual(['push']); expect(await sent(t, b)).toEqual([]);
      await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = now() - interval '1 second' WHERE id = ANY($1::uuid[])`, [[t, other]]);
      await triage.sweepTimeouts();
      await outbox.outboxTick();
      expect(await sent(t, b), 'the backup hears of it once').toEqual(['backup']);
      await outbox.outboxTick(later(130)); // the last step of its round
      const n = told(t), m = told(other);
      for (const s of [700, 1400, 90_000]) await outbox.outboxTick(later(s));
      expect(told(t), 'nobody is reminded').toBe(n);
      expect(told(other), 'the check: a man who can be reached is not forgotten').toBeGreaterThan(m);
      expect((await row(t)).status, 'it still waits on the list').toBe('fallback');
      await off(p, b);
    });

    it('a claim on it that runs out, or is given back, starts no new round', async () => {
      const p = await pro(), b = await pro(true), { a, p: holder, t } = await talking();
      await purge(a);
      await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]);
      await triage.sweepTimeouts(); await outbox.outboxTick(); await outbox.outboxTick(later(130));
      expect((await row(t)).status).toBe('fallback');
      const n = told(t), round = (await row(t)).alert_round;
      for (let i = 0; i < 2; i++) {
        expect(await triage.claimTicket(t, holder)).toBe(true);
        if (i) expect(await triage.handBack(t, holder, 'gave_back')).not.toBeNull();
        else { await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]); await triage.sweepTimeouts(); }
        await outbox.outboxTick(later(200 + i * 800));
      }
      expect(told(t)).toBe(n); expect((await row(t)).alert_round).toBe(round);
      await off(p, b);
    });

    it('a reminder that was waiting to go when his name came off never goes', async () => {
      const p = await pro(), a = await him(), t = await notSafe(a);
      await outbox.outboxTick();
      await cl.query(`INSERT INTO clinical.alert_outbox (ticket_id, round, recipient, step, slot, status) VALUES ($1, 0, $2, 'remind', 1, 'pending')`, [t, p]);
      await purge(a);
      const n = told(t); await outbox.outboxTick();
      expect(told(t)).toBe(n);
      await off(p);
    });

    const yes = async (a: string) => {
      const t = (await triage.raiseTicket({ raisedBy: a, source: 'manual', hint: 'check_in_yes' })).ticketId;
      await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = NULL WHERE id <> $1`, [t]); // what other tests left
      await cl.query(`UPDATE clinical.crisis_tickets SET derived_from = $2 WHERE id = $1`, [t, triage.CHECK_IN]);
      return t;
    };
    const soon = (t: string) => cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = LEAST(phones_again_at, now()) WHERE id = $1`, [t]);
    it('a kept yes to a check-in: told until a phone has really taken it, then never again', async () => {
      const p = await pro(), a = await him(), t = await yes(a), tries: string[] = [];
      let takes = false; const phone = async (who: string) => { tries.push(who); return takes; };
      await onCall.tellOfRequests([t], phone); expect(tries).toContain(p);
      await purge(a);
      for (const n of [1, 2]) { tries.length = 0; await soon(t); await onCall.retryPhones(phone); expect(tries, 'no phone took it yet: ' + n).toContain(p); }
      takes = true; tries.length = 0; await soon(t); await onCall.retryPhones(phone); expect(tries).toContain(p);
      expect((await row(t)).phones_again_at).toBeNull();
      tries.length = 0; await onCall.tellOfRequests([t], phone); await onCall.retryPhones(phone); expect(tries).toEqual([]);
      expect((await row(t)).status).toBe('open');
      await off(p);
    });
    it('a kept yes that a phone took before he went is not told again; one that waited while nobody was on call is told when somebody is', async () => {
      const seeded = (await op.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id as string);
      const a = await him(), t = await yes(a), tries: string[] = [], phone = async (who: string) => { tries.push(who); return true; };
      await onCall.tellOfRequests([t], phone); expect(tries).toEqual([]);
      await purge(a);
      const p = await pro();
      await soon(t); await onCall.retryPhones(phone); expect(tries).toEqual([p]);
      const b = await him(), u = await yes(b);
      await onCall.tellOfRequests([u], phone); await purge(b); tries.length = 0;
      expect((await row(u)).phones_again_at).toBeNull();
      await onCall.tellOfRequests([u], phone); expect(tries).toEqual([]);
      await off(p); await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [seeded]);
    });
    it('an urgent one: a send that fails, or nobody on call, does not count as its round', async () => {
      const seeded = (await op.query(`UPDATE operational.on_call SET active = false WHERE active RETURNING account_id`)).rows.map((r) => r.account_id as string);
      const a = await him(), t = await notSafe(a);
      await purge(a); await outbox.outboxTick(); expect(told(t), 'nobody on call: only admins are left to tell, later').toBe(0);
      const p = await pro();
      process.env.ALERT_SENDER = 'none'; await outbox.outboxTick(); expect(await sent(t, p)).toEqual([]);
      process.env.ALERT_SENDER = 'fake'; await outbox.outboxTick(); expect(await sent(t, p)).toEqual(['push']);
      await outbox.outboxTick(later(130)); const n = told(t);
      await outbox.outboxTick(later(5000)); expect(told(t)).toBe(n);
      await off(p); await op.query(`UPDATE operational.on_call SET active = true WHERE account_id = ANY($1::uuid[])`, [seeded]);
    });
    it('somebody held it when the account went, and that claim runs out: one round, and only one', async () => {
      const p = await pro(), { a, p: holder, t } = await talking();
      const lapse = async () => { await cl.query(`UPDATE clinical.crisis_tickets SET lease_until = now() - interval '1 second' WHERE id = $1`, [t]); return triage.sweepTimeouts(); };
      await outbox.outboxTick(); expect(await sent(t, p), 'claimed before anybody was told').toEqual([]);
      await purge(a); const round = (await row(t)).alert_round;
      await lapse(); await outbox.outboxTick();
      expect((await row(t)).alert_round).toBe(round + 1); expect(await sent(t, p)).toEqual(['push']);
      expect(await triage.claimTicket(t, holder)).toBe(true); await lapse(); await outbox.outboxTick(later(5)); await outbox.outboxTick(later(5000));
      expect((await row(t)).alert_round).toBe(round + 1); expect((await sent(t, p)).filter((s) => s !== 'sms')).toEqual(['push']);
      await off(p);
    });
    it('the same for a kept yes somebody held', async () => {
      const p = await pro(), holder = await pro(), a = await him(), t = await yes(a), tries: string[] = [], phone = async (who: string) => { tries.push(who); return true; };
      await onCall.tellOfRequests([t], phone);
      const lapse = async () => {
        await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now(), lease_until = now() - interval '1 second' WHERE id = $1`, [t, holder]);
        await triage.sweepTimeouts(); expect((await row(t)).status).toBe('open');
        await cl.query(`UPDATE clinical.crisis_tickets SET phones_again_at = NULL WHERE id = $1`, [t]);
        tries.length = 0; await onCall.tellOfRequests([t], phone);
      };
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2 WHERE id = $1`, [t, holder]);
      await purge(a);
      await lapse(); expect(tries).toContain(p);
      await lapse(); expect(tries).toEqual([]);
      await off(p, holder);
    });

    it('the list says he deleted his account, and the admin page counts it', async () => {
      const count = async () => ((await (await import('../../src/routes/admin/+page.server')).load({ locals: { session: { accountId: randomUUID(), role: 'admin', expertStatus: 'none', mfaEnrolled: true } }, setHeaders: () => {} } as never)) as { keptOpen: number }).keptOpen;
      const before = await count(), a = await him(), t = await notSafe(a), shut = await notSafe(a);
      await purge(a);
      expect(await count()).toBe(before + 2);
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [shut]);
      expect(await count()).toBe(before + 1);
      const p = await him(), q = (await import('../../src/routes/expert/+page.server')).load;
      const found: { id: string; gone: boolean }[] = [];
      for (let page = 1, pages = 1; page <= pages; page++) {
        const d = (await q({ locals: { session: { accountId: p, role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, url: new URL(`http://x/expert?page=${page}`), setHeaders: () => {} } as never)) as any;
        pages = d.queue.pages; found.push(...d.tickets);
      }
      expect(found.find((x) => x.id === t)).toMatchObject({ gone: true });
    });
  });

  describe('once the deletion has begun (operator, 8 Dec: "Refuse sign-in")', () => {
    const begun = (a: string) => op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days', purge_started_at = now() WHERE id = $1`, [a]);
    it('no sign-in, no recovery, no open session and no change of mind; the answers never say why', async () => {
      const auth = await import('../../src/lib/server/auth'), pass = 'a long passphrase here', h = 'pg_' + randomUUID().slice(0, 8);
      const r = await id.signUp({ handle: h, passphrase: pass, role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) as { accountId: string; sessionId: string; recoveryCodes: string[] };
      expect(await auth.getSession(r.sessionId), 'the check: before').not.toBeNull();
      expect(await auth.authenticate(h, pass)).not.toBeNull();
      await begun(r.accountId);
      expect(await auth.getSession(r.sessionId)).toBeNull();
      expect(await auth.authenticate(h, pass)).toBeNull();
      expect(await id.recoverWithCode({ handle: h, code: r.recoveryCodes[0], newPassphrase: 'another long passphrase' })).toEqual({ ok: false });
      expect(await rights.cancelDeletion(r.accountId)).toBe(false);
      expect((await op.query(`SELECT deletion_requested_at FROM operational.accounts WHERE id = $1`, [r.accountId])).rows[0].deletion_requested_at).not.toBeNull();
    });
    it('what was still on its way when it began does not stay under his id', async () => {
      const a = await him(), late: string[] = [];
      const inTime = await notSafe(a);
      const wait = await op.connect(); // his row is held just before the last step, so a request lands after his records were cleared
      try {
        await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days' WHERE id = $1`, [a]);
        await wait.query('BEGIN'); await wait.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) SELECT account_id, purpose, granted, wording_version FROM operational.consent_records WHERE account_id = $1 LIMIT 1`, [a]);
        const run = rights.purgeDueDeletions();
        await expect.poll(async () => (await row(inTime)).raised_by, { timeout: 10_000 }).toBeNull();
        late.push(await notSafe(a));
        await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) SELECT $1, mood_enc, source FROM clinical.checkins LIMIT 1`, [a]).catch(() => {});
        await wait.query('COMMIT');
        expect((await run).purged).toContain(a);
      } finally { wait.release(); }
      expect(await row(late[0])).toMatchObject({ raised_by: null, status: 'broadcast', owner_gone_at: expect.any(Date) });
      expect((await cl.query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1`, [a])).rowCount).toBe(0);
    });
    it('F294: the server closes the door, waits, and only then erases: what lands after that does not keep his id', async () => {
      const auth = await import('../../src/lib/server/auth'), handle = 'K_' + randomBytes(5).toString('hex'), mins = rights.purgeSettleMinutes();
      expect(mins).toBeGreaterThan(0);
      const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed');
      const a = r.accountId; await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days' WHERE id = $1`, [a]);
      const session = await auth.createSession(a); expect((await auth.getSession(session))?.accountId).toBe(a);
      expect((await rights.purgeDueDeletions(new Date(), mins)).purged).not.toContain(a);
      expect(await auth.signIn(handle, 'correct horse battery')).toBeNull(); expect(await auth.getSession(session)).toBeNull(); expect(await rights.cancelDeletion(a)).toBe(false);
      const late = await notSafe(a);
      expect((await rights.purgeDueDeletions(new Date(), mins)).purged, 'still settling').not.toContain(a);
      await op.query(`UPDATE operational.accounts SET purge_started_at = purge_started_at - make_interval(mins => $2) WHERE id = $1`, [a, mins]);
      expect((await rights.purgeDueDeletions(new Date(), mins)).purged).toContain(a);
      expect(await row(late)).toMatchObject({ raised_by: null, status: 'broadcast', owner_gone_at: expect.any(Date) });
    });
    it('F313: from then on nothing is left to sign in with, so an older version of the app, which does not know the mark, lets nobody in either; the wait starts once', async () => {
      const handle = 'K_' + randomBytes(5).toString('hex'), mins = rights.purgeSettleMinutes(), other = await him();
      const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed');
      const a = r.accountId, ways = ['sessions', 'recovery_codes', 'webauthn_credentials', 'webauthn_challenges'];
      for (const who of [a, other]) {
        await own.query(`INSERT INTO operational.webauthn_credentials (id, account_id, public_key, counter) VALUES ($1, $2, '\\x00', 0)`, [randomUUID(), who]);
        await own.query(`INSERT INTO operational.webauthn_challenges (account_id, purpose, challenge) VALUES ($1, 'register', 'synthetic')`, [who]);
        await own.query(`UPDATE operational.accounts SET mfa_totp_enc = '\\x00' WHERE id = $1`, [who]);
      }
      const left = async (who: string) => { const n: Record<string, number> = {}; for (const t of ways) n[t] = Number((await own.query(`SELECT count(*) FROM operational.${t} WHERE account_id = $1`, [who])).rows[0].count); return n; };
      const acc = async (who: string) => (await own.query(`SELECT pass_hash, mfa_totp_enc, purge_started_at, deletion_requested_at FROM operational.accounts WHERE id = $1`, [who])).rows[0];
      const before = await left(other); for (const t of ways) expect((await left(a))[t], t).toBeGreaterThan(0);
      await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '60 days' WHERE id = $1`, [a]);
      expect((await rights.purgeDueDeletions(new Date(), mins)).purged).not.toContain(a);
      expect(await left(a)).toEqual({ sessions: 0, recovery_codes: 0, webauthn_credentials: 0, webauthn_challenges: 0 });
      const argon2 = (await import('argon2')).default, shut = await acc(a);
      expect(await argon2.verify(shut.pass_hash, 'correct horse battery'), 'a hash that can be checked, of words nobody has').toBe(false);
      expect(shut.mfa_totp_enc).toBeNull(); expect(shut.deletion_requested_at, 'an older version finishes it by this').not.toBeNull();
      await rights.purgeDueDeletions(new Date(), mins); expect((await acc(a)).purge_started_at).toEqual(shut.purge_started_at);
      expect(await left(other), 'nobody else loses anything').toEqual(before); expect((await acc(other)).mfa_totp_enc).not.toBeNull();
    });
    it('F294: what his pages say stays true while the account is settling: no page says it is already deleted', async () => {
      const { readFileSync } = await import('node:fs'), page = readFileSync('src/routes/settings/keep-account/+page.svelte', 'utf8');
      expect(page).toContain('It will be deleted after <b>'); expect(page).toContain('can go at any time now'); expect(page).toContain('We had started deleting it just before you pressed');
      expect(page).not.toMatch(/It was deleted|Your account is gone/);
    });
    it('F294: the server itself uses that wait', async () => {
      const { readFileSync } = await import('node:fs');
      expect(readFileSync('src/hooks.server.ts', 'utf8')).toContain('purgeDueDeletions(new Date(), purgeSettleMinutes())');
    });
    it('one account that will not go does not hold back the others, and is tried again', async () => {
      const bad = await him(), good = await him();
      await own.query(`CREATE TABLE IF NOT EXISTS operational.zz_holds (account_id uuid REFERENCES operational.accounts(id))`);
      await own.query(`INSERT INTO operational.zz_holds VALUES ($1)`, [bad]);
      try {
        await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - (CASE WHEN id = $1 THEN 61 ELSE 60 END) * interval '1 day' WHERE id = ANY($2::uuid[])`, [bad, [bad, good]]);
        const said: string[] = [], spy = vi.spyOn(console, 'error').mockImplementation((l: unknown) => { said.push(String(l)); });
        const r = await rights.purgeDueDeletions().finally(() => spy.mockRestore());
        expect(r.purged).toContain(good); expect(r.purged).not.toContain(bad); expect(r.failed).toBeGreaterThanOrEqual(1);
        const line = JSON.parse(said.find((l) => l.includes('deletion_sweep_failed'))!);
        expect(line.reason, 'the database\'s own code for it: a foreign key still points at him').toBe('23503'); expect(said.join()).not.toContain(bad); expect(said.join()).not.toContain('zz_holds');
        expect(await rights.cancelDeletion(bad), 'part of his records has gone: too late to keep it').toBe(false);
        await own.query(`DELETE FROM operational.zz_holds`);
        expect((await rights.purgeDueDeletions()).purged).toContain(bad);
      } finally { await own.query(`DROP TABLE IF EXISTS operational.zz_holds`); }
    });
  });

  it('a request that never had a name has no messages page', async () => {
    const p = await him(), t = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.claimTicket(t, p)).toBe(true);
    expect(await care.careHeldBy(t, p)).toBeNull();
    expect((await desk.deskTicket(t, p))?.route).toBe('no_name');
  });
});
