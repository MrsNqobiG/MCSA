import { beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/** What an account that is going, or gone, leaves behind in the help requests (F293; found by the older crisis session, 27 Dec). Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 leaving-staff SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('an account that is going, or gone', () => {
  let owner: pg.Client, rights: typeof import('../../src/lib/server/rights'), triage: typeof import('../../src/lib/server/triage');
  const account = async (role = 'member', status = 'none') => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, ['ls_' + randomBytes(5).toString('hex'), role, status])).rows[0].id as string;
  const ticket = async (id: string) => (await owner.query('SELECT status, claimed_by, raised_by, lease_until FROM clinical.crisis_tickets WHERE id = $1', [id])).rows[0];
  /** a tier 2 request of a man who waits, held by `pro` */
  async function held(pro: string) {
    const { ticketId } = await triage.raiseTicket({ raisedBy: randomUUID(), source: 'help', hint: 'talk' });
    await owner.query('UPDATE clinical.crisis_tickets SET severity_tier = 2, status = $2, timeout_at = NULL WHERE id = $1', [ticketId, 'open']);
    expect(await triage.claimTicket(ticketId, pro)).toBe(true); expect((await ticket(ticketId)).lease_until, 'tier 2 has no time limit').toBeNull();
    return ticketId;
  }

  beforeAll(async () => {
    [rights, triage] = [await import('../../src/lib/server/rights'), await import('../../src/lib/server/triage')];
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); };
  });

  /** everybody the team's phones would hear about these requests, from the rows the alerts read */
  const events = async (id: string) => (await owner.query('SELECT kind, meta FROM clinical.ticket_events WHERE ticket_id = $1 ORDER BY at, id', [id])).rows as { kind: string; meta: Record<string, unknown> }[];
  const pros = async () => [await account('expert', 'verified'), await account('expert', 'verified')] as const;

  it('a professional asks for deletion: what he holds goes back at once, also while he is in contact, and another can take it', async () => {
    const [pro, other] = await pros(), t = await held(pro); expect(await triage.recordProgress(t, pro, 'contact')).toEqual({ ok: true });
    await rights.requestDeletion(pro);
    expect.soft(await ticket(t)).toMatchObject({ status: 'open', claimed_by: null });
    expect((await events(t)).filter((e) => e.kind === 'lease_lapsed').map((e) => e.meta)).toEqual([{ expertId: pro, reason: 'left' }]);
    expect(await triage.claimResult(t, other)).toBe('won');
  });

  it('not opened yet, or opened and read; with a tier or with none: another can take each of them straight away', async () => {
    const [pro, other] = await pros(), unread = await held(pro), read = await held(pro), none = await held(pro);
    await owner.query('UPDATE clinical.crisis_tickets SET severity_tier = NULL WHERE id = $1', [none]);
    await owner.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'decrypted', $2)`, [read, JSON.stringify({ by: pro })]); await triage.recordProgress(read, pro, 'contact');
    await rights.requestDeletion(pro); for (const t of [unread, read, none]) expect.soft(await triage.claimResult(t, other)).toBe('won');
  });

  it('it keeps its tier and its place in the queue, and the alerts start again', async () => {
    const [pro] = await pros(), two = await held(pro), { ticketId: one } = await triage.raiseTicket({ raisedBy: randomUUID(), source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(one, pro)).toBe(true); await owner.query(`UPDATE clinical.crisis_tickets SET created_at = now() - interval '3 days' WHERE id = ANY($1)`, [[one, two]]);
    const row = async (id: string) => (await owner.query('SELECT severity_tier, created_at, alert_round, status, timeout_at <= now() AS due FROM clinical.crisis_tickets WHERE id = $1', [id])).rows[0], before = [await row(one), await row(two)];
    await rights.requestDeletion(pro);
    for (const [k, id] of [one, two].entries()) expect.soft(await row(id)).toMatchObject({ severity_tier: before[k].severity_tier, created_at: before[k].created_at, alert_round: before[k].alert_round + 1 });
    expect((await row(one))).toMatchObject({ status: 'fallback', due: true }); expect((await row(two)).status).toBe('open');
  });

  it('the man: his conversation is still there to read, and no longer says that somebody has it', async () => {
    const care = await import('../../src/lib/server/care'), [pro, other] = await pros(), he = await account(), { ticketId } = await triage.raiseTicket({ raisedBy: he, source: 'help', hint: 'not_safe' });
    expect(await triage.claimTicket(ticketId, pro)).toBe(true); expect(await care.postCareMessage({ ticketId, senderId: pro, text: 'I am here.' }, async () => {})).toMatchObject({ ok: true });
    expect((await care.ownThreads(he))[0].held).toBe('yes'); await rights.requestDeletion(pro); expect((await care.ownThreads(he))[0].held).toBe('no');
    expect(await care.readCareThread({ ticketId, readerId: he, reason: 'own thread' })).toMatchObject({ ok: true, messages: [{ role: 'expert', text: 'I am here.' }] });
    expect(await triage.claimTicket(ticketId, other)).toBe(true); expect(await care.readCareThread({ ticketId, readerId: other, reason: 'took over' })).toMatchObject({ ok: true, messages: [{ text: 'I am here.' }] });
  });

  it('one step: the request can not go back, so no deletion is planned either, and he is still signed in', async () => {
    const [pro] = await pros(), t = await held(pro), n = 't_' + randomBytes(6).toString('hex');
    await owner.query(`INSERT INTO operational.sessions (id, account_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [randomBytes(32).toString('hex'), pro]);
    await owner.query(`CREATE FUNCTION clinical.${n}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'refused by the test'; END $$`);
    await owner.query(`CREATE TRIGGER ${n} BEFORE UPDATE ON clinical.crisis_tickets FOR EACH ROW WHEN (OLD.id = '${t}') EXECUTE FUNCTION clinical.${n}()`);
    try { await expect(rights.requestDeletion(pro)).rejects.toThrow(); } finally { await owner.query(`DROP TRIGGER ${n} ON clinical.crisis_tickets; DROP FUNCTION clinical.${n}()`); }
    const a = (await owner.query('SELECT deletion_requested_at AS d, (SELECT count(*)::int FROM operational.sessions WHERE account_id = $1) AS s FROM operational.accounts WHERE id = $1', [pro])).rows[0];
    expect(a).toEqual({ d: null, s: 1 }); expect((await ticket(t)).claimed_by).toBe(pro);
  });

  it('he keeps his account after all: the request does not come back to him, nor does an offer he had made of it', async () => {
    const [pro, other] = await pros(), t = await held(pro);
    await owner.query(`INSERT INTO clinical.ticket_notes (id, ticket_id, kind, by_ref, to_ref, note_enc) VALUES ($1, $2, 'handover', $3, $4, '\\x00')`, [randomUUID(), t, pro, other]);
    await rights.requestDeletion(pro); expect(await rights.cancelDeletion(pro)).toBe(true);
    expect(await ticket(t)).toMatchObject({ status: 'open', claimed_by: null });
    expect((await owner.query('SELECT answer FROM clinical.ticket_notes WHERE ticket_id = $1', [t])).rows).toEqual([{ answer: 'withdrawn' }]);
  });

  for (const [how, go] of [
    ['his approval is taken away', (id: string) => owner.query(`UPDATE operational.accounts SET expert_status = 'declined' WHERE id = $1`, [id])],
    ['his role is taken away', (id: string) => owner.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1`, [id])],
    ['his account is gone', (id: string) => owner.query('DELETE FROM operational.accounts WHERE id = $1', [id])],
    ['he had asked for deletion before this was built', (id: string) => owner.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE id = $1', [id])]
  ] as const) it(`the sweep: ${how}: the request goes back by itself, once, with two sweeps at the same moment`, async () => {
    const [pro, other] = await pros(), t = await held(pro); await go(pro);
    const told: string[][] = [], tell = async (ids: string[]) => { told.push(ids); };
    await Promise.all([triage.sweepLeavers(tell), triage.sweepLeavers(tell)]); await triage.sweepLeavers(tell);
    expect.soft(await ticket(t)).toMatchObject({ status: 'open', claimed_by: null });
    expect((await events(t)).filter((e) => e.kind === 'lease_lapsed')).toHaveLength(1); expect(told.flat().filter((x) => x === t)).toHaveLength(1);
    expect(await triage.claimResult(t, other)).toBe('won');
  });

  it('one that can not go back does not hold up the others: they go back, the failure is reported, and it is tried again', async () => {
    const two = (await pros()).slice().sort((a, b) => (a < b ? -1 : 1)), n = 't_' + randomBytes(6).toString('hex'), [bad, good] = [await held(two[0]), await held(two[1])];
    await owner.query('DELETE FROM operational.accounts WHERE id = ANY($1::uuid[])', [two]);
    // whichever of the two is looked at first: both orders are tried
    for (const [stuck, other] of [[bad, good], [good, bad]]) {
      await owner.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_at = now(), claimed_by = CASE WHEN id = $1 THEN $3::uuid ELSE $4::uuid END WHERE id IN ($1, $2)`, [bad, good, ...two]);
      await owner.query(`CREATE FUNCTION clinical.${n}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'refused by the test'; END $$`);
      await owner.query(`CREATE TRIGGER ${n} BEFORE UPDATE ON clinical.crisis_tickets FOR EACH ROW WHEN (OLD.id = '${stuck}') EXECUTE FUNCTION clinical.${n}()`);
      try { await expect(triage.sweepLeavers(async () => {})).rejects.toThrow(/1 of/); } finally { await owner.query(`DROP TRIGGER ${n} ON clinical.crisis_tickets; DROP FUNCTION clinical.${n}()`); }
      expect.soft(await ticket(other)).toMatchObject({ status: 'open', claimed_by: null }); expect((await ticket(stuck)).status).toBe('claimed');
      await triage.sweepLeavers(async () => {}); expect(await ticket(stuck)).toMatchObject({ status: 'open', claimed_by: null });
    }
  });

  it('the check: a verified professional who stays keeps what he holds, whatever else the sweep takes', async () => {
    const [pro, gone] = await pros(), his = await held(pro), t = await held(gone); await owner.query('DELETE FROM operational.accounts WHERE id = $1', [gone]);
    await triage.sweepLeavers(async () => {}); expect((await ticket(t)).claimed_by).toBeNull(); expect(await ticket(his)).toMatchObject({ status: 'claimed', claimed_by: pro });
  });

  it('the check: the accounts can not be read: nothing is taken from anybody', async () => {
    const db = await import('../../src/lib/server/db'), [pro] = await pros(), t = await held(pro), spy = vi.spyOn(db.getPool('operational'), 'query').mockImplementation((() => Promise.reject(new Error('down'))) as never);
    try { await expect(triage.sweepLeavers(async () => {})).rejects.toThrow('down'); } finally { spy.mockRestore(); }
    expect(await ticket(t)).toMatchObject({ status: 'claimed', claimed_by: pro });
  });
});
