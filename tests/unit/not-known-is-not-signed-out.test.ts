import { describe, it, expect, vi } from 'vitest';

/**
 * The session lookup failed, so nobody knows who is here. Every page and every form on the site is asked, one by one (the list is
 * the routes themselves, so a new page is asked too): none may answer as if he were signed out, or say his things are empty.
 * A way to /signin is allowed here, because the front door turns that one into "busy, try again" (every-answer.test.ts).
 * Unit: no database. A page that needs one fails, and its own test covers that.
 */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), ORIGIN: 'https://mcsa.test' } }));
vi.mock('$app/env/private', () => ({}));
type Mod = { load?: (e: unknown) => unknown; actions?: Record<string, (e: unknown) => unknown> };
const files = import.meta.glob<Mod>(['../../src/routes/**/+page.server.ts', '../../src/routes/**/+layout.server.ts']);
const name = (f: string) => f.replace('../../src/routes', '').replace(/\/\+(page|layout)\.server\.ts$/, '') || '/';
const locals = { session: null, sessionUnknown: true };
const ID = '00000000-0000-4000-8000-000000000001';
const FIELDS: Record<string, string> = { text: 'synthetic words', id: ID, shareId: ID, ref: ID, title: 'A goal', step: 'One step', days: '1', consent: 'on', consented: 'on', brother: 'synthetic_b', handle: 'synthetic_b', why: 'x', name: 'A Fireside', purpose: 'Dads who drive at night', language: 'English', lang: 'English', passphrase: 'synthetic-pass' };
const event = (path: string, form?: boolean) => {
  const body = new FormData(); for (const [k, v] of Object.entries(FIELDS)) body.set(k, v);
  const url = new URL('https://mcsa.test' + path);
  return { locals, url, params: { id: ID, shareId: ID, n: '1', slug: 'x', tool: 'x' }, route: { id: path }, setHeaders: () => {}, depends: () => {}, parent: async () => ({}), getClientAddress: () => '198.51.100.9', isDataRequest: false,
    cookies: { get: () => undefined, set: () => {}, delete: () => {}, getAll: () => [] }, fetch: () => Promise.reject(new Error('no network in a unit test')), request: new Request(url, form ? { method: 'POST', body } : {}) };
};
/** what it said, or how it stopped */
async function told(run: () => unknown): Promise<{ status: number; said: string }> {
  try {
    const r = (await run()) as { status?: number; data?: unknown } | undefined;
    return { status: r && typeof r.status === 'number' && 'data' in r ? r.status : 200, said: JSON.stringify(r ?? null) };
  } catch (e) {
    const x = e as { status?: number; location?: string; body?: unknown };
    return { status: x.status ?? 500, said: x.location ? `to ${x.location}` : JSON.stringify(x.body ?? String(e)) };
  }
}
const SIGNED_OUT = /"signedIn":false|"state":"signed_out"|[Ss]ign in|signed out/;
const pages = Object.entries(files).map(([f, get]) => [name(f), get] as const).sort(([a], [b]) => (a < b ? -1 : 1));

describe('nobody knows who is here: no page and no form answers "signed out"', () => {
  it('the list is not empty, and holds the pages this was written for', () => {
    expect(pages.map(([n]) => n)).toEqual(expect.arrayContaining(['/care', '/privacy/access', '/privacy/receipts', '/privacy/receipts/[n]', '/firesides/request', '/goals', '/better-man/plans', '/better-man/brothers-fund', '/recover', '/expert']));
  });
  it.each(pages)('%s', async (path, get) => {
    const mod = await get(), seen: Record<string, { status: number; said: string }> = {};
    if (mod.load) seen.page = await told(() => mod.load!(event(path)));
    for (const [a, run] of Object.entries(mod.actions ?? {})) seen[a] = await told(() => run(event(path, true)));
    for (const [what, r] of Object.entries(seen)) {
      if (/^to \/signin(\?|$)/.test(r.said)) continue;
      expect(r.said, `${path} ${what}`).not.toMatch(SIGNED_OUT);
      expect([401, 403], `${path} ${what}: ${r.said}`).not.toContain(r.status);
    }
  }, 30_000);
  it('each of these says that it could not load, or that nothing was sent, and keeps what he typed', async () => {
    const at = async (p: string) => (await files[`../../src/routes${p}`]()) as Mod;
    for (const p of ['/privacy/access', '/privacy/receipts', '/privacy/receipts/[n]', '/better-man/brothers-fund']) expect(await (await at(`${p}/+page.server.ts`)).load!(event(p)), p).toMatchObject({ state: 'failed' });
    expect(await (await at('/firesides/request/+page.server.ts')).load!(event('/firesides/request'))).toMatchObject({ signedIn: true, requests: null });
    expect(await (await at('/better-man/plans/+layout.server.ts')).load!(event('/better-man/plans'))).toEqual({ signedIn: true, grootman: null, brothers: [], shares: [], sharesFailed: true });
    const press = async (p: string, a: string) => (await (await at(`${p}/+page.server.ts`)).actions![a](event(p, true))) as { status: number; data: Record<string, unknown> };
    for (const [p, a] of [['/firesides/request', 'default'], ['/goals', 'share'], ['/goals', 'stopShare'], ['/better-man/plans/cosign/choose', 'brother'], ['/better-man/plans/cosign/choose', 'share'], ['/better-man/plans/cosign/sent', 'cancel'], ['/recover', 'regenerate'], ['/care', 'send']] as const) {
      const r = await press(p, a);
      expect([r.status, typeof r.data.message], `${p} ${a}`).toEqual([503, 'string']);
      expect(String(r.data.message)).toMatch(/[Tt]ry again/);
    }
    expect((await press('/firesides/request', 'default')).data.form).toBeTruthy();
    expect((await press('/care', 'send')).data).toMatchObject({ text: 'synthetic words', id: ID, ref: ID });
    expect((await press('/recover', 'regenerate')).data.message).toContain('The codes you have still work');
  });
});
