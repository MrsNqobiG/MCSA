import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createHelpRequester, ticketOutcome } from '../../src/lib/help-request.js';

/**
 * L324 (supervisor finding, 28 Nov; operator 28 Nov: "Take him to help"; L324 gate BLOCK, 28 Nov).
 * His kept "I'm not safe" request, refused by our server with 403 consent_required, was deleted with nothing said.
 * Now, on both paths (the in-app attempt and the kept copy sent at a flush):
 *  - he is asked in the moment, as L133 asks, and the kept copy STAYS on the phone, marked as waiting for his answer
 *    (never resent), until he answers: a page that dies before he answers loses nothing;
 *  - each request is asked about at most once, and never while another request of his is still going;
 *  - a Yes keeps the time of his FIRST tap, so the on-call person knows how long he has waited;
 *  - every refusal says so on the line under the numbers: never a blank line after a refused request.
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });

const CONSENT = { ok: false, reason: 'consent_required', helpUrl: '/help' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('ticketOutcome: the final decision on our answer, for the in-app attempt and the kept copy', () => {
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

type Seen = { states: string[]; asked: { ref: string; tappedAt: number }[]; awaiting: string[]; removed: number; ref: string; bodies: Record<string, unknown>[]; kept: Record<string, unknown>[] };
function requester(answer: () => Response | Promise<Response> = () => { throw new Error('no signal'); }, canKeep = true) {
  const seen: Seen = { states: [], asked: [], awaiting: [], removed: 0, ref: '', bodies: [], kept: [] };
  const r = createHelpRequester({
    enqueue: async (_p: string, body: { clientRef: string }) => { if (!canKeep) throw new Error('no storage'); seen.ref = body.clientRef; seen.kept.push(body); },
    removeQueued: async () => { seen.removed++; },
    setState: (s: string) => { seen.states.push(s); },
    askNow: (p: { ref: string; tappedAt: number }) => { seen.asked.push(p); },
    fetchImpl: (async (_u: string, init: { body: string }) => { seen.bodies.push(JSON.parse(init.body)); return answer(); }) as unknown as typeof fetch
  });
  return { r, seen };
}

describe('the in-app attempt answered consent_required', () => {
  it('asks him with the request and its first tap time; the kept copy is DELETED (our server answered: Gate 0.5 row 13)', async () => {
    const { r, seen } = requester(() => json(403, CONSENT));
    const before = Date.now();
    await r.start();
    expect(seen.asked).toHaveLength(1);
    expect(seen.asked[0].ref).toBe(seen.ref);
    expect(seen.asked[0].tappedAt).toBeGreaterThanOrEqual(before);
    expect(seen.removed, 'the copy goes once the server has answered').toBe(1);
    expect(seen.states.at(-1)).toBe('notSentAsk');
  });
  it('a later flush answer for the same request never asks a second time', async () => {
    const { r, seen } = requester(() => json(403, CONSENT));
    await r.start();
    r.settledByQueue(seen.ref, 'ask', Date.now());
    expect(seen.asked).toHaveLength(1);
  });
});

describe('settledByQueue: the kept copy answered at a flush', () => {
  it('ask, for a request kept before this app opened: asked once, with its first tap time; the line says not sent', () => {
    const { r, seen } = requester();
    r.settledByQueue('ref-from-an-earlier-open', 'ask', 1000);
    r.settledByQueue('ref-from-an-earlier-open', 'ask', 1000); // the flush can answer twice (reask): one question
    expect(seen.asked).toEqual([{ ref: 'ref-from-an-earlier-open', tappedAt: 1000 }]);
    expect(seen.states).toEqual(['notSentAsk']);
  });
  it('ask, for the request on screen: its attempts stop, he is asked, the line says not sent', async () => {
    const { r, seen } = requester();
    await r.start(); // no signal: kept, attempts scheduled
    r.settledByQueue(seen.ref, 'ask', 1234);
    expect(seen.asked).toEqual([{ ref: seen.ref, tappedAt: 1234 }]);
    expect(seen.states.at(-1)).toBe('notSentAsk');
    r.cancel();
  });
  it('ask for an older request while a newer one is still going: not asked now (the copy stays waiting for the next open)', async () => {
    const { r, seen } = requester();
    await r.start();
    r.settledByQueue('an-older-ref', 'ask', 1000);
    expect(seen.asked).toHaveLength(0);
    expect(seen.states.at(-1)).toBe('queued');
    r.cancel();
  });
  it('refused (not consent), with nothing on screen: the line says not sent, never blank', () => {
    const { r, seen } = requester();
    r.settledByQueue('ref-x', 'refused', 1000);
    expect(seen.states).toEqual(['notSent']);
    expect(seen.asked).toHaveLength(0);
  });
  it('sent: the line says sent; never asks', async () => {
    const { r, seen } = requester();
    await r.start();
    r.settledByQueue(seen.ref, 'sent', 1000);
    expect(seen.states.at(-1)).toBe('sent');
    expect(seen.asked).toHaveLength(0);
  });
});

describe('his answer', () => {
  it('Yes keeps the time of his first tap: the on-call person sees how long he has waited', async () => {
    const { r, seen } = requester(() => json(200, { ok: true, ticketId: 't' }));
    const firstTap = Date.now() - 3 * 3600_000;
    await r.start({ askedNow: true, tappedAt: firstTap });
    expect(seen.bodies[0]).toMatchObject({ askedNow: true, consented: true });
    expect(Number(seen.bodies[0].attemptedSeconds)).toBeGreaterThanOrEqual(3 * 3600 - 2);
  });
  it('a tap time from the future or not a number is ignored (now is used)', async () => {
    const { r, seen } = requester(() => json(200, { ok: true, ticketId: 't' }));
    await r.start({ askedNow: true, tappedAt: Date.now() + 3600_000 });
    expect(Number(seen.bodies[0].attemptedSeconds)).toBeLessThan(5);
  });
  it('after he answered, a late flush answer for that request never asks again', () => {
    const { r, seen } = requester();
    r.settledByQueue('ref-a', 'ask', 1000);
    r.answered('ref-a');
    r.settledByQueue('ref-a', 'ask', 1000);
    expect(seen.asked).toHaveLength(1);
  });
});

describe('the in-app attempt: other answers', () => {
  it('our definite refusal (400): the line says not sent, never blank', async () => {
    const { r, seen } = requester(() => json(400, { ok: false, helpUrl: '/help' }));
    await r.start();
    expect(seen.states.at(-1)).toBe('notSent');
    expect(seen.removed).toBe(1);
  });
});

/**
 * L324 gate (30 Nov). (1) His single-use consent must be stamped when he said YES, never at his first tap: the Yes run
 * sends answeredSeconds (0 at the Yes) beside attemptedSeconds (since the first tap, for the on-call person), and the
 * kept copy keeps answeredAt so a flush hours later still says when he answered. (2) "Your saved request…" is said only
 * when the request WAS saved; when the phone could not keep it the line stays as before L324 (no approved wording yet).
 */
describe('the consent time and the wait are two different times (L324 gate)', () => {
  it('a Yes about an earlier request: attemptedSeconds counts from the first tap, answeredSeconds from the Yes', async () => {
    const { r, seen } = requester(() => json(200, { ok: true, ticketId: 't' }));
    const firstTap = Date.now() - 3 * 3600_000;
    const yesAt = Date.now();
    await r.start({ askedNow: true, tappedAt: firstTap });
    expect(Number(seen.bodies[0].attemptedSeconds)).toBeGreaterThanOrEqual(3 * 3600 - 2);
    expect(Number(seen.bodies[0].answeredSeconds)).toBeLessThan(3);
    const kept = seen.kept[0] as { tappedAt: number; answeredAt: number };
    expect(kept.tappedAt).toBe(firstTap);
    expect(kept.answeredAt).toBeGreaterThanOrEqual(yesAt);
  });
  it('a request that is not a Yes carries no answer time at all', async () => {
    const { r, seen } = requester(() => json(200, { ok: true, ticketId: 't' }));
    await r.start();
    expect(seen.bodies[0]).not.toHaveProperty('answeredSeconds');
    expect(seen.kept[0]).not.toHaveProperty('answeredAt');
  });
});

describe('"saved" is said only when it was saved (L324 gate)', () => {
  it('consent refusal for a request the phone could NOT keep: asked, but the line makes no "saved" claim', async () => {
    const { r, seen } = requester(() => json(403, CONSENT), false);
    await r.start();
    expect(seen.asked).toHaveLength(1);
    expect(seen.states).not.toContain('notSentAsk');
    expect(seen.states.at(-1), 'L397 (operator 30 Nov: "Build + mark clinician-unsigned"): its own honest line, never blank').toBe('notSentAskUnsaved');
    expect(seen.awaiting).toEqual([]);
  });
  it('other refusal for a request the phone could NOT keep: no "saved" claim either', async () => {
    const { r, seen } = requester(() => json(400, { ok: false, helpUrl: '/help' }), false);
    await r.start();
    expect(seen.states).not.toContain('notSent');
    expect(seen.states.at(-1), 'L397: its own honest line, never blank').toBe('notSentUnsaved');
  });
  it('L397: the two unsaved lines make no "saved" claim, say it was not sent, end on the numbers, and are marked clinician-unsigned', async () => {
    const copy = (await import('../../config/copy-overrides.v0.json')).default as unknown as { additions: Record<string, { value: string; status: string }> };
    for (const k of ['ticketNotSentUnsaved', 'ticketNotSentAskUnsaved']) {
      const e = copy.additions[k];
      expect(e.value).not.toMatch(/saved request/i);
      expect(e.value).toMatch(/not sent/);
      expect(e.value).toMatch(/could not keep it/);
      expect(e.value).toMatch(/The numbers above work now\.$/);
      expect(e.status).toMatch(/CLINICIAN-UNSIGNED/);
    }
    const wire = (await import('node:fs')).readFileSync('src/lib/mockup-runtime/wire.js', 'utf8');
    expect(wire).toMatch(/notSentUnsaved: 'ticketNotSentUnsaved'/);
    expect(wire).toMatch(/notSentAskUnsaved: 'ticketNotSentAskUnsaved'/);
  });
  it('the same answers for a request that WAS kept keep the operator-approved lines', async () => {
    const a = requester(() => json(403, CONSENT));
    await a.r.start();
    expect(a.seen.states.at(-1)).toBe('notSentAsk');
    const b = requester(() => json(400, { ok: false, helpUrl: '/help' }));
    await b.r.start();
    expect(b.seen.states.at(-1)).toBe('notSent');
  });
});

describe('the line under the numbers is about one request (L324 gate 3)', () => {
  it("an answer about an OLDER kept copy never overwrites the line about the request he made in this open", async () => {
    const { r, seen } = requester(() => json(200, { ok: true, ticketId: 't' }));
    await r.start(); // his request in this open: sent
    expect(seen.states.at(-1)).toBe('sent');
    r.settledByQueue('older-ref', 'refused');
    r.settledByQueue('older-ref-2', 'ask', Date.now() - 60_000);
    expect(seen.states.at(-1), 'the line still says his request was sent').toBe('sent');
    expect(seen.asked.map((a) => a.ref), 'he is still asked about the older one').toEqual(['older-ref-2']);
  });
  it('with no request of this open on screen, the older one is said on the line', () => {
    const { r, seen } = requester();
    r.settledByQueue('older-ref', 'refused');
    expect(seen.states.at(-1)).toBe('notSent');
  });
});
