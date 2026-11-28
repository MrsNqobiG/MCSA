import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createHelpRequester, ticketOutcome } from '../../src/lib/help-request.js';

/**
 * Q1 (supervisor finding, 28 Nov): his KEPT "I'm not safe" request, refused by our server with 403 consent_required
 * at the last ask of a flush, was deleted with nothing said (MockupApp sendQueued -> settledByQueue(ref, false) set the
 * line to ''). The in-app attempt treats the same answer as "ask him in the moment" (L133). The kept copy now decides
 * its answer with the same function and asks him the same way, even when the request was made before this app opened.
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });

const CONSENT = { ok: false, reason: 'consent_required', helpUrl: '/help' };

describe('ticketOutcome: one decision for the in-app attempt and the kept copy', () => {
  it('our yes: sent', () => expect(ticketOutcome(200, { ok: true, ticketId: 't' }, false)).toBe('sent'));
  it('our 403 consent_required: ask him in the moment', () => expect(ticketOutcome(403, CONSENT, false)).toBe('ask'));
  it('consent_required after he already said Yes in the moment: refused (never a second ask, never a loop)', () =>
    expect(ticketOutcome(403, CONSENT, true)).toBe('refused'));
  it('our other definite refusal: refused', () => expect(ticketOutcome(400, { ok: false, helpUrl: '/help' }, false)).toBe('refused'));
  it('a proxy page or no JSON: try again', () => {
    expect(ticketOutcome(403, null, false)).toBe('retry');
    expect(ticketOutcome(502, null, false)).toBe('retry');
  });
});

function requester() {
  const seen = { states: [] as string[], asked: 0, ref: '' };
  const r = createHelpRequester({
    enqueue: async (_p: string, body: { clientRef: string }) => { seen.ref = body.clientRef; },
    removeQueued: async () => {},
    setState: (s) => { seen.states.push(s); },
    askNow: () => { seen.asked++; },
    fetchImpl: (async () => { throw new Error('no signal'); }) as typeof fetch
  });
  return { r, seen };
}

describe('settledByQueue: the kept copy answered at a flush', () => {
  it('ask, for the request on screen: the attempts stop and he is asked in the moment', async () => {
    const { r, seen } = requester();
    await r.start(); // no signal: kept, attempts scheduled
    const ref = seen.ref;
    r.settledByQueue(ref, 'ask');
    expect(seen.asked).toBe(1);
    expect(seen.states.at(-1)).toBe('');
    r.cancel();
  });
  it('ask, for a request kept before this app opened (no request on screen): he is still asked', () => {
    const { r, seen } = requester();
    r.settledByQueue('ref-from-an-earlier-open', 'ask');
    expect(seen.asked).toBe(1);
    expect(seen.states).toEqual([]); // nothing on screen to change
  });
  it('sent and refused never ask', async () => {
    const { r, seen } = requester();
    await r.start();
    const ref = seen.ref;
    r.settledByQueue(ref, 'refused');
    r.settledByQueue('other', 'sent');
    expect(seen.asked).toBe(0);
    expect(seen.states.at(-1)).toBe('');
    r.cancel();
  });
});
