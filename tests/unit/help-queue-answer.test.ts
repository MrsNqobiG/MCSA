import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createHelpRequester } from '../../src/lib/help-request.js';
/**
 * "I'm not <name>" (N20) while the phone's queue is already sending the first copy, the one WITHOUT the mark. Its answer is about a request
 * he has just said is not that man's: it must not end the marked one, nor be the last word he reads.
 */
type Body = { notHim?: boolean; clientRef: string };
const g = globalThis as { window?: unknown }; let had: unknown, on = new Set<() => void>();
beforeEach(() => { vi.stubGlobal('navigator', { onLine: false }); had = g.window; on = new Set(); g.window = { addEventListener: (_: string, l: () => void) => on.add(l), removeEventListener: (_: string, l: () => void) => on.delete(l) }; });
afterEach(() => { vi.unstubAllGlobals(); g.window = had; });
const soon = () => new Promise((ok) => setTimeout(ok, 5)), backOnline = async () => { for (const l of [...on]) l(); await soon(); };
/** a page whose own tries fail until `signal`; `full`: the phone keeps no marked copy */
function page({ full = false } = {}) {
  const p = { signal: false, states: [] as string[], sent: [] as Body[], kept: [] as Body[], gate: null as Promise<void> | null };
  const r = createHelpRequester({
    enqueue: async (_: string, b: Body) => { if (full && b.notHim) throw new Error('full'); p.kept.push(b); }, removeQueued: async () => { p.kept.length = 0; }, setState: (s) => { p.states.push(s); },
    fetchImpl: (async (_: string, o: { body: string }) => { if (!p.signal) throw new Error('no signal'); const b = JSON.parse(o.body) as Body; p.sent.push(b); if (p.gate) await p.gate;
      return new Response(JSON.stringify({ ok: true, line: b.notHim ? 'sentNoReply' : undefined }), { status: 200, headers: { 'content-type': 'application/json' } }); }) as unknown as typeof fetch
  });
  return { p, r, says: () => p.states.at(-1) };
}
/** pressed with no signal and kept; the queue takes that copy to send it; then he says it isn't him */
async function notHimWhileQueueSends(o = {}) { const x = page(o); await x.r.start(); const first = x.p.kept[0]; await x.r.notHim(); return { ...x, first }; }

it.each([['the marked copy is kept', false], ['the phone keeps nothing', true]])('no signal here, then the queue\'s answer to the first copy: %s, and this page still sends the marked one', async (_, full) => {
  const { p, r, says, first } = await notHimWhileQueueSends({ full }), before = says();
  expect(before).toBe(full ? 'notSaved' : 'queued');
  r.settledByQueue(first.clientRef, true, undefined, first);
  expect(says(), 'the team has it, under a name that is not his').toBe('nameStays'); expect(p.kept).toHaveLength(full ? 0 : 1);
  p.signal = true; await backOnline();
  expect(p.sent.map((b) => b.notHim)).toEqual([true]); expect(p.sent[0].clientRef).toBe(first.clientRef); expect(says()).toBe('sentNoReply'); r.cancel();
});

it('the marked try is on its way when that answer comes: the line ends on "without a name"', async () => {
  const x = page(); let land = () => {}; await x.r.start(); const first = x.p.kept[0];
  x.p.signal = true; x.p.gate = new Promise((ok) => { land = ok; }); const said = x.r.notHim(); await soon(); expect(x.p.sent.map((b) => b.notHim)).toEqual([true]);
  x.r.settledByQueue(first.clientRef, true, undefined, first); land(); await said; await soon();
  expect(x.says()).toBe('sentNoReply'); expect(x.p.kept, 'nothing waits any more').toEqual([]); x.r.cancel();
});

it('the first copy is refused, not sent: the marked request still goes', async () => {
  const { p, r, says, first } = await notHimWhileQueueSends();
  r.settledByQueue(first.clientRef, false, undefined, first); expect(says(), 'the line does not go blank').toBe('queued');
  p.signal = true; await backOnline(); expect(p.sent.map((b) => b.notHim)).toEqual([true]); expect(says()).toBe('sentNoReply'); r.cancel();
});

it('the check: the queue\'s answer to the MARKED copy does end it', async () => {
  const { p, r, says } = await notHimWhileQueueSends(), marked = p.kept[0]; expect(marked.notHim).toBe(true);
  r.settledByQueue(marked.clientRef, true, 'sentNoReply', marked); expect(says()).toBe('sentNoReply');
  p.signal = true; await backOnline(); expect(p.sent, 'never a second time').toEqual([]); r.cancel();
});
it('the check: nobody said "it isn\'t me": the queue\'s answer ends it, as before', async () => {
  const { p, r, says } = page(); await r.start(); r.settledByQueue(p.kept[0].clientRef, true, undefined, p.kept[0]); expect(says()).toBe('sent');
  p.signal = true; await backOnline(); expect(p.sent).toEqual([]); r.cancel();
});

it('F305: unanswered until MCSA answers: with no request, with every kind of "not yet", and after a yes, a no and a log-out', async () => {
  const { p, r } = page(); expect(r.unanswered(), 'no request').toBe(false);
  await r.start(); expect(r.unanswered()).toBe(true); expect(r.taken()).toBe(false);
  r.keptIsGone(); expect(r.unanswered(), 'its copy is gone, the page still sends it').toBe(true); expect(r.taken()).toBe(true);
  p.signal = true; await backOnline(); expect(p.sent).toHaveLength(1); expect(r.unanswered(), 'answered').toBe(false);
  p.signal = false; await r.start(); expect(r.unanswered(), 'a new one').toBe(true); expect(r.taken(), 'of its own').toBe(false);
  r.settledByQueue(r.ref(), false); expect(r.unanswered(), 'refused').toBe(false);
  await r.start(); r.cancel(); expect(r.unanswered(), 'called off').toBe(false);
});

it('F305: a phone that never kept it: unanswered, and no log-out took it', async () => {
  const x = createHelpRequester({ enqueue: async () => { throw new Error('logged out'); }, removeQueued: async () => {}, setState: () => {}, fetchImpl: (async () => { throw new Error('no signal'); }) as unknown as typeof fetch });
  await x.start(); x.keptIsGone(); expect(x.unanswered()).toBe(true); expect(x.taken()).toBe(false); x.cancel();
});

it.each([
  ['the same man is still here', 'a', 'a', '', undefined], ['the phone has not named anybody again yet', 'a', '', '', undefined], ['another man is here', 'a', 'b', '', true],
  ['nobody was named, and now somebody is', '', 'b', '', true], ['the page knows his name: MCSA compares it itself', 'a', 'b', 'a_man', undefined]
])('F307: pressed with no signal, then it is sent: %s', async (_, before, after, handle, marked) => {
  let here = before, signal = false; const sent: (Body & { pageHandle?: string; askedNow?: boolean })[] = [], kept: Body[] = [];
  const r = createHelpRequester({ enqueue: async (_: string, b: Body) => { kept.push(b); }, removeQueued: async () => { kept.length = 0; }, setState: () => {}, pageHandle: () => handle, whoIsHere: () => here,
    fetchImpl: (async (_: string, o: { body: string }) => { if (!signal) throw new Error('no signal'); sent.push(JSON.parse(o.body)); return new Response('{"ok":true}', { status: 200, headers: { 'content-type': 'application/json' } }); }) as unknown as typeof fetch });
  await r.start({ askedNow: true }); expect(kept).toHaveLength(1); const bodies = [...kept], ref = r.ref(); here = after; signal = true; await backOnline();
  expect(sent).toHaveLength(1); expect(sent[0].clientRef).toBe(ref); expect(sent[0].notHim).toBe(marked); for (const x of [before, after]) if (x) expect(Object.values({ ...sent[0], ...bodies[0] }), 'the hash stays in this page').not.toContain(x); expect(sent[0].pageHandle).toBe(handle || undefined);
  expect(sent[0].askedNow, 'a yes given for that man is not sent as the next one\'s').toBe(marked ? undefined : true); expect(kept).toEqual([]); r.cancel();
});
