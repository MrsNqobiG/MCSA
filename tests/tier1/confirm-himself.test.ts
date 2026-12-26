import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { storeAlwaysAnswers } from '../helpers/store-answers';

/**
 * SG3 (operator, 22 Dec: safety gaps first; Δ199) — an open session is not enough to take a copy of his data or delete
 * his account: someone holding his unlocked phone has that. The server asks for his passphrase again, checks it with the
 * sign-in limiter, and cancelling a deletion stays free. Written BEFORE the change. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 confirm-himself SKIPPED: database not configured. Not closable on a skip.');
const PASS = 'correct horse battery';

describe.skipIf(!HAVE_DB)('his passphrase again before export and deletion (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let op: pg.Pool;
  type Handler = (e: unknown) => Promise<Response>;
  let recover: { actions: Record<string, (e: unknown) => Promise<{ status?: number; codes?: string[]; data?: { codes?: string[] } }>> };
  let exp: Record<string, Handler | undefined>, del: Record<string, Handler | undefined>;
  const join = async () => {
    const handle = 'CH_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return { accountId: res.accountId, handle };
  };
  const post = async (h: Handler | undefined, session: unknown, body: unknown) => {
    const res = await h!({ locals: { session }, cookies: { delete: () => {}, set: () => {} }, url: new URL('https://localhost/'),
      request: new Request('https://localhost/', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body) }) });
    return { status: res.status, text: await res.text() };
  };
  const pending = async (a: string) => (await op.query(`SELECT deletion_requested_at FROM operational.accounts WHERE id = $1`, [a])).rows[0].deletion_requested_at;

  beforeAll(async () => {
    // the real limits, not the test-only x10 (as signin-step.test.ts)
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    id = await import('../../src/lib/server/identity');
    exp = await import('../../src/routes/api/me/export/+server') as never;
    del = await import('../../src/routes/api/me/delete/+server') as never;
    recover = await import('../../src/routes/recover/+page.server') as never;
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); vi.doUnmock('$lib/server/private-env.js'); };
  });

  beforeEach(async () => storeAlwaysAnswers((await import('../../src/lib/server/ratelimit')).LIMIT_BUDGET_MS)); // L750: five tries is the shared count's limit

  it('there is no way to export with a link alone (no GET)', () => { expect(exp.GET).toBeUndefined(); });

  it('export and deletion refuse a session with no passphrase, a wrong one, or an odd one, and give nothing away', async () => {
    const me = await join();
    for (const [body, reason] of [[{}, 'passphrase_needed'], ['not json', 'passphrase_needed'], [{ passphrase: '' }, 'passphrase_needed'], [{ passphrase: 'x'.repeat(5000) }, 'passphrase_needed'], [{ passphrase: 'wrong one here' }, 'passphrase_wrong']] as const) {
      const e = await post(exp.POST, me, body);
      expect([e.status, JSON.parse(e.text).reason]).toEqual([403, reason]);
      expect(e.text).not.toContain(me.handle);
    }
    const d = await post(del.POST, me, { confirm: 'DELETE', passphrase: 'wrong one here' });
    expect([d.status, JSON.parse(d.text).reason]).toEqual([403, 'passphrase_wrong']);
    expect((await post(del.POST, me, { confirm: 'DELETE' })).status).toBe(403);
    expect(await pending(me.accountId)).toBeNull();
  });

  it('with his passphrase, both work; taking a deletion back needs nothing more', async () => {
    const me = await join();
    const e = await post(exp.POST, me, { passphrase: PASS });
    expect(e.status).toBe(200);
    expect(JSON.parse(e.text).account.handle).toBe(me.handle);
    expect((await post(del.POST, me, { confirm: 'DELETE', passphrase: PASS })).status).toBe(200);
    expect(await pending(me.accountId)).not.toBeNull();
    expect((await post(del.POST, me, { cancel: true })).status).toBe(200);
    expect(await pending(me.accountId)).toBeNull();
  });

  it("another man's passphrase does not open his", async () => {
    const me = await join();
    const other = await id.signUp({ handle: 'CH_' + randomBytes(5).toString('hex'), passphrase: 'his own other words', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    expect(other.ok).toBe(true);
    expect((await post(exp.POST, me, { passphrase: 'his own other words' })).status).toBe(403);
  });

  it('guessing stops after five, across both, even with the right one after; staff too', async () => {
    const me = await join();
    const staff = await join();
    await op.query(`INSERT INTO operational.webauthn_credentials (id, account_id, public_key, counter, transports) VALUES ($1, $2, $3, 0, '{}')`, ['ch-' + randomBytes(6).toString('hex'), staff.accountId, Buffer.from('x')]);
    for (const who of [me, staff]) {
      const tries = await Promise.all([0, 1, 2, 3, 4].map((i) => (i % 2 ? post(exp.POST, who, { passphrase: 'guess ' + i }) : post(del.POST, who, { confirm: 'DELETE', passphrase: 'guess ' + i }))));
      expect(tries.map((t) => t.status)).toEqual([403, 403, 403, 403, 403]);
      expect((await post(exp.POST, who, { passphrase: PASS })).status).toBe(429);
      expect((await post(del.POST, who, { confirm: 'DELETE', passphrase: PASS })).status).toBe(429);
      expect(await pending(who.accountId)).toBeNull();
    }
  }, 60_000);

  it('F37: a page left open by another man is refused first, so it never uses up this man\'s tries', async () => {
    const me = await join();
    for (let i = 0; i < 6; i++) {
      const r = await post(del.POST, me, { confirm: 'DELETE', passphrase: 'guess ' + i, as: 'someone_else' });
      expect([r.status, JSON.parse(r.text).reason]).toEqual([409, 'other_man']);
    }
    expect(await pending(me.accountId)).toBeNull();
    expect((await post(exp.POST, me, { passphrase: PASS })).status).toBe(200);
  });

  // F69: new recovery codes let their holder set a new passphrase, so without this the two checks above could be walked round
  const renew = async (session: unknown, passphrase?: string) => {
    const form = new FormData();
    if (passphrase !== undefined) form.set('passphrase', passphrase);
    const r = await recover.actions.regenerate({ locals: { session }, request: new Request('https://localhost/recover?/regenerate', { method: 'POST', body: form }) });
    return { status: r.status ?? 200, codes: (r.data ?? r).codes as string[] | undefined };
  };
  const codesOf = async (a: string) => (await op.query(`SELECT id FROM operational.recovery_codes WHERE account_id = $1 ORDER BY id`, [a])).rows.map((r) => r.id);

  it('new recovery codes: refused without his passphrase, and the codes he saved still stand', async () => {
    const me = await join();
    const before = await codesOf(me.accountId);
    expect(before).toHaveLength(5);
    for (const p of [undefined, '', 'wrong one here']) expect(await renew(me, p)).toEqual({ status: 403, codes: undefined });
    expect(await codesOf(me.accountId)).toEqual(before);
    const got = await renew(me, PASS);
    expect(got.codes).toHaveLength(5);
    expect(await codesOf(me.accountId)).not.toEqual(before);
    expect((await renew(null, PASS)).status).toBe(401);
  });

  // F238: /recover took any length, and every check above refuses more than 200, so he was in but could never delete or take a copy
  it('a new passphrase too long for these checks is refused, and his recovery code still works', async () => {
    const handle = 'CH_' + randomBytes(5).toString('hex'), join = { handle, role: 'member' as const, acks: [true, true, true], consents: [true, true, false, false] };
    expect(await id.signUp({ ...join, passphrase: 'x'.repeat(201) })).toEqual({ ok: false, reason: 'long_passphrase' });
    const r = await id.signUp({ ...join, passphrase: PASS });
    if (!r.ok) throw new Error('signup failed');
    const set = async (passphrase: string) => {
      const form = new FormData();
      for (const [k, v] of Object.entries({ handle, code: r.recoveryCodes[0], passphrase })) form.set(k, v);
      return await recover.actions.recover({ cookies: { set: () => {} }, request: new Request('https://localhost/recover?/recover', { method: 'POST', body: form }) }) as { status?: number; recovered?: boolean; data?: { message: string } };
    };
    const no = await set('y'.repeat(201));
    expect([no.status, no.data?.message]).toEqual([400, 'Make the new passphrase 200 characters or shorter. Your code is not used.']);
    expect(await id.recoverWithCode({ handle, code: r.recoveryCodes[0], newPassphrase: 'y'.repeat(201) })).toEqual({ ok: false });
    expect((await set('y'.repeat(200))).recovered).toBe(true); // the same code, and the longest one allowed
    expect((await post(exp.POST, { accountId: r.accountId, handle }, { passphrase: 'y'.repeat(200) })).status).toBe(200);
  });

  it('new recovery codes: the same five tries as the other two, staff too', async () => {
    const staff = await join();
    await op.query(`INSERT INTO operational.webauthn_credentials (id, account_id, public_key, counter, transports) VALUES ($1, $2, $3, 0, '{}')`, ['ch-' + randomBytes(6).toString('hex'), staff.accountId, Buffer.from('x')]);
    for (const who of [await join(), staff]) {
      const before = await codesOf(who.accountId);
      const tries = await Promise.all([0, 1, 2, 3, 4].map((i) => (i % 2 ? post(exp.POST, who, { passphrase: 'guess ' + i }) : renew(who, 'guess ' + i))));
      expect(tries.map((t) => t.status)).toEqual([403, 403, 403, 403, 403]);
      expect(await renew(who, PASS)).toEqual({ status: 429, codes: undefined });
      expect(await codesOf(who.accountId)).toEqual(before);
    }
  }, 60_000);

  it('signed out: refused before anything else', async () => {
    expect((await post(exp.POST, null, { passphrase: PASS })).status).toBe(401);
    expect((await post(del.POST, null, { confirm: 'DELETE', passphrase: PASS })).status).toBe(401);
  });
});
