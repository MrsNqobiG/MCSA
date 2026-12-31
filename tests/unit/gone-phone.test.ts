import http from 'node:http';
import net from 'node:net';
import { describe, it, expect } from 'vitest';
import { firstLook, mayLeave } from '../../src/lib/server/first-look';

/** L1603: a page isn't worked out for a phone that has left. Everything sent, and everything for help, always is. The built server: tests/tier1/gone-phone.test.ts. */
describe('which requests may be left when the phone has gone', () => {
  it.each(['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'])('never anything but a page that is asked for: %s', (method) => {
    for (const url of ['/', '/journal', '/api/crisis/tickets', '/api/posts', '/api/checkin', '/api/auth/signout', '/api/dm']) expect(mayLeave(method, url), url).toBe(false);
  });
  it.each(['/help', '/help?x=1', '/help/', '/help-card.html', '/?screen=crisis', '/crisis', '/service-worker.js', '/manifest.webmanifest', '/signin', '/mfa', '/expert', '/expert/stream', '/care/x', '/api/me', '/api/notifications', '/api/crisis/tickets/x'])('stays as it is: %s', (url) => {
    expect(mayLeave('GET', url)).toBe(false);
  });
  it.each(['/', '/?screen=home', '/journal', '/rally', '/better-man/__data.json'])('a page: %s', (url) => { expect(mayLeave('GET', url)).toBe(true); });
  it('an address it cannot read is worked out as before', () => { expect(mayLeave('GET', undefined)).toBe(false); expect(mayLeave(undefined, '/')).toBe(false); });
});

describe('gone or not, on a real connection', () => {
  /** each man's request is written at once; `leave` closes his side in the same moment */
  async function knock(line: string, leave: boolean): Promise<{ worked: boolean; got: string }> {
    let worked = false;
    const server = http.createServer((q, r) => firstLook(q, r, () => { worked = true; r.end('page'); }));
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const s = net.connect((server.address() as net.AddressInfo).port, '127.0.0.1');
    let got = ''; s.on('data', (d) => { got += d; }); s.on('error', () => {});
    await new Promise<void>((r) => s.write(`${line} HTTP/1.1\r\nhost: x\r\ncontent-length: 0\r\nconnection: close\r\n\r\n`, () => r()));
    if (leave) s.destroy();
    await new Promise((r) => setTimeout(r, 60));
    s.destroy(); server.close();
    return { worked, got };
  }
  it('he stays: he gets his page', async () => { const k = await knock('GET /', false); expect(k.worked).toBe(true); expect(k.got).toContain('page'); });
  it('he has gone: the page is not worked out', async () => { expect((await knock('GET /', true)).worked).toBe(false); });
  it.each(['POST /api/crisis/tickets', 'POST /api/auth/signout', 'GET /help'])('he has gone: %s is worked out all the same', async (line) => { expect((await knock(line, true)).worked).toBe(true); });
  it('what is never left is not even put off for a moment', () => {
    let worked = false;
    firstLook({ method: 'POST', url: '/api/crisis/tickets' } as http.IncomingMessage, {} as http.ServerResponse, () => { worked = true; });
    expect(worked).toBe(true);
  });
});
