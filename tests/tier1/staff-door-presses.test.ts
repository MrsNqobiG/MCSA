import { describe, it, expect } from 'vitest';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import table from '../../config/staff-doors.v0.json';

/**
 * L997: staff-doors.test.ts opens every staff page as each staff role. This presses every button behind those pages as each person the table
 * says "no" to, and as a member and as nobody signed in: hiding a page is not refusing its form. Each person here has a made-up account, so a
 * press that got past the door would find nothing to change.
 */
type Who = 'nobody' | 'member' | 'waiting' | 'expert' | 'moderator' | 'admin';
const session = (r: Who) => (r === 'nobody' ? null : { accountId: randomUUID(), sessionId: 'synthetic', handle: `synthetic_${r}`, role: r === 'waiting' ? 'expert' : r, expertStatus: r === 'waiting' ? 'pending' : r === 'expert' ? 'verified' : 'none', mfaEnrolled: true });
const id = '00000000-0000-4000-8000-000000000000', METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
/** everything a man can do at this address: open it, and each press */
async function ways(door: string): Promise<[string, (e: unknown) => unknown][]> {
  const file = ['+page.server.ts', '+server.ts'].map((f) => path.join('src/routes', door, f)).find((f) => fs.existsSync(f))!, m = await import(/* @vite-ignore */ path.resolve(file));
  return [...(m.load ? [['open', m.load]] : []), ...Object.entries(m.actions ?? {}), ...METHODS.filter((x) => m[x]).map((x) => [x, m[x]])] as [string, (e: unknown) => unknown][];
}
const event = (door: string, way: string, r: Who) => {
  const url = new URL(`https://localhost/${door.replace(/\[[^\]]+\]/g, id)}?why=synthetic&id=${id}`), read = way === 'open' || way === 'GET', api = METHODS.includes(way);
  return { locals: { session: session(r) }, url, params: { id, code: 'synthetic' }, setHeaders: () => {}, depends: () => {}, cookies: { get: () => undefined, set: () => {}, delete: () => {} }, isDataRequest: false, getClientAddress: () => '127.0.0.1', fetch,
    request: new Request(url, { method: read ? 'GET' : api ? way : 'POST', ...(read ? {} : api ? { body: '{}', headers: { 'content-type': 'application/json' } } : { body: new URLSearchParams({ id }) }) }) };
};
/** refused at the door: 401, 403, or sent to sign in or to his own waiting page. Anything else went past it. */
async function answer(run: (e: unknown) => unknown, e: unknown): Promise<string> {
  let got: { status?: number; location?: string } | undefined; try { got = (await run(e)) as typeof got; } catch (x) { got = x as typeof got; if (got?.status === undefined) return `broke: ${(x as Error).message}`; }
  return got?.status === 401 || got?.status === 403 || (got?.status === 303 && /^\/(signin|\?screen=pro3)/.test(got.location ?? '')) ? 'no' : `got in (${got?.status ?? 'an answer'})`;
}

describe('L997: a press behind a staff page is refused to everybody the page is not for', () => {
  it.skipIf(!process.env.PG_URL_OPERATIONAL)('every page, every press, every wrong person', async () => {
    const wrong: string[] = []; let presses = 0;
    for (const k of table.kinds) for (const door of k.doors) {
      const not: Who[] = ['nobody', 'member', 'waiting', ...(['expert', 'moderator', 'admin'] as const).filter((r) => k[r] === 'no')];
      for (const [way, run] of await ways(door)) for (const r of not) { presses++; const a = await answer(run, event(door, way, r)); if (a !== 'no') wrong.push(`${door} ${way} as ${r}: ${a}`); }
    }
    console.log(`${presses} tries`); expect(presses).toBeGreaterThan(300); expect(wrong).toEqual([]);
  }, 120_000);
});
