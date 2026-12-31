import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * L942 (thirteenth review): the tool that makes the store logins, on a real server. A login belongs to the whole server, so a
 * restore beside the live app must not change its password; and one login may never end up with two stores' roles.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 provision-db SKIPPED: database not configured. Not closable on a skip.');
const STORES = { OPERATIONAL: 'mcsa_op_role', CLINICAL: 'mcsa_cl_role', ANALYTICS: 'mcsa_an_role', AUDIT: 'mcsa_au_role', CHANNEL: 'mcsa_ch_role', MONITOR: 'mcsa_mon_role' } as const, OF_ONE = 'mcsa_pv_' + randomBytes(4).toString('hex');
describe.skipIf(!HAVE_DB)('the store logins (Tier 1)', () => {
  let owner: pg.Client;
  const url = (user: string, pass: string) => { const u = new URL(process.env.PG_URL_OWNER!); u.username = user; u.password = pass; return u.toString(); };
  const set = (pass: string, over: Record<string, string> = {}) => ({ ...Object.fromEntries(Object.keys(STORES).map((s) => [`PG_URL_${s}`, url(`${OF_ONE}_${s.toLowerCase()}`, pass)])), ...over });
  const run = async (env: Record<string, string>, ...args: string[]) => { try { const r = await promisify(execFile)(process.execPath, ['tools/provision-db.mjs', ...args], { env: { PATH: process.env.PATH!, PG_URL_OWNER: process.env.PG_URL_OWNER!, ...env } }); return { code: 0, out: r.stdout + r.stderr }; } catch (e) { const x = e as { code: number; stdout: string; stderr: string }; return { code: x.code, out: x.stdout + x.stderr }; } };
  const lets = async (u: string) => { const c = new pg.Client({ connectionString: u }); try { await c.connect(); return true; } catch { return false; } finally { await c.end().catch(() => {}); } };
  const holds = async () => Object.fromEntries((await owner.query(`SELECT u.rolname AS login, array_agg(g.rolname::text ORDER BY g.rolname) AS roles FROM pg_roles u LEFT JOIN pg_auth_members m ON m.member = u.oid LEFT JOIN pg_roles g ON g.oid = m.roleid WHERE u.rolname LIKE $1 GROUP BY 1`, [OF_ONE + '%'])).rows.map((r) => [r.login, r.roles]));
  const right = Object.fromEntries(Object.entries(STORES).map(([s, role]) => [`${OF_ONE}_${s.toLowerCase()}`, [role]]));
  beforeAll(async () => { owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); });
  afterAll(async () => { for (const s of Object.keys(STORES)) await owner?.query(`DROP ROLE IF EXISTS ${OF_ONE}_${s.toLowerCase()}`); await owner?.end(); });

  it('one login named for two stores, or the owner named for one: nothing is made, and no password is printed', async () => {
    for (const [over, named] of [[{ PG_URL_CLINICAL: url(`${OF_ONE}_operational`, 'synthA') }, 'PG_URL_OPERATIONAL, PG_URL_CLINICAL'], [{ PG_URL_AUDIT: process.env.PG_URL_OWNER! }, 'PG_URL_AUDIT, PG_URL_OWNER']] as const) {
      const r = await run(set('synthA', over), '--set-passwords'); expect(r.code).toBe(1); expect(r.out).toContain(`${named}: the same database login`); expect(r.out).not.toContain('synthA'); expect(await holds()).toEqual({});
    }
  });
  it('new logins are made, each with its own store only; run again with the same passwords it changes nothing', async () => {
    for (const again of [false, true]) { const r = await run(set('synthA')); expect([r.code, r.out.includes('provisioning complete')], String(again)).toEqual([0, true]); expect(await holds()).toEqual(right); expect(await lets(set('synthA').PG_URL_CLINICAL)).toBe(true); }
  });
  it('another password for a login that is there: it stops before anything is changed, and whatever uses the login now still gets in', async () => {
    const r = await run(set('synthB')); expect(r.code).toBe(1); expect(r.out).toContain('--set-passwords'); expect(r.out).not.toMatch(/synth[AB]/); for (const s of Object.keys(STORES)) expect(await lets(set('synthA')[`PG_URL_${s}`]), s).toBe(true);
    expect((await run(set('synthB'), '--set-passwords')).code).toBe(0); expect([await lets(set('synthA').PG_URL_CLINICAL), await lets(set('synthB').PG_URL_CLINICAL)]).toEqual([false, true]);
  });
  it('a login that an earlier mistake gave a second store loses it', async () => {
    await owner.query(`GRANT mcsa_cl_role TO ${OF_ONE}_operational`); const r = await run(set('synthB')); expect([r.code, r.out.includes(`took mcsa_cl_role from ${OF_ONE}_operational`)]).toEqual([0, true]); expect(await holds()).toEqual(right);
  });
  it('--roles-only makes no login and asks for no store address', async () => { const before = await holds(), r = await run({}, '--roles-only'); expect(r.code).toBe(0); for (const role of Object.values(STORES)) expect(r.out).toContain(role); expect(r.out).toContain('restore now'); expect(await holds()).toEqual(before); });
});
