import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F297: getting back in with a recovery code uses the code, changes the passphrase and ends the old sign-ins, all or nothing. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 recovery-one-step SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('back in with a recovery code', () => {
  let owner: pg.Client, db: typeof import('../../src/lib/server/db'), id: typeof import('../../src/lib/server/identity');
  const man = async () => {
    const handle = 'ro_' + randomBytes(5).toString('hex');
    const accountId = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, 'member', 'the old one') RETURNING id`, [handle])).rows[0].id as string;
    const [code] = await id.regenerateRecoveryCodes(accountId); await (await import('../../src/lib/server/auth')).createSession(accountId);
    return { handle, accountId, code };
  };
  const stands = async (accountId: string) => (await owner.query(`SELECT a.pass_hash = 'the old one' AS old, (SELECT count(*)::int FROM operational.recovery_codes c WHERE c.account_id = a.id AND c.used_at IS NULL) AS codes,
    (SELECT count(*)::int FROM operational.sessions s WHERE s.account_id = a.id) AS sessions FROM operational.accounts a WHERE a.id = $1`, [accountId])).rows[0];
  /** the first statement that matches fails, once, as a dropped connection would; on the pool or on a client taken from it */
  const failOnce = (match: RegExp) => {
    let failed = 0; const real = pg.Client.prototype.query as (...a: unknown[]) => unknown;
    vi.spyOn(pg.Client.prototype, 'query').mockImplementation(function (this: pg.Client, ...a: unknown[]) {
      if (failed || !match.test(String((a[0] as { text?: string })?.text ?? a[0]))) return real.apply(this, a);
      failed++; const cb = a.at(-1); if (typeof cb === 'function') { queueMicrotask(() => cb(new Error('connection lost'))); return undefined; }
      return Promise.reject(new Error('connection lost'));
    } as never);
    return () => failed;
  };
  beforeAll(async () => {
    db = await import('../../src/lib/server/db'); id = await import('../../src/lib/server/identity'); db.getPool('operational');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.end(); };
  });
  afterEach(() => { vi.restoreAllMocks(); });

  it.each([['the code', /SET used_at = now\(\)/], ['the passphrase', /SET pass_hash/], ['the old sign-ins', /DELETE FROM operational\.sessions/], ['the end of it', /^COMMIT$/]])('%s could not be saved: nothing has changed, and the same code works on the next try', async (_, step) => {
    const me = await man(), go = () => id.recoverWithCode({ handle: me.handle, code: me.code, newPassphrase: 'a new passphrase' });
    const failed = failOnce(step); await expect(go()).rejects.toThrow('connection lost'); expect(failed()).toBe(1); vi.restoreAllMocks();
    expect(await stands(me.accountId)).toEqual({ old: true, codes: 5, sessions: 1 });
    expect(await go()).toMatchObject({ ok: true, remaining: 4 });
    expect(await stands(me.accountId), 'his new sign-in is the only one').toEqual({ old: false, codes: 4, sessions: 1 });
    expect(await go(), 'a used code is used').toEqual({ ok: false });
  });
  it('the same code pressed twice at once: one gets in', async () => {
    const me = await man(), go = (p: string) => id.recoverWithCode({ handle: me.handle, code: me.code, newPassphrase: p });
    expect((await Promise.all([go('first passphrase'), go('second passphrase')])).map((r) => r.ok).sort()).toEqual([false, true]);
    expect(await stands(me.accountId)).toEqual({ old: false, codes: 4, sessions: 1 });
  });
});
