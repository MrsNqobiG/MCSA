import { describe, it, expect, vi, afterEach } from 'vitest';

/** L942: a server that does not hold a key stored words still need says so once it is up, not when a man is waiting. The real start-up work. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 key-missing-told SKIPPED: database not configured. Not closable on a skip.');
const keys = vi.hoisted(() => ({ missingKeys: vi.fn() }));
vi.mock('../../src/lib/server/field-reseal', () => keys);

afterEach(() => { vi.restoreAllMocks(); vi.resetModules(); });

describe.skipIf(!HAVE_DB)('a key that stored words need is not on this server (Tier 1)', () => {
  const start = async (answer: () => Promise<number[]>) => {
    keys.missingKeys.mockReset().mockImplementation(answer);
    const said: string[] = [];
    for (const l of ['log', 'info', 'warn', 'error'] as const) vi.spyOn(console, l).mockImplementation((...a) => { said.push(a.join(' ')); });
    const { handle } = await import('../../src/hooks.server'), metrics = await import('../../src/lib/server/metrics');
    metrics.snapshotAndReset();
    const url = new URL('http://localhost/tools');
    const go = () => (handle as unknown as (a: unknown) => Promise<Response>)({ event: { url, locals: {}, cookies: { get: () => undefined }, request: new Request(url) }, resolve: async () => new Response('page') });
    const res = await go(); await go();
    await vi.waitFor(() => expect(keys.missingKeys).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 20));
    return { status: res.status, asked: keys.missingKeys.mock.calls.length, counted: (metrics.snapshotAndReset() as unknown as { failOpen: Record<string, number> }).failOpen.field_key_missing ?? 0, said: said.filter((l) => l.includes('field_key')).map((l) => l.replace(/\d{4}-\d\d-\d\dT[^"]*/g, '')).join('\n') }; // the time could hold any number
  };
  it('it is counted for the monitor and logged once, with no key id; the page still opens', async () => {
    const r = await start(async () => [77]);
    expect([r.status, r.asked, r.counted, r.said.includes('field_key_missing'), r.said.includes('77')]).toEqual([200, 1, 1, true, false]);
  });
  it('every key is there: nothing is said', async () => {
    const r = await start(async () => []);
    expect([r.counted, r.said.includes('field_key')]).toEqual([0, false]);
  });
  it('the check itself fails: logged, never counted as a missing key, never a crash', async () => {
    const r = await start(async () => { throw new Error('down'); });
    expect([r.status, r.counted, r.said.includes('field_key_check_failed')]).toEqual([200, 0, true]);
  });
});
