import { describe, it, expect } from 'vitest';
import { GET } from '../../src/routes/help/+server';

/**
 * L326 (FF1 gate, 28 Nov): the worker now re-checks the card with the network on every open of /help with signal
 * (cache: 'no-store', sending the kept card's own ETag), so a corrected card can no longer be held back by the browser's own cache for a day. On prepaid
 * data that check must cost almost nothing when the card has not changed: /help carries a validator (ETag) and answers
 * a matching If-None-Match with an empty 304. The long max-age stays (it keeps the card for a browser with no worker).
 */
const call = (headers: Record<string, string> = {}) =>
  (GET as unknown as (e: { request: Request }) => Response)({ request: new Request('https://localhost/help', { headers }) });

describe('/help validator', () => {
  it('the card carries a strong ETag and keeps its long cache lifetime', async () => {
    const res = call();
    expect(res.status).toBe(200);
    expect(res.headers.get('etag')).toMatch(/^"[A-Za-z0-9_-]{16,}"$/);
    expect(res.headers.get('cache-control')).toBe('public, max-age=86400, stale-while-revalidate=2592000');
    expect(await res.text()).toContain('href="tel:');
  });
  it('a matching If-None-Match: 304 with no body, same ETag', async () => {
    const etag = call().headers.get('etag') ?? '';
    const res = call({ 'if-none-match': etag });
    expect(res.status).toBe(304);
    expect(await res.text()).toBe('');
    expect(res.headers.get('etag')).toBe(etag);
  });
  it('a different or malformed If-None-Match: the full card', async () => {
    for (const v of ['"old"', 'W/"nope"', 'garbage', '']) {
      const res = call(v ? { 'if-none-match': v } : {});
      expect(res.status).toBe(200);
      expect(await res.text()).toContain('href="tel:');
    }
  });
  it('If-None-Match: * matches (RFC 9110), so 304', () => {
    expect(call({ 'if-none-match': '*' }).status).toBe(304);
  });
});
