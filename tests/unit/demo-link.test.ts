import { describe, it, expect } from 'vitest';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { authorised, failLimiter, linkEnv, LOCAL_ADDRESS_HEADER } from '../../tools/demo-link.mjs';
import { ensureMen, MEN } from '../../tools/demo-start.mjs';

/** L148 — the gate in front of the demo link. It is the only thing between a stranger and an unverified help card. */
const basic = (s: string) => 'Basic ' + Buffer.from(s).toString('base64');

describe('the gate lets in only the password', () => {
  it('accepts the password with any username', () => {
    expect(authorised(basic('anyone:right-pass'), 'right-pass')).toBe(true);
    expect(authorised(basic(':right-pass'), 'right-pass')).toBe(true);
  });
  it('keeps a colon inside a password intact', () => { expect(authorised(basic('a:b:c'), 'b:c')).toBe(true); });
  for (const [why, header] of [['a wrong password', basic('a:wrong')], ['an empty password', basic('a:')], ['no colon', basic('right-pass')], ['no header', undefined], ['another scheme', 'Bearer right-pass'], ['bad base64', 'Basic !!!'], ['a prefix of it', basic('a:right')]] as const) {
    it(`refuses ${why}`, () => { expect(authorised(header, 'right-pass')).toBe(false); });
  }
  it('never opens when no password is set', () => {
    expect(authorised(basic('a:'), '')).toBe(false);
    expect(authorised(basic('a:'), undefined as unknown as string)).toBe(false);
  });
});

describe('repeated wrong passwords are refused', () => {
  it('blocks one address after the limit, leaves others alone, and clears after the window', () => {
    let t = 0;
    const l = failLimiter(3, 1000, () => t);
    l.fail('a'); l.fail('a');
    expect(l.blocked('a')).toBe(false);
    l.fail('a');
    expect(l.blocked('a')).toBe(true);
    expect(l.blocked('b')).toBe(false);
    t = 1001;
    expect(l.blocked('a')).toBe(false);
  });
});

describe('preparing the men when the app reads addresses from Cloudflare', () => {
  // the operator's first run: with ADDRESS_HEADER set, a direct local request has no such header, and the app answers 500
  it('sends the header on direct local requests, so the sign-up and the post are answered', async () => {
    const seen: (string | undefined)[] = [];
    const server = http.createServer((req, res) => {
      seen.push(req.headers['cf-connecting-ip'] as string | undefined);
      res.writeHead(req.headers['cf-connecting-ip'] ? 200 : 500, { 'set-cookie': 's=1; Path=/' });
      res.end('{}');
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', () => r()));
    const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
    const log = path.join(os.tmpdir(), `demo-link-men-${process.pid}.log`);
    try {
      expect(await ensureMen('https://x.trycloudflare.com', log, base, LOCAL_ADDRESS_HEADER)).toEqual([MEN.A, MEN.B]);
      expect(seen.length).toBe(3); // two sign-ups and man A's post
      expect(seen.every(Boolean)).toBe(true);
    } finally { server.close(); fs.rmSync(log, { force: true }); }
  });
});

describe('the settings a link needs', () => {
  const out = linkEnv('AGE_POLICY=18_PLUS\nORIGIN=http://localhost:3000\nPORT=3000\nHOST=0.0.0.0\n', 'https://x.trycloudflare.com', 3001);
  it('sets the public address, or every form is refused as cross-site', () => { expect(out).toContain('ORIGIN=https://x.trycloudflare.com\n'); expect(out).not.toContain('localhost:3000'); });
  it('listens on this laptop only, so nothing can reach the app without passing the gate', () => { expect(out).toContain('HOST=127.0.0.1\n'); expect(out).not.toContain('0.0.0.0'); });
  it('counts each man by his own address, not all as one', () => { expect(out).toContain('ADDRESS_HEADER=CF-Connecting-IP\n'); });
  it('keeps the other settings, once each', () => { expect(out.match(/^PORT=/gm)).toHaveLength(1); expect(out).toContain('AGE_POLICY=18_PLUS\n'); });
});
