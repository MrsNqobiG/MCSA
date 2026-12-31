import { describe, it, expect, vi, beforeAll } from 'vitest';
import { randomBytes } from 'node:crypto';
import { render } from 'svelte/server';
import Access from '../../src/routes/privacy/access/+page.svelte';
import Receipts from '../../src/routes/privacy/receipts/+page.svelte';
import Receipt from '../../src/routes/privacy/receipts/[n]/+page.svelte';
import Care from '../../src/routes/care/Body.svelte';

/**
 * L943: the pages about his own record say one of four things, and never mix them up: here it is, there is nothing, you are not signed
 * in, or it could not be loaded. "Nothing is listed" when the list could not be read would tell him that nobody has looked. Real database
 * for the man and his record; only the one read is made to fail.
 */
const at_ = vi.hoisted(() => ({ page: { url: new URL('https://mcsa.test/privacy/x'), params: {}, form: null, data: {} } }));
vi.mock('$app/state', () => at_);
const down = vi.hoisted(() => ({ on: false }));
const failing = <T extends (...a: never[]) => Promise<unknown>>(f: T) => ((...a: Parameters<T>) => (down.on ? Promise.reject(new Error('down')) : f(...a))) as unknown as T;
vi.mock('$lib/server/access-log', async (real) => { const m = await real<typeof import('../../src/lib/server/access-log')>(); return { ...m, accessLogFor: failing(m.accessLogFor) }; });
vi.mock('$lib/server/receipts', async (real) => { const m = await real<typeof import('../../src/lib/server/receipts')>(); return { ...m, receipts: failing(m.receipts) }; });
vi.mock('$lib/server/grootman', async (real) => { const m = await real<typeof import('../../src/lib/server/grootman')>(); return { ...m, shareGoal: failing(m.shareGoal), stopSharing: failing(m.stopSharing), mySharedGoals: failing(m.mySharedGoals) }; });
vi.mock('$lib/server/fireside-community', async (real) => { const m = await real<typeof import('../../src/lib/server/fireside-community')>(); return { ...m, myRequests: failing(m.myRequests) }; });

const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT);
const html = (c: unknown, props: object) => render(c as never, { props: props as never }).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');
const FAILED = /<p[^>]* role="alert"[^>]*>We couldn't load this just now\./;

describe.skipIf(!HAVE_DB)('the pages about his own record (Tier 1)', () => {
  type Him = { accountId: string; handle: string };
  let him: Him;
  const fresh = async (): Promise<Him> => {
    const id = await import('../../src/lib/server/identity'), auth = await import('../../src/lib/server/auth');
    const r = (await id.signUp({ handle: 'op_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return (await auth.getSession(r.sessionId)) as unknown as Him;
  };
  beforeAll(async () => { him = await fresh(); });
  const headers: Record<string, string> = {};
  const load = async (mod: Promise<unknown>, session: unknown, params = {}) => ((await mod) as { load: (e: unknown) => Promise<Record<string, unknown>> }).load({ locals: { session }, params, setHeaders: (h: Record<string, string>) => Object.assign(headers, h) });
  const failed = async <T>(run: () => Promise<T>) => { down.on = true; try { return await run(); } finally { down.on = false; } };

  it('who has seen his record: each answer is its own, and a fault is never "nothing"', async () => {
    const page = () => import('../../src/routes/privacy/access/+page.server');
    const none = await load(page(), him);
    expect([none, headers['cache-control']]).toEqual([{ state: 'ok', lines: [] }, 'no-store']);
    expect(html(Access, { data: none })).toContain('Nothing is listed yet.');
    const { recordStaffRead } = await import('../../src/lib/server/staff-read');
    await recordStaffRead({ accountId: '00000000-0000-4000-8000-00000000a001', role: 'admin' }, [him.accountId], 'fund_request');
    const seen = (await load(page(), him)) as { lines: { who: string; when: string; at: string }[] };
    expect(seen.lines).toHaveLength(1);
    expect(Object.keys(seen.lines[0]).sort(), 'never the internal kind').toEqual(['at', 'purpose', 'when', 'who']);
    expect(html(Access, { data: seen })).toContain(seen.lines[0].when);
    const lost = await failed(() => load(page(), him));
    expect(lost).toEqual({ state: 'failed', lines: [] });
    expect(html(Access, { data: lost })).toMatch(FAILED); expect(html(Access, { data: lost })).not.toContain('Nothing is listed');
    const out = await load(page(), null);
    expect(out).toEqual({ state: 'signed_out', lines: [] }); expect(html(Access, { data: out })).toContain('Sign in to see who');
  });
  it('his receipts, and one of them: the same four answers', async () => {
    const all = () => import('../../src/routes/privacy/receipts/+page.server'), one = () => import('../../src/routes/privacy/receipts/[n]/+page.server');
    const list = (await load(all(), him)) as { state: string; list: { n: number; title: string }[] };
    expect([list.state, list.list.length, headers['cache-control']]).toEqual(['ok', 7, 'no-store']);
    expect(html(Receipts, { data: list }).match(/href="\/privacy\/receipts\/\d+"/g)).toHaveLength(7);
    expect(html(Receipts, { data: { state: 'ok', list: [] } })).toContain('No receipts yet.');
    const r = (await load(one(), him, { n: '3' })) as { state: string; receipt: { n: number; title: string } };
    expect([r.state, r.receipt.n]).toEqual(['ok', 3]); expect(html(Receipt, { data: r })).toContain(`<h1>${r.receipt.title}</h1>`);
    await expect(load(one(), him, { n: '99' })).rejects.toMatchObject({ status: 404 });
    for (const [mod, C, empty] of [[all, Receipts, { list: [] }], [one, Receipt, { receipt: null }]] as const) {
      const lost = await failed(() => load(mod(), him, { n: '3' }));
      expect(lost).toEqual({ state: 'failed', ...empty });
      expect(html(C, { data: lost })).toMatch(FAILED); expect(html(C, { data: lost })).not.toMatch(/No receipts yet|Sign in/);
      const out = await load(mod(), null, { n: '3' });
      expect(out).toEqual({ state: 'signed_out', ...empty }); expect(html(C, { data: out })).toContain('Sign in to see your receipts');
    }
  });
  it('his answer to a question about his data is kept, and he gets back what counts now; nobody signed in is refused', async () => {
    const { POST } = await import('../../src/routes/api/consent/+server');
    const send = async (session: unknown, body: object) => { const r = await (POST as unknown as (e: unknown) => Promise<Response>)({ locals: { session }, request: new Request('https://mcsa.test/api/consent', { method: 'POST', body: JSON.stringify(body) }) }); return { status: r.status, body: await r.json() }; };
    const { currentConsents } = await import('../../src/lib/server/identity');
    for (const granted of [true, false]) {
      const r = await send(him, { purpose: 'research', granted });
      expect(r).toEqual({ status: 200, body: { ok: true, consents: await currentConsents(him.accountId) } });
      expect((r.body.consents as Record<string, boolean>).research).toBe(granted);
    }
    expect((await send(null, { purpose: 'research', granted: true })).status).toBe(401);
    expect((await send(him, { purpose: 'something_else', granted: true })).status).toBe(400);
    expect((await send(him, { purpose: 'research', granted: true, queuedBy: 'another_man' })).status).toBe(409);
  });
  it('a share that could not be kept, or taken back, says so and claims nothing', async () => {
    const press = async (mod: Promise<unknown>, a: string, f: Record<string, string>) => {
      const body = new FormData(); for (const [k, v] of Object.entries(f)) body.set(k, v);
      const url = new URL('https://mcsa.test/better-man/plans/cosign?plan=1');
      return ((await mod) as { actions: Record<string, (e: unknown) => Promise<{ status: number; data: { message: string } }>> }).actions[a]({ locals: { session: him }, url, request: new Request(url, { method: 'POST', body }) });
    };
    const share = await failed(() => press(import('../../src/routes/better-man/plans/cosign/choose/+page.server'), 'share', { title: 'SYNTH goal', step: 'SYNTH step', days: '1', consented: 'on', consent: 'on' }));
    expect([share.status, share.data.message]).toEqual([503, expect.stringMatching(/^We can't tell if that was sent\./)]);
    const { readdirSync, readFileSync } = await import('node:fs'); expect(readdirSync('src/routes/better-man/plans/cosign/sent')).toContain('+page.server.ts');
    const act = readFileSync('src/routes/better-man/plans/cosign/sent/+page.server.ts', 'utf8').match(/actions: Actions = \{\s*(\w+)/)![1];
    const back = await failed(() => press(import('../../src/routes/better-man/plans/cosign/sent/+page.server'), act, { shareId: '00000000-0000-4000-8000-0000000000aa', id: '00000000-0000-4000-8000-0000000000aa' }));
    expect([back.status, back.data.message]).toEqual([503, expect.stringMatching(/^We can't tell if the request was cancelled\./)]);
    const plans = await failed(() => load(import('../../src/routes/better-man/plans/+layout.server'), him));
    expect(plans).toMatchObject({ signedIn: true, shares: [], sharesFailed: true });
    expect((await load(import('../../src/routes/better-man/plans/+layout.server'), him)).sharesFailed).toBe(false);
    const asks = await failed(() => load(import('../../src/routes/firesides/request/+page.server'), him));
    expect([asks.signedIn, asks.requests]).toEqual([true, null]);
    expect((await load(import('../../src/routes/firesides/request/+page.server'), him)).requests).toEqual([]);
  });
});

describe('his messages could not be loaded: what he wrote is still there, under the numbers', () => {
  const page = (form: object | null, thread = false) => html(Care, { data: { signedIn: true, down: true, ref: 'r', thread: thread ? { id: 't', at: new Date(0), closed: false } : null, messages: [], others: [] }, form });
  it('the same words can go again, to the same thread, once', () => {
    const seen = page({ text: 'SYNTH words', id: 'T1', ref: 'R1', message: 'Not sent.' });
    expect(seen.indexOf('href="tel:')).toBeGreaterThan(-1); expect(seen.indexOf('href="tel:')).toBeLessThan(seen.indexOf('could not be loaded'));
    for (const part of ['?/send&amp;t=T1#messages', 'name="id" value="T1"', 'name="ref" value="R1"', '>SYNTH words</textarea>', 'Send again']) expect(seen).toContain(part);
    expect(seen).not.toContain('You have no messages here');
  });
  it('with no thread to send it to, his words are shown, never dropped; and nothing says he has no messages', () => {
    expect(page({ text: 'SYNTH words' })).toMatch(/What you wrote:<\/p> ?<p class="msg[^"]*">SYNTH words/);
    for (const seen of [page(null), page(null, true)]) { expect(seen).toContain('could not be loaded'); expect(seen).not.toMatch(/You have no messages here|No messages yet/); }
  });
});
