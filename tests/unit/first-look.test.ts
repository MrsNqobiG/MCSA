import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import { describe, it, expect } from 'vitest';
import { getRequest } from '@sveltejs/kit/node';
import { firstLook } from '../../src/lib/server/first-look';
import { addFirstLook } from '../../tools/vite/first-look.mjs';

/** L1602: what a man sent is read whole even when his phone leaves before the app asks for it. The built server: tests/tier1/sent-is-finished.test.ts. */
describe('what he sent is kept', () => {
  async function sent(body: string, promised = body.length, look = firstLook): Promise<string> {
    let read!: (t: string) => void;
    const got = new Promise<string>((r) => { read = r; });
    const server = http.createServer((q, r) => look(q, r, async () => {
      const request = getRequest({ request: q, response: r, base: 'http://x', bodySizeLimit: 1000 });
      await new Promise((ok) => setTimeout(ok, 60)); // the app looks up his session; meanwhile he is gone
      read(await request.text().catch((e: Error) => 'refused: ' + e.message));
      r.end();
    }));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const s = net.connect((server.address() as net.AddressInfo).port, '127.0.0.1');
    s.on('error', () => {});
    await new Promise<void>((r) => s.write(`POST / HTTP/1.1\r\nhost: x\r\ncontent-length: ${promised}\r\n\r\n${body}`, () => r()));
    await new Promise((r) => setTimeout(r, 20));
    s.destroy();
    try { return await got; } finally { server.close(); }
  }
  it('whole, though he has gone', async () => { expect(await sent('{"hint":"not_safe"}')).toBe('{"hint":"not_safe"}'); });
  it('without the first look it is thrown away: when this fails, SvelteKit has mended it and firstLook can go', async () => { expect(await sent('{"hint":"not_safe"}', undefined, (_q, _r, work) => { work(); })).toMatch(/^refused/); });
  it('half of it is still refused', async () => { expect(await sent('{"hint":"no', 19)).toMatch(/^refused/); });
  it('too much is still refused', async () => { expect(await sent('x'.repeat(1001))).toMatch(/^refused/); });
});

it('the adapter still has the one line the build changes; if it ever goes, the build stops', () => {
  const code = addFirstLook(fs.readFileSync('node_modules/@sveltejs/adapter-node/src/index.js', 'utf8'));
  expect(code).toContain('return firstLook(req, res, () => handler(req, res, () => {');
  expect(() => addFirstLook(code)).toThrow(/request line/);
  expect(() => addFirstLook('')).toThrow(/request line/);
});
