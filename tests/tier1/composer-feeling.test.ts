import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L632 (A5; operator 20 Nov, asked directly: "Yes, build them"): the composer's feeling pick is saved as a CHECK-IN through
 * the check-in path (consent-gated, field-encrypted, one transaction with its ticket). "Struggling" (the heavy face) follows
 * the heavy-face rule exactly as a heavy tap does today; the routing stays ⟦CLINICIAN-UNSIGNED⟧ (config/triage.v0.json).
 * The origin is recorded in the database; no staff screen shows it yet (L633 open item). Never on the post row. Real DB; first.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 composer-feeling SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('A5: a composer feeling is a check-in (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let checkin: typeof import('../../src/lib/server/checkin');
  let mood: typeof import('../../src/lib/server/mood-cipher');
  let cl: pg.Pool, op: pg.Pool;
  const made: string[] = []; // L637: every account this file creates, so its tickets are closed after
  const anonTickets: string[] = [];
  const join = async () => {
    const res = await id.signUp({ handle: 'CF_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    made.push(res.accountId);
    return res.accountId;
  };
  const n = async (sql: string, args: unknown[]) => (await cl.query(sql, args)).rows[0].n as number;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    checkin = await import('../../src/lib/server/checkin');
    mood = await import('../../src/lib/server/mood-cipher');
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => {
      // L637 (gate): close every ticket this file raised, so other suites' /expert pages never carry them. Throwaway DB only.
      const name = new URL(process.env.PG_URL_CLINICAL as string).pathname.slice(1);
      if (name.includes('test') || (process.env.GITHUB_ACTIONS === 'true' && name === 'mcsa')) {
        await cl.query("UPDATE clinical.crisis_tickets SET status = 'closed' WHERE raised_by = ANY($1::uuid[]) OR id = ANY($2::uuid[])", [made, anonTickets]);
      }
      await cl.end(); await op.end();
    };
  });

  it('Struggling from the composer: one sealed check-in marked composer, one ticket at the same tier as a heavy tap', async () => {
    const me = await join(), tap = await join();
    expect(await checkin.storeCheckin(me, 'heavy', undefined, randomUUID(), 'composer')).toEqual({ ok: true });
    expect(await checkin.storeCheckin(tap, 'heavy', undefined, randomUUID())).toEqual({ ok: true });
    const c = (await cl.query(`SELECT mood_enc, derived_from FROM clinical.checkins WHERE account_ref = $1`, [me])).rows;
    expect(c).toHaveLength(1);
    expect(String(c[0].mood_enc)).not.toContain('heavy'); // sealed, never the word
    expect(Buffer.from(c[0].mood_enc).includes(Buffer.from('heavy'))).toBe(false); // the raw bytes too
    expect(mood.openMood(c[0].mood_enc)).toBe('heavy'); // and it opens to the feeling he picked
    expect(c[0].derived_from).toMatch(/composer/);
    const tiers = async (who: string) => (await cl.query(`SELECT severity_tier FROM clinical.crisis_tickets WHERE raised_by = $1`, [who])).rows.map((r) => r.severity_tier);
    expect(await tiers(me)).toEqual(await tiers(tap)); // the heavy-face rule, unchanged
    expect(await tiers(me)).toHaveLength(1);
    const meta = (await cl.query(`SELECT e.meta FROM clinical.ticket_events e JOIN clinical.crisis_tickets t ON t.id = e.ticket_id WHERE t.raised_by = $1 AND e.kind = 'created'`, [me])).rows[0].meta;
    expect(meta).toMatchObject({ source: 'checkin', origin: 'composer' });
  });

  it('Okay or Sharp from the composer: a check-in, no ticket', async () => {
    for (const mood of ['okay', 'good']) {
      const me = await join();
      expect(await checkin.storeCheckin(me, mood, undefined, randomUUID(), 'composer')).toEqual({ ok: true });
      expect(await n(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(1);
      expect(await n(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me])).toBe(0);
    }
  });

  it('feelings consent withdrawn: refused, nothing stored, no ticket', async () => {
    const me = await join();
    await id.recordConsent(me, 'special_info_feelings', false);
    expect(await checkin.storeCheckin(me, 'heavy', undefined, randomUUID(), 'composer')).toEqual({ ok: false, reason: 'consent_required' });
    expect(await n(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(0);
    expect(await n(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me])).toBe(0);
  });

  it('the same share sent twice (one clientRef) lands once, with one ticket', async () => {
    const me = await join(), ref = randomUUID();
    await checkin.storeCheckin(me, 'heavy', undefined, ref, 'composer');
    await checkin.storeCheckin(me, 'heavy', undefined, ref, 'composer');
    expect(await n(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(1);
    expect(await n(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me])).toBe(1);
  });

  it('two Struggling shares behave exactly as two heavy taps do today', async () => {
    const me = await join(), tap = await join();
    for (let i = 0; i < 2; i++) {
      await checkin.storeCheckin(me, 'heavy', undefined, randomUUID(), 'composer');
      await checkin.storeCheckin(tap, 'heavy', undefined, randomUUID());
    }
    expect(await n(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [me]))
      .toBe(await n(`SELECT count(*)::int n FROM clinical.crisis_tickets WHERE raised_by = $1`, [tap]));
  });

  it('queued on the phone AND from the composer: both are recorded, on the check-in and on the ticket', async () => {
    const me = await join();
    expect(await checkin.storeCheckin(me, 'heavy', 42, randomUUID(), 'composer')).toEqual({ ok: true });
    const c = (await cl.query(`SELECT derived_from FROM clinical.checkins WHERE account_ref = $1`, [me])).rows[0];
    expect(c.derived_from).toBe('composer feeling; queued on device 42s');
    const meta = (await cl.query(`SELECT e.meta FROM clinical.ticket_events e JOIN clinical.crisis_tickets t ON t.id = e.ticket_id WHERE t.raised_by = $1 AND e.kind = 'created'`, [me])).rows[0].meta;
    expect(meta).toMatchObject({ origin: 'composer', queuedSeconds: 42 });
  });

  it('an unknown origin is refused at the route (zod), and the feeling never reaches the post row', async () => {
    const route = await import('../../src/routes/api/checkin/+server');
    const me = await join();
    const call = (body: unknown) => (route.POST as unknown as (e: unknown) => Promise<Response>)({
      request: new Request('http://x/api/checkin', { method: 'POST', body: JSON.stringify(body) }),
      locals: { session: { accountId: me, handle: 'x' } }
    });
    expect((await call({ moodId: 'heavy', clientRef: randomUUID(), origin: 'feed' })).status).toBe(400);
    expect(await n(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(0);
    expect((await call({ moodId: 'okay', clientRef: randomUUID(), origin: 'composer' })).status).toBe(200);
    expect(await n(`SELECT count(*)::int n FROM clinical.checkins WHERE account_ref = $1`, [me])).toBe(1);
    const cols = (await op.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = 'posts'`)).rows.map((r) => r.column_name);
    expect(cols.some((c) => /feeling|mood/.test(c))).toBe(false);
  });
  it('L634 (operator "See"): the expert queue says plainly a request came from a post; a heavy tap says nothing extra; no other meta reaches the page', async () => {
    const me = await join(), tap = await join();
    await checkin.storeCheckin(me, 'heavy', 7, randomUUID(), 'composer');
    await checkin.storeCheckin(tap, 'heavy', undefined, randomUUID());
    const idOf = async (who: string) => (await cl.query('SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1', [who])).rows[0].id as string;
    const mine = await idOf(me), theirs = await idOf(tap);
    const page = await import('../../src/routes/expert/+page.server');
    const session = { accountId: randomUUID(), role: 'expert', expertStatus: 'verified', mfaEnrolled: true, handle: 'EXP_test' };
    const load = page.load as unknown as (e: unknown) => Promise<{ tickets: Record<string, unknown>[] }>;
    type Page = { tickets: Record<string, unknown>[]; queue: { pages: number } };
    const rows: Record<string, unknown>[] = [];
    for (let n = 1, pages = 1; n <= pages; n++) {
      const d = await (load as unknown as (e: unknown) => Promise<Page>)({ locals: { session }, url: new URL('http://x/expert?page=' + n), setHeaders: () => {} });
      rows.push(...d.tickets); pages = d.queue.pages;
    }
    const row = (id: string) => rows.find((t) => t.id === id);
    expect(row(mine), 'the composer ticket is on some page of the open queue').toBeDefined();
    expect(row(mine)?.origin).toBe('composer');
    expect(row(theirs)?.origin).toBe(null);
    expect(JSON.stringify(row(mine))).not.toMatch(/queuedSeconds|clientRef|heavy/); // only the whitelisted label
    const fs = await import('node:fs');
    expect(fs.readFileSync('src/routes/expert/+page.svelte', 'utf8')).toContain('He picked this feeling while writing a post.');
  });
  it('L634 (WS6): a help request cannot claim it came from a post: an origin sent by the client is ignored, and the expert sees nothing extra', async () => {
    const route = await import('../../src/routes/api/crisis/tickets/+server');
    const post = route.POST as unknown as (e: unknown) => Promise<Response>;
    const res = await post({
      request: new Request('http://x/api/crisis/tickets', { method: 'POST', body: JSON.stringify({ source: 'help', hint: 'not_safe', origin: 'composer', meta: { origin: 'composer' } }) }),
      locals: { session: null }, getClientAddress: () => '203.0.113.9'
    });
    const out = await res.json() as { ok: boolean; ticketId: string };
    anonTickets.push(out.ticketId);
    expect(out.ok).toBe(true);
    const meta = (await cl.query("SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'created'", [out.ticketId])).rows[0].meta;
    expect(meta.origin).toBeUndefined();
    const { originOf } = await import('../../src/lib/server/ticket-origin');
    expect(originOf(meta.origin)).toBe(null);
    expect(originOf('Composer')).toBe(null); // the whitelist is exact
    expect(originOf({ toString: () => 'composer' })).toBe(null);
  });
});
