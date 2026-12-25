import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import table from '../../config/staff-doors.v0.json';

/**
 * F187 (AD-01) — the table of what each role can open is held to the app itself: every staff page is on it, and every page is
 * opened here as each role. Not proven here: what a page shows once it is open (each page's own tests do that).
 */
type Role = 'waiting' | 'expert' | 'moderator' | 'admin';
const ROLES: Role[] = ['waiting', 'expert', 'moderator', 'admin'];
const who = (r: Role) => ({ accountId: randomUUID(), sessionId: 'synthetic', handle: `synthetic_${r}`, role: r === 'waiting' ? 'expert' : r, expertStatus: r === 'waiting' ? 'pending' : r === 'expert' ? 'verified' : 'none', mfaEnrolled: true });
const fileOf = (door: string) => ['+page.server.ts', '+server.ts'].map((f) => path.join('src/routes', door, f)).find((f) => fs.existsSync(f));
const id = '00000000-0000-4000-8000-000000000000';
/** What the page answers when it is opened with no reason given. */
async function open(door: string, r: Role): Promise<'no' | 'asks why' | 'yes'> {
  const file = fileOf(door)!, mod = await import(/* @vite-ignore */ path.resolve(file)), url = new URL(`http://localhost/${door.replace('[id]', id)}`);
  const run = mod.load ?? mod.GET ?? mod.POST, method = mod.load || mod.GET ? 'GET' : 'POST';
  try {
    const got = await run({ locals: { session: who(r) }, url, params: { id }, setHeaders: () => {}, depends: () => {}, cookies: { get: () => undefined, set: () => {}, delete: () => {} }, isDataRequest: false, request: new Request(url, { method, ...(method === 'POST' ? (door.startsWith('api/') ? { body: '{}', headers: { 'content-type': 'application/json' } } : { body: new URLSearchParams({ from: '2026-12-24', to: '2026-12-25' }) }) : {}) }) });
    if (got instanceof Response) return got.status === 403 ? 'no' : 'yes';
    return got?.needsWhy === true || got?.state === 'ask' ? 'asks why' : 'yes';
  } catch (e) {
    const { status, location } = e as { status?: number; location?: string };
    if (status === 403 || location === '/?screen=pro3') return 'no';
    if (status === 303 && location === '/moderate') return 'asks why'; // a report: he gives his reason there first
    if (status === undefined) throw e;
    return 'yes'; // let in; the thing with this made-up id is not there
  }
}

describe('AD-01: the table is true', () => {
  const listed = [...table.kinds.flatMap((k) => k.doors), ...table.nothingPrivate, ...table.ownAccount];
  it('has every staff page once in the right place, and names no page that is gone', () => {
    const staff: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (/^\+(page\.server|server)\.ts$/.test(e.name) && /from '\$lib\/server\/authz'/.test(fs.readFileSync(f, 'utf8'))) staff.push(path.relative('src/routes', d).replaceAll('\\', '/')); } };
    walk('src/routes');
    expect([...new Set(listed)].sort()).toEqual([...new Set(staff)].sort());
  });
  it('says "nobody" only where there is no page', () => {
    for (const k of table.kinds) expect([k.expert, k.moderator, k.admin].some((c) => c !== 'no'), k.name).toBe(k.doors.length > 0);
  });
  it('F191: no staff page may be kept by the browser: every one is under the rule in hooks.server.ts', () => {
    const rule = fs.readFileSync('src/hooks.server.ts', 'utf8').match(/const NO_STORE = \/(.+)\/;/)![1], re = new RegExp(rule);
    expect(listed.filter((d) => !/^(mfa|signin|api\/passkeys)/.test(d) && !re.test('/' + d))).toEqual([]);
  });
  it.skipIf(!process.env.PG_URL_OPERATIONAL)('opens each page as each role and gets what the table says', async () => {
    const wrong: string[] = [];
    for (const k of table.kinds) for (const door of k.doors) for (const r of ROLES) {
      const says = r === 'waiting' ? 'no' : k[r], got = await open(door, r);
      const fits = says === 'no' ? got === 'no' : says === 'reason' ? got === 'asks why' || (got === 'yes' && (k as { reasonLater?: string[] }).reasonLater?.includes(door)) : got === 'yes';
      if (!fits) wrong.push(`${door} as ${r}: the table says ${says}, the app says ${got}`);
    }
    expect(wrong).toEqual([]);
  }, 60_000);
});
