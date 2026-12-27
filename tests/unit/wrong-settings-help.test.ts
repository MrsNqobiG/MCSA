import { describe, it, expect, vi } from 'vitest';
import { crisisLines } from '../../src/lib/generated/crisis-lines';

/** L942: settings are checked at the first request. One slip in a key setting made every page fail, the numbers too. The real handle. */
vi.mock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'x'.repeat(48), CLINICAL_FIELD_KEY: 'a'.repeat(64), FIELD_KEYS: `2:${'b'.repeat(64)}`, FIELD_ACTIVE_KEY_ID: '2' } }));

describe('the server refuses its settings', () => {
  const ask = async (path: string, method = 'GET') => {
    const handle = (await import('../../src/hooks.server')).handle as unknown as (a: unknown) => Promise<Response>;
    const url = new URL('https://mcsa.test' + path), resolve = vi.fn(async () => new Response('the app'));
    return handle({ event: { url, locals: {}, cookies: { get: () => undefined }, request: new Request(url, { method }) }, resolve });
  };
  it.each(['/help', '/help/', '/help/numbers'])('%s still gives every number, every time it is asked', async (path) => {
    for (let i = 0; i < 2; i++) {
      const res = await ask(path), html = await res.text();
      expect([res.status, res.headers.get('x-content-type-options')]).toEqual([200, 'nosniff']);
      expect(res.headers.get('content-security-policy')).toContain("script-src 'none'");
      for (const l of crisisLines) expect(html).toContain(l.href);
    }
  });
  it('everything else is refused: nothing runs on settings that are wrong', async () => {
    for (const [path, method] of [['/', 'GET'], ['/helpful', 'GET'], ['/x/help', 'GET'], ['/help/numbers/x', 'GET'], ['/help', 'POST']]) await expect(ask(path, method), path).rejects.toThrow('REFUSING TO START');
  });
});
