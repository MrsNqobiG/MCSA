import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/crisis-desk.v0.json';

/**
 * Closing a request nobody can reach (operator, 6 and 8 Dec): an admin, with a typed reason, only when the man cannot be reached here (no
 * name, or his account is deleted), nobody holds it or recorded contact, its alerts have all gone out, and a wait has passed after that.
 * Its switch is off. Real database, synthetic words.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 close-unreachable SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('closing a request nobody can reach', () => {
  let u: typeof import('../../src/lib/server/unreachable'), triage: typeof import('../../src/lib/server/triage'), id: typeof import('../../src/lib/server/identity'), page: any;
  let cl: pg.Pool, au: pg.Pool;
  const admin = randomUUID(), was = cfg.adminClose.on, hours = cfg.adminClose.waitHours;
  const row = async (t: string) => (await cl.query(`SELECT * FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0];
  /** every date of it moved back, as if that much time had passed */
  const age = async (t: string, h: number) => {
    await cl.query(`UPDATE clinical.crisis_tickets SET created_at = created_at - make_interval(hours => $2), round_started_at = round_started_at - make_interval(hours => $2), owner_gone_at = owner_gone_at - make_interval(hours => $2), phones_took_at = phones_took_at - make_interval(hours => $2) WHERE id = $1`, [t, h]);
    await cl.query(`UPDATE clinical.ticket_events SET at = at - make_interval(hours => $2) WHERE ticket_id = $1`, [t, h]).catch(() => own.query(`UPDATE clinical.ticket_events SET at = at - make_interval(hours => $2) WHERE ticket_id = $1`, [t, h]));
    await cl.query(`UPDATE clinical.alert_outbox SET sent_at = sent_at - make_interval(hours => $2) WHERE ticket_id = $1`, [t, h]);
  };
  const sent = (t: string, step: string, status = 'sent') => cl.query(
    `INSERT INTO clinical.alert_outbox (ticket_id, round, recipient, step, slot, status, sent_at) SELECT id, alert_round, $2, $3, 0, $4, now() FROM clinical.crisis_tickets WHERE id = $1`, [t, randomUUID(), step, status]);
  let own: pg.Pool;
  const urgent = async () => (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
  /** an urgent one without a name, whose own round and backup round have both gone, long ago */
  const spent = async (h = hours + 1) => {
    const t = await urgent();
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'fallback' WHERE id = $1`, [t]);
    await sent(t, 'push'); await sent(t, 'backup'); await age(t, h);
    return t;
  };
  const close = (t: string, reason = 'synthetic: nobody can write to him') => u.closeUnreachable({ id: t, adminId: admin, reason });

  beforeAll(async () => {
    [u, triage, id, page] = await Promise.all([import('../../src/lib/server/unreachable'), import('../../src/lib/server/triage'), import('../../src/lib/server/identity'), import('../../src/routes/admin/unreachable/+page.server')]);
    [cl, au, own] = ['CLINICAL', 'AUDIT', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
  });
  beforeEach(() => { cfg.adminClose.on = true; });
  afterAll(async () => { cfg.adminClose.on = was; await Promise.all([cl, au, own].map((p) => p?.end())); });

  it('ships switched off, and then closes nothing', async () => {
    expect(was).toBe(false);
    const t = await spent(); cfg.adminClose.on = false;
    expect(await close(t)).toEqual({ ok: false, reason: 'off' }); expect((await row(t)).status).toBe('fallback');
  });

  it('both rounds went out and the wait has passed: closed as not_reachable, the reason sealed, and logged with ids only', async () => {
    const t = await spent();
    expect(await close(t)).toEqual({ ok: true });
    expect(await row(t)).toMatchObject({ status: 'closed', claimed_by: null });
    const n = (await cl.query(`SELECT outcome, by_ref, note_enc FROM clinical.ticket_notes WHERE ticket_id = $1`, [t])).rows;
    expect(n).toEqual([expect.objectContaining({ outcome: 'not_reachable', by_ref: admin })]); expect(n[0].note_enc.toString('latin1')).not.toContain('synthetic');
    expect((await cl.query(`SELECT 1 FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'closed'`, [t])).rowCount).toBe(1);
    const a = (await au.query(`SELECT to_jsonb(e)::text AS e FROM audit.log e WHERE to_jsonb(e)::text LIKE '%' || $1 || '%'`, [t])).rows.map((r) => r.e as string).filter((e) => e.includes('ticket.closed'));
    expect(a).toHaveLength(1); expect(a[0]).toContain(admin); expect(a[0]).not.toContain('synthetic');
    expect(await close(t), 'twice').toEqual({ ok: false, reason: 'not_found' });
  });

  it('without a reason, or with a very long one: no', async () => {
    const t = await spent();
    expect(await close(t, '  \n ')).toEqual({ ok: false, reason: 'note_required' });
    expect(await close(t, 'x'.repeat(cfg.maxLetters + 1))).toEqual({ ok: false, reason: 'too_long' });
    expect((await row(t)).status).toBe('fallback');
  });

  it.each([
    ['its own round has not gone', async (t: string) => { await sent(t, 'backup'); }],
    ['no backup has been told', async (t: string) => { await sent(t, 'push'); }],
    ['an alert that waits or was cancelled is not one that went', async (t: string) => { await sent(t, 'push', 'pending'); await sent(t, 'backup', 'cancelled'); }],
    ['the admins were told, not the people on call', async (t: string) => { await sent(t, 'escalate'); await sent(t, 'backup'); }],
    ['they went in an earlier round', async (t: string) => { await sent(t, 'push'); await sent(t, 'backup'); await cl.query(`UPDATE clinical.crisis_tickets SET alert_round = alert_round + 1 WHERE id = $1`, [t]); }],
    ['the first round is still running', async (t: string) => { await sent(t, 'push'); await sent(t, 'backup'); await cl.query(`UPDATE clinical.crisis_tickets SET status = 'broadcast' WHERE id = $1`, [t]); }]
  ])('its alerts have not run out: %s', async (_n, set) => {
    const t = await urgent(); await cl.query(`UPDATE clinical.crisis_tickets SET status = 'fallback' WHERE id = $1`, [t]);
    await set(t); await age(t, 9000);
    expect(await close(t)).toEqual({ ok: false, reason: 'alerts' });
  });

  it('the wait counts from the last thing that happened, not from when he asked', async () => {
    const t = await spent(9000); await sent(t, 'sms');
    expect(await close(t)).toEqual({ ok: false, reason: 'wait' });
    expect(await close(await spent(hours - 1))).toEqual({ ok: false, reason: 'wait' });
  });

  it('a professional holds it, held it and let it run out just now, or recorded contact: no', async () => {
    const t = await spent(), p = randomUUID();
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'claimed', claimed_by = $2, claimed_at = now(), lease_until = now() - interval '1 hour' WHERE id = $1`, [t, p]);
    expect(await close(t)).toEqual({ ok: false, reason: 'held' });
    const c = await spent(); await cl.query(`INSERT INTO clinical.ticket_events (ticket_id, kind) VALUES ($1, 'progress')`, [c]); await age(c, 9000);
    expect(await close(c)).toEqual({ ok: false, reason: 'contact' });
  });

  it('a man who still has his account: never, and it is not on the list', async () => {
    const a = await id.signUp({ handle: 'U_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    const t = await spent(); await cl.query(`UPDATE clinical.crisis_tickets SET raised_by = $2 WHERE id = $1`, [t, (a as { accountId: string }).accountId]);
    expect(await close(t)).toEqual({ ok: false, reason: 'not_found' });
    expect((await u.unreachable()).rows.map((r) => r.id)).not.toContain(t);
  });

  it('one that is not urgent: only after a phone took its alert, and the same wait', async () => {
    const t = await urgent(); await cl.query(`UPDATE clinical.crisis_tickets SET severity_tier = NULL, status = 'open', phones_took_at = NULL WHERE id = $1`, [t]); await age(t, 9000);
    expect(await close(t)).toEqual({ ok: false, reason: 'alerts' });
    await cl.query(`UPDATE clinical.crisis_tickets SET phones_took_at = now() WHERE id = $1`, [t]); expect(await close(t)).toEqual({ ok: false, reason: 'wait' });
    await age(t, hours + 1); expect(await close(t)).toEqual({ ok: true });
  });

  it('a professional claims it in the same moment: one of the two, never both', async () => {
    for (let i = 0; i < 6; i++) {
      const t = await spent(), p = randomUUID(), [closed, claimed] = await Promise.all([close(t), triage.claimTicket(t, p)]);
      expect(closed.ok).toBe(!claimed); expect((await row(t)).status).toBe(claimed ? 'claimed' : 'closed');
    }
  });

  it('the page: admins only, no words of his, and it says why one cannot be closed yet', async () => {
    const as = (role: string, form?: Record<string, string>) => ({ locals: { session: { accountId: admin, role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true } }, setHeaders: () => {},
      request: new Request('http://x', { method: 'POST', body: new URLSearchParams(form ?? {}) }) }) as never;
    const t = await spent(), w = await urgent();
    await expect(page.load(as('expert'))).rejects.toMatchObject({ status: 403 }); await expect(page.actions.close(as('moderator', { id: t, reason: 'x' }))).rejects.toMatchObject({ status: 403 });
    const own50 = (await u.unreachable(10_000)).rows;
    expect(own50.find((r) => r.id === t)).toEqual({ id: t, at: expect.any(Date), gone: false, why: null }); expect(own50.find((r) => r.id === w)?.why).toBe('alerts');
    expect((await page.actions.close(as('admin', { id: t, reason: ' ' }))).status).toBe(400);
    expect((await page.actions.close(as('admin', { id: w, reason: 'synthetic' }))).status).toBe(409);
    expect(await page.actions.close(as('admin', { id: t, reason: 'synthetic' }))).toMatchObject({ bad: false });
  });
});
