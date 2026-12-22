import { describe, it, expect } from 'vitest';
import { classifyAnswer } from '../../src/lib/server-answer.js';

/**
 * Light gate L141-148 blocker (MockupApp.svelte:111): a 429, 404 or 413 from the demo link's proxy counted as "the
 * server answered", so the phone DELETED the kept help request. Only our own app may settle a kept request: a 2xx with
 * ok, or one of the app's own definite refusals (400, 403, 409, each a JSON body with ok:false). Anything else (a proxy
 * page, a rate limit, a gateway error, a body that is not ours) is "try again", and the kept copy stays.
 */
const html = null; // a proxy's HTML page: res.json() fails, so the caller passes null

describe('classifyAnswer: only our own server settles a kept request', () => {
  it('our server accepted it: sent', () => {
    expect(classifyAnswer(200, { ok: true, ticketId: 'x' })).toBe('sent');
  });
  it('our server accepted it with any 2xx: sent; a 3xx is not an answer', () => {
    expect(classifyAnswer(201, { ok: true })).toBe('sent');
    expect(classifyAnswer(299, { ok: true })).toBe('sent');
    expect(classifyAnswer(300, { ok: true })).toBe('retry');
  });
  it.each([
    [400, { ok: false, helpUrl: '/help' }], // a malformed request: retrying never helps
    [403, { ok: false, helpUrl: '/help', reason: 'consent_required' }], // he withdrew the switch
    [409, { ok: false, reason: 'queued_by_someone_else', helpUrl: '/help' }] // not his: never sent as another man
  ])('our server definitely refused it (%i): refused, never retried', (status, body) => {
    expect(classifyAnswer(status, body)).toBe('refused');
  });
  it.each([
    [403, { ok: false, reason: 'cross_origin', helpUrl: '/help' }], // step 4 review: our own CSRF guard on a mismatched address is a set-up fault, not his refusal
    [403, { ok: false }],
    [403, { ok: false, reason: 'something_else' }],
    [409, { ok: false }],
    [409, { ok: false, reason: 'conflict' }]
  ])('a %i that is not one of our definite refusals: retry, the kept copy stays', (status, body) => {
    expect(classifyAnswer(status, body)).toBe('retry');
  });
  it.each([
    [429, html], [404, html], [413, html], [502, html], [530, html], [503, html], [401, html], [403, html], [400, html], [409, html],
    [429, { error: 'rate limited' }], [404, { message: 'Not Found' }], [413, { message: 'Payload Too Large' }],
    [500, { ok: false, reason: 'error' }], [503, { ok: false, reason: 'store_unavailable' }], [401, { ok: false, reason: 'signed_out' }]
  ])('a %i that is not a definite refusal from our app: retry, the kept copy stays', (status, body) => {
    expect(classifyAnswer(status, body)).toBe('retry');
  });
  it('a 200 whose body is not ours (a proxy page, or ok missing): retry', () => {
    expect(classifyAnswer(200, null)).toBe('retry');
    expect(classifyAnswer(200, { hello: 'world' })).toBe('retry');
  });
});
