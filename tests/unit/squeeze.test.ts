import { describe, it, expect } from 'vitest';
import { gunzipSync } from 'node:zlib';
import fs from 'node:fs';
import { squeeze, SAME_FOR_ALL } from '../../src/lib/server/squeeze';

/** L841: what is the same for everybody goes out compressed; what is one man's never does (see squeeze.ts for why). */
const BIG = JSON.stringify({ experts: Array.from({ length: 80 }, (_, i) => ({ handle: 'Dr_' + i, languages: ['English', 'isiZulu'] })) }) + ' é majita';
const ask = (path = '/directory', headers: Record<string, string> = { 'accept-encoding': 'gzip, deflate, br' }, method = 'GET') => ({ url: new URL('https://mcsa.test' + path), request: new Request('https://mcsa.test' + path, { method, headers }) });
const out = { session: null };
const page = (headers: Record<string, string> = {}, body: string | null = BIG, status = 200) => new Response(body, { status, headers: { 'content-type': 'text/html', etag: '"abc"', 'content-length': String(Buffer.byteLength(body ?? '')), ...headers } });
const same = async (r: Response, body = BIG) => { expect(r.headers.get('content-encoding')).toBeNull(); expect(await r.text()).toBe(body); };

describe('squeeze', () => {
  it('a signed-out page is much smaller, and unpacks to the same words', async () => {
    const r = await squeeze(ask(), out, page({ 'x-kept': 'yes', 'set-cookie': 'a=b' }));
    const packed = Buffer.from(await r.arrayBuffer());
    expect(r.headers.get('content-encoding')).toBe('gzip');
    expect(gunzipSync(packed).toString()).toBe(BIG);
    expect(packed.length).toBeLessThan(Buffer.byteLength(BIG) / 3);
    expect(r.headers.get('content-length')).toBe(String(packed.length));
    expect(r.headers.get('vary')).toMatch(/accept-encoding/i);
    expect(r.headers.get('etag'), 'not byte for byte the same any more').toBe('W/"abc"');
    expect([r.status, r.headers.get('x-kept'), r.headers.get('set-cookie')]).toEqual([200, 'yes', 'a=b']);
  });
  it('an existing Vary is kept', async () => { expect((await squeeze(ask(), out, page({ vary: 'Cookie' }))).headers.get('vary')).toBe('Cookie, Accept-Encoding'); });

  const HIS = { session: { accountId: 'x' } };
  it("a signed-in man's page and data go out as they were", async () => {
    await same(await squeeze({ ...ask('/goals'), route: { id: '/goals' } }, HIS, page()));
    await same(await squeeze({ ...ask('/api/feed'), route: { id: '/api/feed' } }, HIS, page({ 'content-type': 'application/json' })));
    await same(await squeeze({ ...ask('/nowhere'), route: { id: null } }, HIS, page()));
    await same(await squeeze(ask('/api/feed'), HIS, page({ 'content-type': 'application/json' })));
  });
  it('a page that loads nothing on the server is the same for everybody, so he gets it packed too', async () => {
    for (const id of ['/', '/journal', '/settings/data'].filter((r) => fs.existsSync('src/routes' + r + '/+page.svelte'))) expect((await squeeze({ ...ask(id), route: { id } }, HIS, page())).headers.get('content-encoding'), id).toBe('gzip');
    await same(await squeeze({ ...ask('/recover'), route: { id: '/' } }, HIS, page())); // the paths below stay out, whatever the route says
  });
  it('that list is made from the files: no page on it has a server load, its own or a layout\'s, or asks for data while it is drawn', () => {
    expect(SAME_FOR_ALL.size).toBeGreaterThan(100);
    for (const id of SAME_FOR_ALL) {
      const parts = id.split('/').filter(Boolean), dirs = parts.map((_, i) => 'src/routes/' + parts.slice(0, i + 1).join('/'));
      const own = 'src/routes' + (id === '/' ? '' : id);
      expect(fs.existsSync(own + '/+page.svelte'), id).toBe(true);
      for (const d of ['src/routes', ...dirs]) { expect(fs.existsSync(d + '/+layout.server.ts'), id).toBe(false); for (const f of ['+layout.ts', '+page.ts']) if (fs.existsSync(`${d}/${f}`)) expect(fs.readFileSync(`${d}/${f}`, 'utf8'), id).not.toMatch(/\bfetch\b/); }
      if (id !== '/') expect(fs.existsSync(own + '/+page.server.ts'), id).toBe(false);
    }
    for (const id of ['/goals', '/better-man/plans', '/better-man/plans/new', '/privacy/receipts', '/care']) expect(SAME_FOR_ALL.has(id), id).toBe(false);
  });
  it("the first page's server load reads the address and nothing about who is asking", () => {
    expect(fs.readFileSync('src/routes/+page.server.ts', 'utf8')).toMatch(/PageServerLoad = \(\{ url \}\) =>/);
  });
  it('nor when it could not be told who is asking', async () => { await same(await squeeze(ask(), { session: null, sessionUnknown: true }, page())); });
  it('a list marked public is the same for everybody, so it is compressed for him too', async () => {
    expect((await squeeze(ask('/api/experts'), HIS, page({ 'content-type': 'application/json', 'cache-control': 'public, max-age=60' }))).headers.get('content-encoding')).toBe('gzip');
  });

  for (const p of ['/help', '/help/call-first', '/api/crisis/tickets', '/recover', '/recover/codes', '/mfa/enrol', '/goodbye', '/privacy', '/admin', '/expert', '/__data.json/../recover'])
    it(`${p} is never touched`, async () => { await same(await squeeze(ask(p), out, page())); });
  it('its page data is judged like the page', async () => { await same(await squeeze(ask('/recover/__data.json'), out, page())); });
  it('/helpers is not /help', async () => { expect((await squeeze(ask('/helpers'), out, page())).headers.get('content-encoding')).toBe('gzip'); });

  it('not for a phone that did not ask for it, or refuses it', async () => {
    for (const h of [{}, { 'accept-encoding': 'br' }, { 'accept-encoding': 'gzip;q=0, br' }]) await same(await squeeze(ask('/directory', h as Record<string, string>), out, page()));
  });
  it('not a form answer, a small answer, a picture, an answer already packed, or one that says to leave it', async () => {
    await same(await squeeze(ask('/signin', undefined, 'POST'), out, page()));
    await same(await squeeze(ask(), out, page({}, 'short')), 'short');
    await same(await squeeze(ask(), out, page({ 'content-type': 'image/png' })));
    await same(await squeeze(ask(), out, page({ 'content-type': 'text/event-stream' })));
    await same(await squeeze(ask(), out, page({ 'cache-control': 'no-store, no-transform' })));
    const br = await squeeze(ask(), out, page({ 'content-encoding': 'br' })); expect(br.headers.get('content-encoding')).toBe('br');
  });
  it('an answer with no body, or not a plain 200, passes through', async () => {
    const r = new Response(null, { status: 304, headers: { etag: '"abc"', 'content-type': 'text/html' } });
    expect(await squeeze(ask(), out, r)).toBe(r);
    const no = page({}, BIG, 404); expect(await squeeze(ask(), out, no)).toBe(no);
  });
});
