import { describe, it, expect, afterEach } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import Anthropic from '@anthropic-ai/sdk';
import { askModel, CATEGORIES } from '../../src/lib/server/ai/prompt.js';

/**
 * L745: CI uses the fake provider, so an SDK update could change the moderator assistant's real request with every test
 * green. This sends it, through the real SDK, to a stand-in on this machine. It proves what we send and how each kind of
 * answer is handled, not that Anthropic accepts it. No real key, no real post, nothing leaves the machine.
 */
const servers: http.Server[] = [];
afterEach(() => { for (const s of servers.splice(0)) { s.closeAllConnections(); s.close(); } });

async function ask(reply: (res: http.ServerResponse) => void) {
  const seen: { url?: string; headers: http.IncomingHttpHeaders; body: Record<string, any> }[] = [];
  const server = http.createServer((q, s) => { let b = ''; q.on('data', (c) => (b += c)).on('end', () => { seen.push({ url: q.url, headers: q.headers, body: JSON.parse(b) }); reply(s); }); });
  servers.push(server);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const client = new Anthropic({ apiKey: 'synthetic', baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}` });
  const answer = await askModel(client, 'a synthetic post', { timeoutMs: 1500 }).catch((e: Error) => e);
  return { answer, seen };
}
const says = (text: string, stop = 'end_turn') => (s: http.ServerResponse) => s.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: 'x', content: text ? [{ type: 'text', text }] : [], stop_reason: stop, usage: { input_tokens: 1, output_tokens: 1 } }));
const good = { category: 'spam', suggestion: 'remove', draftNote: 'n', reason: 'r' };

describe("the moderator assistant's real request", () => {
  it('sends one request in the shape we expect, and reads the answer', async () => {
    const { answer, seen } = await ask(says(JSON.stringify(good)));
    expect(answer).toEqual(good);
    expect(seen).toHaveLength(1);
    const { url, headers, body } = seen[0];
    expect(url).toMatch(/^\/v1\/messages/);
    expect(headers).toMatchObject({ 'anthropic-version': '2026-10-21', authorization: 'Bearer synthetic' });
    expect(headers['anthropic-beta']).toContain('server-side-fallback-2026-07-01');
    expect(Object.keys(body).sort()).toEqual(['fallbacks', 'max_tokens', 'messages', 'model', 'output_config', 'system']);
    expect(body.output_config.format.schema.properties.category.enum).toEqual([...CATEGORIES]);
  });
  it('gives no suggestion on a refusal', async () => {
    expect((await ask(says('', 'refusal'))).answer).toBeNull();
  });
  it('throws, once and without a retry, when the answer is not usable or the service is down (provider.ts then fails open)', async () => {
    for (const reply of [says('not json'), says('{"cat', 'max_tokens'), says(JSON.stringify({ ...good, category: 'made-up' })), (s: http.ServerResponse) => s.writeHead(529).end('{}'), () => {}]) {
      const { answer, seen } = await ask(reply);
      expect(answer).toBeInstanceOf(Error);
      expect(seen).toHaveLength(1);
    }
  });
});
