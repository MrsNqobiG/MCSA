import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F302: which staff account is the clinical lead, as one server setting (operator, 27 Dec: "make this a variable for the app"). Empty: exactly
 * as before. Set: the lead AND the active admins. A setting that does not work never loses or delays an alert. Real database, fake sender.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 clinical-lead SKIPPED: database not configured. Not closable on a skip.');
const KEY = 'CLINICAL_LEAD_ACCOUNT';

describe.skipIf(!HAVE_DB)('the clinical lead, as a setting', () => {
  let owner: pg.Client, triage: typeof import('../../src/lib/server/triage'), outbox: typeof import('../../src/lib/server/alert-outbox'), lead: typeof import('../../src/lib/server/clinical-lead');
  const account = async (role: string, status = 'none') => { const handle = 'cl_' + randomBytes(5).toString('hex'); return { handle, id: (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string }; };
  /** who is escalated to for a new urgent request that nobody takes, and what the fake sender delivered to them in that tick */
  async function escalated() {
    const { ticketId } = await triage.raiseTicket({ raisedBy: randomUUID(), source: 'help', hint: 'not_safe' }); outbox._resetFakeSent();
    await outbox.outboxTick(new Date(Date.now() + (outbox.alertTimings().escalateAfterSeconds + 5) * 1000));
    const who = (await owner.query(`SELECT recipient FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'escalate'`, [ticketId])).rows.map((r) => r.recipient as string).sort();
    const pushes = outbox._fakeSent().filter((d) => d.channel === 'push' && d.ticketIds.includes(ticketId)).map((d) => d.recipient);
    await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticketId]);
    return { who, pushes };
  }
  const admins = async () => (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'admin' AND deletion_requested_at IS NULL`)).rows.map((r) => r.id as string).sort();

  beforeAll(async () => {
    process.env.ALERT_SENDER = 'fake';
    [triage, outbox, lead] = [await import('../../src/lib/server/triage'), await import('../../src/lib/server/alert-outbox'), await import('../../src/lib/server/clinical-lead')];
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); await account('admin');
    return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'cl\\_%'`); await owner.end(); };
  });
  afterEach(() => { delete process.env[KEY]; });

  it('empty, or only spaces: the active admins, exactly as before', async () => {
    for (const v of [undefined, '', '  ']) { if (v === undefined) delete process.env[KEY]; else process.env[KEY] = v; expect((await escalated()).who).toEqual(await admins()); expect(await lead.clinicalLead()).toEqual({ state: 'none' }); }
  });

  it('a verified professional: that account AND the admins, one message each', async () => {
    const a = await account('expert', 'verified'); process.env[KEY] = ` ${a.id.toUpperCase()} `;
    const r = await escalated(); expect(r.who).toEqual([...(await admins()), a.id].sort()); expect(r.pushes.filter((x) => x === a.id)).toHaveLength(1);
    expect(await lead.clinicalLead()).toMatchObject({ state: 'ok', handle: a.handle });
  });

  it('the lead is also an admin, or also on call: one message, not two', async () => {
    const a = await account('admin'), p = await account('expert', 'verified'); await owner.query(`INSERT INTO operational.on_call (account_id, is_backup, active) VALUES ($1, false, true)`, [p.id]);
    for (const x of [a, p]) { process.env[KEY] = x.id; const r = await escalated(); expect(r.who.filter((y) => y === x.id)).toHaveLength(1); expect(r.pushes.filter((y) => y === x.id)).toHaveLength(1); expect((await lead.clinicalLead()).state).toBe('ok'); }
  });

  it('a value that does not work: the admins are still told, in the same tick, and the setting reads as broken', async () => {
    const all = await admins();
    for (const v of ['not an account', "'; DROP TABLE x --", randomUUID(), (await account('member')).id, (await account('moderator')).id, (await account('expert', 'pending')).id, (await account('expert', 'declined')).id]) {
      process.env[KEY] = v; expect((await escalated()).who, v).toEqual(all); expect(await lead.clinicalLead(), v).toEqual({ state: 'broken' });
    }
  });

  it('it worked, and then the account goes, loses its approval or its role: the admins are still told, and it reads as broken', async () => {
    for (const sql of ['deletion_requested_at = now()', `expert_status = 'declined'`, `role = 'member', expert_status = 'none'`]) {
      const a = await account('expert', 'verified'); process.env[KEY] = a.id; expect((await escalated()).who).toContain(a.id);
      await owner.query(`UPDATE operational.accounts SET ${sql} WHERE id = $1`, [a.id]); expect((await escalated()).who, sql).toEqual(await admins()); expect((await lead.clinicalLead()).state, sql).toBe('broken');
    }
  });

  it('it is reminded like the admins while the request still waits', async () => {
    const a = await account('expert', 'verified'); process.env[KEY] = a.id; const { ticketId } = await triage.raiseTicket({ raisedBy: randomUUID(), source: 'help', hint: 'not_safe' });
    await outbox.outboxTick(new Date(Date.now() + (outbox.alertTimings().remindEverySeconds + 5) * 1000));
    expect((await owner.query(`SELECT 1 FROM clinical.alert_outbox WHERE ticket_id = $1 AND step = 'remind' AND recipient = $2`, [ticketId, a.id])).rowCount).toBe(1);
    await owner.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticketId]);
  });

  it('the admin home page says which it is and names nobody; who it is stands on one admin page; a professional’s page says only that nobody is named', async () => {
    const page = await import('../../src/routes/admin/+page.server'), one = await import('../../src/routes/admin/unreachable/+page.server'), me = await account('admin'), a = await account('expert', 'verified');
    const load = async (from: { load: unknown } = page) => (await (from.load as (e: never) => unknown)({ locals: { session: { id: 's', accountId: me.id, handle: me.handle, role: 'admin', expertStatus: 'none', mfaEnrolled: true } }, setHeaders: () => {} } as never) as unknown as { lead: unknown }).lead;
    expect(await load()).toEqual({ state: 'none' }); expect(await load(one)).toBe('');
    process.env[KEY] = randomUUID(); expect(await load()).toEqual({ state: 'broken' }); expect(await load(one)).toBe('');
    process.env[KEY] = a.id; expect(await load()).toEqual({ state: 'ok', phone: false }); expect(await load(one)).toBe(a.handle);
    expect(JSON.stringify(await load())).not.toContain(a.id); expect(await lead.leadNamed()).toBe(true); process.env[KEY] = randomUUID(); expect(await lead.leadNamed()).toBe(false);
  });

  it('it signs nothing: the clinical rules stay unsigned, and the gate that needs signatures stays shut', async () => {
    const { checkClinicalRules, CLINICAL_FILES } = await import('../../src/lib/clinical-signature.js'), { readFileSync } = await import('node:fs');
    process.env[KEY] = (await account('expert', 'verified')).id;
    const sets = CLINICAL_FILES.map((file: string) => ({ file, ruleSet: JSON.parse(readFileSync(file.startsWith('config/') ? file : `config/${file}`, 'utf8')) }));
    expect(checkClinicalRules('demo', sets).unsigned).toBe(true); expect(() => checkClinicalRules('enforce', sets)).toThrow('REFUSING TO START');
  });

  it('the accounts can not be read for the page: broken is not claimed, and nothing throws', async () => {
    const { getPool } = await import('../../src/lib/server/db'); process.env[KEY] = randomUUID();
    const spy = vi.spyOn(getPool('operational'), 'query').mockImplementation((() => Promise.reject(new Error('down'))) as never);
    try { expect(await lead.clinicalLead()).toEqual({ state: 'unknown' }); } finally { spy.mockRestore(); }
  });
});
