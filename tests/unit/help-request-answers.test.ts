import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach, vi } from 'vitest';
import { createHelpRequester, WAITING } from '../../src/lib/help-request.js';

/**
 * Step 4 review (9 Nov): the in-app attempts for "I'm not safe" (help-request.js) must treat only OUR server's answer as
 * final. A proxy's HTML 400/403 page is "try again": the kept copy stays and the line says "queued", never blank. Our
 * own definite refusals still stop it, and consent_required still asks him in the moment (L133).
 */
const g = globalThis as unknown as { window?: unknown };
let had: unknown;
beforeAll(() => { had = g.window; g.window = { addEventListener() {}, removeEventListener() {} }; });
afterAll(() => { g.window = had; });
// "no signal" is only ever said where the phone says so itself; the tests about a phone that thinks it is online set it
const onLine = (yes: boolean) => vi.stubGlobal('navigator', { onLine: yes });
beforeEach(() => onLine(false));
afterEach(() => { vi.unstubAllGlobals(); });

const html = (status: number) => new Response('<!doctype html><p>proxy</p>', { status, headers: { 'content-type': 'text/html' } });
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function run(answer: () => Response) {
  const states: string[] = [];
  const removed: number[] = [];
  const asked: number[] = [];
  const r = createHelpRequester({
    enqueue: async () => {},
    removeQueued: async () => { removed.push(1); },
    setState: (s) => { states.push(s); },
    askNow: () => { asked.push(1); },
    fetchImpl: (async () => answer()) as typeof fetch
  });
  await r.start();
  const out = { states: [...states], removed: removed.length, asked: asked.length }; // before cancel(), which blanks the line
  r.cancel(); // no later attempts in a unit test
  return out;
}

describe('the in-app attempts: only our own server settles a help request', () => {
  it.each([[400, 'queuedOther'], [403, 'queuedOther'], [404, 'queuedOther'], [413, 'queuedOther'], [429, 'queuedOther'], [500, 'queuedNotSure'], [502, 'queuedNotSure'], [503, 'queuedNotSure'], [504, 'queuedNotSure']])('a proxy\'s HTML %i: try again, the kept copy stays, the line says %s', async (status, line) => {
    const out = await run(() => html(status));
    expect(out.removed).toBe(0);
    expect(out.asked).toBe(0);
    expect(out.states.at(-1)).toBe(line);
  });
  it('our CSRF 403 (a set-up fault, not his refusal): try again, the kept copy stays', async () => {
    const out = await run(() => json(403, { ok: false, reason: 'cross_origin', helpUrl: '/help' }));
    expect(out.removed).toBe(0);
    expect(out.states.at(-1)).toBe('queuedOurs');
  });
  it('our own 500 may have come after it was stored; our own 503 did not', async () => {
    expect((await run(() => json(500, { ok: false }))).states.at(-1)).toBe('queuedNotSure');
    expect((await run(() => json(503, { ok: false, reason: 'store_unavailable' }))).states.at(-1)).toBe('queuedOurs');
  });
  it('it went and the answer was lost on the way: the phone thinks it is online, so nobody can say it was not sent', async () => {
    const lost = () => { throw new TypeError('x'); };
    onLine(true); expect((await run(lost)).states.at(-1)).toBe('queuedNotSure');
    onLine(false); expect((await run(lost)).states.at(-1)).toBe('queued');
  });
  it('a 200 that is not ours (no ok:true): try again', async () => {
    const out = await run(() => json(200, { hello: 'world' }));
    expect(out.removed).toBe(0);
    expect(out.states).not.toContain('sent');
    expect(out.states.at(-1), 'a 200 nobody can read').toBe('queuedNotSure');
  });
  it('our server took it: sent, and the kept copy is removed', async () => {
    const out = await run(() => json(200, { ok: true, ticketId: 't' }));
    expect(out.states.at(-1)).toBe('sent');
    expect(out.removed).toBe(1);
  });
  it('our definite refusal (400): stops, the kept copy is removed, never shown as sent', async () => {
    const out = await run(() => json(400, { ok: false, helpUrl: '/help' }));
    expect(out.removed).toBe(1);
    expect(out.states).not.toContain('sent');
    expect(out.states.at(-1), 'F335: he is told').toBe('refused');
  });
  it('his switch was off on the server (403 consent_required): he is asked in the moment (L133)', async () => {
    const out = await run(() => json(403, { ok: false, reason: 'consent_required', helpUrl: '/help' }));
    expect(out.asked).toBe(1);
    expect(out.removed, 'it stays on the phone until he has answered').toBe(0);
    expect(out.states.at(-1)).toBe('');
  });
  it('only that very answer asks him: another refusal, or the same words with another number, does not', async () => {
    for (const [status, body] of [[403, { ok: false, reason: 'other', helpUrl: '/help' }], [403, { ok: false, helpUrl: '/help' }], [400, { ok: false, reason: 'consent_required', helpUrl: '/help' }], [503, { ok: false, reason: 'consent_required', helpUrl: '/help' }], [403, { reason: 'consent_required' }]] as const) expect((await run(() => json(status, body))).asked, `${status} ${JSON.stringify(body)}`).toBe(0);
  });
  it('he signs out while it is still being kept: nothing is sent', async () => {
    let kept = () => {}; const went: number[] = [];
    const r = createHelpRequester({ enqueue: () => new Promise<void>((ok) => { kept = ok; }), removeQueued: async () => {}, setState: () => {}, fetchImpl: (async () => { went.push(1); return json(200, { ok: true }); }) as unknown as typeof fetch });
    const run = r.start(); r.cancel(); kept(); await run;
    expect(went).toEqual([]);
  });
  it('he was asked and said yes, and MCSA has a later no of his: he is asked again, and the kept copy stays', async () => {
    const bodies: { askedNow?: boolean }[] = [], asked: number[] = [], states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { states.push(s); }, askNow: () => { asked.push(1); },
      fetchImpl: (async (_u: string, o: { body: string }) => { bodies.push(JSON.parse(o.body)); return json(403, { ok: false, reason: 'consent_required', helpUrl: '/help' }); }) as unknown as typeof fetch });
    await r.start({ askedNow: true } as never);
    expect([bodies.map((b) => b.askedNow), asked.length, states.at(-1)]).toEqual([[true], 1, '']);
    r.cancel();
  });
});
vi.restoreAllMocks();

describe('F41: another man has signed in on this phone since the page was opened', () => {
  async function shared(answers: (() => Response)[]) {
    const states: string[] = [], bodies: { pageHandle?: string; clientRef: string }[] = [];
    const r = createHelpRequester({
      enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { states.push(s); }, pageHandle: () => 'first_man',
      fetchImpl: (async (_u: string, o: { body: string }) => { bodies.push(JSON.parse(o.body)); return (answers.shift() ?? (() => html(502)))(); }) as unknown as typeof fetch
    });
    await r.start();
    return { r, states, bodies };
  }
  it('says whose page it is, and says "without your name" only when the server did that', async () => {
    const no = await shared([() => json(200, { ok: true, named: false, line: 'sentNoName' })]);
    expect(no.bodies[0].pageHandle).toBe('first_man');
    expect(no.states.at(-1)).toBe('sentNoName');
    expect((await shared([() => json(200, { ok: true, ticketId: 'x' })])).states.at(-1)).toBe('sent');
  });
  it('the live request already went, then the kept copy is refused: nothing is sent again (F43)', async () => {
    const { r, states, bodies } = await shared([() => json(200, { ok: true, named: false, line: 'sentNoReply' })]);
    r.notHisSession(bodies[0].clientRef);
    await new Promise((x) => setTimeout(x, 20));
    expect(bodies).toHaveLength(1);
    expect(states.at(-1)).toBe('sentNoReply');
  });
  it('his attempts are spent and the kept copy is refused as another man\'s: the live request goes once more, never silence', async () => {
    vi.useFakeTimers();
    try {
      const { r, states, bodies } = await shared([]);
      await vi.advanceTimersByTimeAsync(24 * 3600_000); // every scheduled attempt fails
      const spent = bodies.length;
      expect(spent, 'as many as the schedule says, and no more').toBe((await import('../../config/crisis-retry.v0.json')).default.attemptsAtSeconds.length);
      expect(states.at(-1)).toBe('queuedNotSure');
      r.notHisSession('another-ref');
      expect(bodies.length).toBe(spent);
      r.notHisSession(bodies[0].clientRef);
      await vi.advanceTimersByTimeAsync(1000);
      expect(bodies.length).toBe(spent + 1);
      expect(states.at(-1), 'nothing is kept any more, and he is told so').toBe('notSure');
      r.cancel();
    } finally { vi.useRealTimers(); }
  });
});

describe('nothing could be kept on his phone: the line says only what is known', () => {
  const words = async (key: string) => (await import('../../config/copy-overrides.v0.json')).default.additions[key as 'ticketNotSaved'].value;
  async function lost(fetchImpl: typeof fetch) {
    const states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => { throw new Error('storage is full'); }, removeQueued: async () => {}, setState: (s) => { states.push(s); }, fetchImpl });
    const run = r.start();
    return { r, states, run };
  }
  it('nobody could be reached: "no connection"', async () => {
    const { r, states, run } = await lost(async () => { throw new TypeError('x'); }); await run; r.cancel();
    expect(states.at(-2)).toBe('notSaved');
    expect(await words('ticketNotSaved')).toContain('no connection');
  });
  it.each([['a page from something on the way', () => html(502), 'notSure'], ['our own "not now"', () => json(503, { ok: false, reason: 'store_unavailable' }), 'notTaken'], ['turned away', () => html(413), 'notTaken']])('something answered, %s: not his signal', async (_w, answer, line) => {
    const { r, states, run } = await lost(async () => answer()); await run; r.cancel();
    expect(states.at(-2)).toBe(line);
    expect(await words('ticketNotTaken')).not.toContain('connection');
  });
  it('no answer in time: it may have gone, so it never says that it did not', async () => {
    vi.useFakeTimers();
    try {
      const { r, states, run } = await lost(((_u: string, o: RequestInit) => new Promise((_ok, no) => { o.signal!.addEventListener('abort', () => no(new DOMException('late', 'AbortError'))); })) as unknown as typeof fetch);
      await vi.advanceTimersByTimeAsync(12_000); await run; r.cancel();
      expect(states.at(-2)).toBe('notSure');
      expect(await words('ticketNotSure')).toMatch(/^We can't tell if it was sent/);
    } finally { vi.useRealTimers(); }
  });
  it('one try got no answer in time, the next surely failed: the first may still have arrived, so it never says "not sent"', async () => {
    vi.useFakeTimers();
    try {
      let n = 0, keeps = true;
      const states: string[] = [], late = (o: RequestInit) => new Promise<Response>((_ok, no) => { o.signal!.addEventListener('abort', () => no(new DOMException('late', 'AbortError'))); });
      const fetchImpl = (async (_u: string, o: RequestInit) => { if (++n === 1) return late(o); throw new TypeError('no signal'); }) as unknown as typeof fetch;
      const make = () => createHelpRequester({ enqueue: async () => { if (!keeps) throw new Error('storage is full'); }, removeQueued: async () => {}, setState: (s) => { states.push(s); }, fetchImpl });
      keeps = false;
      const r = make(), run = r.start();
      await vi.advanceTimersByTimeAsync(12_000); await run; await vi.advanceTimersByTimeAsync(60_000);
      expect([n > 1, states.at(-1)]).toEqual([true, 'notSure']); r.cancel();
      // kept on the phone, and then a log-out in another tab takes the copy: the same
      n = 0; keeps = true; states.length = 0;
      const k = make(), kept = k.start();
      await vi.advanceTimersByTimeAsync(12_000); await kept; expect(states.at(-1)).toBe('queuedNotSure');
      k.keptIsGone(); expect(states.at(-1)).toBe('notSure'); k.cancel();
    } finally { vi.useRealTimers(); }
  });
  it('each line sends him to a number, and each state has its line on the screen', async () => {
    const wire = (await import('node:fs')).readFileSync('src/lib/mockup-runtime/wire.js', 'utf8');
    for (const [state, key] of [['notSaved', 'ticketNotSaved'], ['notTaken', 'ticketNotTaken'], ['notSure', 'ticketNotSure'], ['queuedOurs', 'ticketQueuedOurs'], ['queuedNotSure', 'ticketQueuedNotSure'], ['nameStays', 'ticketNameStays'], ['notTried', 'ticketNotTried']]) {
      expect(await words(key)).toMatch(key === 'ticketNotTaken' ? /The numbers above work now\.$/ : /Please use a number above now\./); // the operator's own line, 30 Nov
      expect(wire).toContain(`${state}: '${key}'`);
    }
  });
  it('every line about his request that no clinician has signed is on their sheet, and the demo script and summary say what the phone says', async () => {
    const { readFileSync } = await import('node:fs'), { additions, overrides } = JSON.parse(readFileSync('config/copy-overrides.v0.json', 'utf8')) as Record<string, Record<string, { status?: string; value: string }>>;
    const sheet = readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8'), unsigned = Object.entries({ ...overrides, ...additions }).filter(([k, v]) => /^(ticket|askNow|help[A-Z]|sentAs|look|write|heavy)/.test(k) && /CLINICIAN-UNSIGNED/.test(v.status ?? '')).map(([k]) => k);
    expect(unsigned.length).toBeGreaterThan(25); expect(unsigned.filter((k) => !sheet.includes(`\`${k}\``))).toEqual([]);
    for (const [f, names] of [['src/lib/MockupApp.svelte', ['HELP_REFUSED_LINE', 'HELP_GONE_LINE', 'HELP_KEPT_LINE', 'HELP_NEVER_LINE', 'HELP_STAYS_LINE', 'HELP_HELD_LINE', 'HELP_DELETED_LINE', 'WAITING_LINE', 'REMOVED_LINE', 'CLEARED_LINE', 'STOPPED_LINE']], ['src/lib/offline-fallback.ts', ['busyPage']]] as const) for (const n of names) { expect(readFileSync(f, 'utf8')).toMatch(new RegExp(`(const|function) ${n}\\b`)); expect(sheet).toContain(`\`${n}\``); }
    const demo = readFileSync('docs/submission/DEMO_SCRIPT.md', 'utf8'), noSignal = demo.slice(demo.indexOf('\n## 1c '), demo.indexOf('\n## 1d ')); expect(noSignal.length).toBeGreaterThan(500); expect(noSignal, 'the section where it is shown, with the server stopped').toContain(additions.ticketQueuedNotSure.value); expect(noSignal).toContain(`**"${additions.ticketQueued.value}"**`); expect(readFileSync('src/lib/MockupApp.svelte', 'utf8')).toMatch(/MAYBE_LINE = "[^"]*We can't tell if it was sent yet\./); expect(readFileSync('docs/submission/TECHNICAL_SUMMARY.md', 'utf8')).toMatch(/shown as not sent yet \(or, when a try got no answer, "We can't tell yet if it was sent"\)/);
  });
  it('where the sheet quotes a line before its key, it is the whole line as the phone says it; and the summary says where he is asked', async () => {
    const { readFileSync } = await import('node:fs'), { additions } = JSON.parse(readFileSync('config/copy-overrides.v0.json', 'utf8')) as Record<string, Record<string, { value: string }>>, sheet = readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8'), app = readFileSync('src/lib/MockupApp.svelte', 'utf8');
    const quoted = [...sheet.matchAll(/"([^"]+)" \(`(\w+)`\)/g)].filter((m) => m[2] in additions); expect(quoted.map((m) => m[2])).toEqual(expect.arrayContaining(['ticketSentNoReply', 'ticketSignedOut'])); for (const [, says, key] of quoted) expect(says, key).toBe(additions[key].value);
    expect(sheet).toContain(app.match(/HELP_HELD_LINE = "([^"]+)"/)![1]); expect(readFileSync('docs/submission/TECHNICAL_SUMMARY.md', 'utf8')).not.toContain('still on the numbers when we can');
  });
  it('nobody signed in: the four documents say what the phone does, and none still says "numbers only"', async () => {
    const { readFileSync } = await import('node:fs');
    for (const f of ['docs/submission/HONESTY_REPORT.md', 'docs/submission/DECK_OUTLINE.md', 'docs/submission/TECHNICAL_SUMMARY.md']) { const s = readFileSync(f, 'utf8'); expect(s, f).toMatch(/Nobody signed in: the numbers first, and his request goes at once without his name/); expect(s, f).toMatch(/could not check who is signed in, nothing goes/); expect(s, f).not.toMatch(/Signed out: (the )?numbers only|sees the numbers only/); for (const only of s.match(/[^."|]*reaches the on-call team[^."|]*only if[^."|]*\./g) ?? []) expect(only, `${f}: with nobody signed in it goes without a yes`).toMatch(/Signed in/); }
    const sheet = readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8'); expect(sheet).toContain('Where nobody is signed in, every press of "I\'m not safe" goes at once without his name'); expect(sheet).not.toContain('still sends nothing');
  });
  it('a press while we could not check: each document that says it goes by itself within 30 seconds says under which condition; and none still says what was true before the request was kept', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    for (const f of readdirSync('docs/submission').filter((n) => n.endsWith('.md'))) {
      const s = readFileSync(`docs/submission/${f}`, 'utf8'); expect(s, f).not.toMatch(/treated as signed out|F-009 \(open\)|sent once, with no retry/);
      for (const m of s.matchAll(/within 30 seconds/g)) { const near = s.slice(m.index, m.index + 330); expect(near, f).toMatch(/nobody is/); expect(near, `${f}: as his only with the switch on`).toMatch(/Crisis features (are )?on/); }
    }
    for (const f of ['DECK_OUTLINE', 'TECHNICAL_SUMMARY', 'HONESTY_REPORT']) expect(readFileSync(`docs/submission/${f}.md`, 'utf8'), f).toContain('within 30 seconds');
  });
  it('what he reads about something kept on his phone is true while the app stays open too: it is tried again then, and not only the next time he opens it', async () => {
    const app = (await import('node:fs')).readFileSync('src/lib/MockupApp.svelte', 'utf8'), said = [...app.matchAll(/^ {2}const (\w+_LINE) = (["'])(.*?)(?<!\\)\2;/gm)].map((m) => [m[1], m[3]] as const); expect(said.length).toBeGreaterThan(12); expect(said.map(([n]) => n)).toEqual(expect.arrayContaining(['QUEUED_LINE', 'LATER_LINE', 'MAYBE_LINE']));
    for (const [name, words] of said) expect(words, name).not.toMatch(/next time you open/);
  });
  it('the sheet quotes the lines above a question about an earlier press as the phone says them', async () => {
    const { readFileSync } = await import('node:fs'), { additions } = JSON.parse(readFileSync('config/copy-overrides.v0.json', 'utf8')) as Record<string, Record<string, { value: string }>>, sheet = readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8');
    const bullet = sheet.split('\n').filter((l) => l.includes('a line above the question says which press it is about')); expect(bullet).toHaveLength(1);
    for (const k of ['askNowKept', 'askNowEarly', 'askNowQuestion']) { expect(additions[k].value.length, k).toBeGreaterThan(10); if (k !== 'askNowQuestion') expect(bullet[0]).toContain(`"${additions[k].value}"`); }
    expect(bullet[0], 'gate 19, 12: only the kept one shows its age').toMatch(/Of a request kept on his phone\*\* he reads how old it was.*Of the other two nobody ever sees it/); expect(bullet[0]).toContain(`"${additions.askNowAgain.value}"`);
    expect(sheet, 'nothing it says is shown may be a line that no longer exists').not.toContain('It is still on this phone');
  });
  it('the sheet asks the lawyer about his Yes where consent stands, about a switch that sends an older request, and about what ties the two stores', async () => {
    const sheet = (await import('node:fs')).readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8'), lawyer = sheet.slice(sheet.indexOf('## 4.')).split('\n## ')[0].split('\n').filter((l) => l.startsWith('- For the lawyer: '));
    for (const part of [['says Yes in the moment', 'noteYes'], ['"Lets the composer offer help when words get heavy."', '9(b) and 9(f)'], ['share no number', 'our own secret']]) expect(lawyer.filter((l) => part.every((p) => l.includes(p))), part[0]).toHaveLength(1);
    for (const f of ['config/settings-account.v0.json', 'docs/submission/DECK_OUTLINE.md', 'docs/submission/DEMO_SCRIPT.md', 'docs/submission/HONESTY_REPORT.md', 'docs/submission/TECHNICAL_SUMMARY.md', 'config/copy-overrides.v0.json']) expect((await import('node:fs')).readFileSync(f, 'utf8'), `${f}: where his phone can't say, we only have our words of that day`).not.toMatch(/exact words (you|he) (agreed|saw)|those exact words|exact words of that switch/i);
  });
  it('every time on the crisis path that is marked unsigned stands in the sheet\'s table of values, by its own name', async () => {
    const { readFileSync } = await import('node:fs'), cfg = JSON.parse(readFileSync('config/crisis-retry.v0.json', 'utf8')) as Record<string, unknown>, sheet = readFileSync('docs/quality/signoff/clinician-crisis-path.md', 'utf8'), table = sheet.slice(sheet.indexOf('## 2.'), sheet.indexOf('## 3.'));
    const unsigned = Object.keys(cfg).filter((k) => k.endsWith('Status') && String(cfg[k]).includes('CLINICIAN-UNSIGNED')); expect(unsigned.length).toBeGreaterThan(5);
    for (const note of unsigned) { const its = Object.keys(cfg).filter((k) => !k.startsWith('_') && !k.endsWith('tatus') && k.toLowerCase().startsWith(note.slice(0, -6).toLowerCase())); expect(its, note).toHaveLength(1); expect(table, note).toContain(`\`${its[0]}\``); }
  });
  it('goNow gives back its end, also when there is nothing to send, so the report waits for it', async () => {
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: () => {}, fetchImpl: async () => html(502) });
    await expect(r.goNow()).resolves.toBeUndefined();
    await r.start(); let ended = false;
    const p = r.goNow().then(() => { ended = true; }); expect(ended).toBe(false); await p; expect(ended).toBe(true); r.cancel();
  });
});

describe('what goes out, and when', () => {
  const NOW = Date.UTC(2026, 11, 27, 6), online: (() => void)[] = [];
  async function app(answer: () => Response | Promise<Response>, over: object = {}) {
    vi.useFakeTimers({ now: NOW });
    const before = g.window; g.window = { addEventListener: (n: string, f: () => void) => { if (n === 'online') online.push(f); }, removeEventListener: (n: string, f: () => void) => { if (n === 'online') online.splice(online.indexOf(f), 1); } };
    const sent: { url: string; method: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [], states: string[] = [], kept: unknown[] = [];
    const fetchImpl = (async (url: string, o: { method: string; headers: Record<string, string>; body: string }) => { sent.push({ url, method: o.method, headers: o.headers, body: JSON.parse(o.body) }); return answer(); }) as unknown as typeof fetch;
    vi.stubGlobal('fetch', fetchImpl); // the app passes none: it must find the browser's own
    const r = createHelpRequester({ enqueue: async (path: string, body: unknown) => { kept.push([path, body]); }, removeQueued: async () => {}, setState: (s: string) => { states.push(s); }, ...over });
    return { r, sent, states, kept, end: () => { r.cancel(); g.window = before; online.length = 0; vi.unstubAllGlobals(); vi.useRealTimers(); } };
  }
  it('the whole request, exactly, and the same one is what the phone keeps', async () => {
    const a = await app(() => html(502), { pageHandle: () => 'his_page' });
    try {
      await a.r.start();
      const clientRef = a.sent[0].body.clientRef;
      expect(clientRef).toMatch(/^[0-9a-f-]{36}$/);
      expect(a.sent).toEqual([{ url: '/api/crisis/tickets', method: 'POST', headers: { 'content-type': 'application/json' }, body: { source: 'help', hint: 'not_safe', clientRef, consented: true, attemptedSeconds: 0, pageHandle: 'his_page' } }]);
      expect(a.kept).toEqual([['/api/crisis/tickets', { source: 'help', hint: 'not_safe', clientRef, consented: true, tappedAt: NOW }]]);
      await a.r.start(); await vi.advanceTimersByTimeAsync(0); expect(a.sent.map((x) => x.body.clientRef), 'a second press sends the same request, now').toEqual([clientRef, clientRef]); expect(a.kept).toHaveLength(1);
      vi.setSystemTime(NOW + 95_000); await a.r.goNow();
      expect(a.sent[2].body).toMatchObject({ clientRef, attemptedSeconds: 95 });
      expect(a.sent[2].body).not.toHaveProperty('ageUnknown');
      vi.setSystemTime(NOW - 3600_000); await a.r.goNow();
      expect(a.sent[3].body).toMatchObject({ clientRef, ageUnknown: true }); expect(a.sent[3].body).not.toHaveProperty('attemptedSeconds');
    } finally { a.end(); }
  });
  it('the lines that mean "not answered yet", as the log-out and a second press read them', () => { expect(WAITING).toEqual(['sending', 'notYet', 'notYetOther', 'queued', 'queuedOurs', 'queuedOther', 'queuedNotSure', 'nameStays']); });
  it('with the team already under the name he says is not his: said so, and it is tried again; the reason alone counts', async () => {
    const said = async (body: object) => { const a = await app(() => json(503, body)); try { await a.r.start(); return a.states.at(-1); } finally { a.end(); } };
    expect([await said({ ok: false, reason: 'with_team' }), await said({ ok: false, reason: 'busy' }), await said({ ok: false })]).toEqual(['nameStays', 'queuedOurs', 'queuedOurs']);
  });
  it('a page that never learnt his name, and somebody else is named here since he pressed: it goes without a name; he himself: as his', async () => {
    let here = ''; const a = await app(() => html(502), { whoIsHere: () => here });
    try {
      here = 'he'; await a.r.start({ askedNow: true }); await a.r.goNow(); here = ''; await a.r.goNow(); expect(a.sent.map((s) => [s.body.askedNow, s.body.notHim])).toEqual(Array(3).fill([true, undefined]));
      here = 'another'; await a.r.goNow(); expect([a.sent[3].body.askedNow, a.sent[3].body.notHim]).toEqual([undefined, true]);
    } finally { a.end(); }
  });
  it('no answer after his twelve seconds: the try is given up; an answer in time leaves no clock behind', async () => {
    const signals: AbortSignal[] = [], a = await app(() => html(502));
    const over = (reply: () => Promise<Response>) => { vi.stubGlobal('fetch', (async (_: string, o: { signal: AbortSignal }) => { signals.push(o.signal); return reply(); }) as unknown as typeof fetch); };
    try { over(async () => json(200, { ok: true, ticketId: 't' })); await a.r.start(); await vi.advanceTimersByTimeAsync(60_000); expect(signals.map((s) => s.aborted)).toEqual([false]); } finally { a.end(); }
  });
  it('he said yes in the moment: that goes with it, live and kept', async () => {
    const a = await app(() => json(403, { ok: false, reason: 'consent_required' }), { askNow: (k: unknown) => { again.push(k); } }), again: unknown[] = [];
    try {
      await a.r.start({ askedNow: true });
      expect([a.sent[0].body.askedNow, (a.kept[0] as [string, object])[1]]).toEqual([true, expect.objectContaining({ askedNow: true })]);
      expect(a.states, 'MCSA has a later no of his: he is asked again, never told it was refused').toEqual(['sending', '']); expect(again).toEqual([expect.objectContaining({ clientRef: a.r.ref(), kept: true })]);
    } finally { a.end(); }
  });
  it('signal comes back: the next try is brought forward, not added; once it is sent nothing more goes', async () => {
    let up = false;
    const a = await app(() => (up ? json(200, { ok: true, ticketId: 't' }) : html(502)));
    try {
      await a.r.start();
      const back = online[0];
      back(); await vi.advanceTimersByTimeAsync(0); expect(a.sent).toHaveLength(2);
      await vi.advanceTimersByTimeAsync(7_000); // the try first planned at 5 s was replaced by one 10 s on
      expect(a.sent).toHaveLength(2);
      up = true; back(); await vi.advanceTimersByTimeAsync(0);
      expect([a.sent.length, a.states.at(-1), online.length]).toEqual([3, 'sent', 0]);
      back(); await vi.advanceTimersByTimeAsync(3600_000); expect(a.sent).toHaveLength(3);
    } finally { a.end(); }
  });
  it('"go now" while one is on its way adds none; with nothing to send it says nothing; and it says "sending"', async () => {
    let go = () => {};
    const a = await app(() => new Promise<Response>((ok) => { go = () => ok(html(502)); }));
    try {
      await a.r.goNow(); expect([a.sent.length, a.states]).toEqual([0, []]);
      const first = a.r.start(); await vi.advanceTimersByTimeAsync(0);
      let over = false; const joined = a.r.goNow().then(() => { over = true; }); await vi.advanceTimersByTimeAsync(0); expect([a.sent.length, a.states, over], 'who waits for it waits for the one on its way').toEqual([1, ['sending'], false]);
      go(); await first; await joined; expect(over).toBe(true);
      const second = a.r.goNow(); expect(a.states.at(-1)).toBe('sending'); await vi.advanceTimersByTimeAsync(0); go(); await second;
      expect([a.sent.length, a.states.at(-1)]).toEqual([2, 'queuedNotSure']);
    } finally { a.end(); }
  });
});

describe('another tab logs him out and what this phone kept is gone (F261)', () => {
  type W = { addEventListener: (k: string, f: () => void) => void; removeEventListener: (k: string, f: () => void) => void };
  async function page(enqueue: () => Promise<void> = async () => {}) {
    const on = new Set<() => void>(), was = g.window, states: string[] = [], refs: string[] = []; let up = false;
    g.window = { addEventListener: (_k, f) => { on.add(f); }, removeEventListener: (_k, f) => { on.delete(f); } } as W;
    const r = createHelpRequester({ enqueue, removeQueued: async () => {}, setState: (x) => { states.push(x); },
      fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); if (!up) throw new Error('no signal'); return json(200, { ok: true, line: 'sentNoReply' }); }) as unknown as typeof fetch });
    return { r, states, refs, signal: () => { up = true; for (const f of [...on]) f(); }, listeners: () => on.size, end: () => { r.cancel(); g.window = was; } };
  }
  it('it was kept: he is told at once that it is not, it goes when signal is back, though every attempt was spent', async () => {
    vi.useFakeTimers(); const p = await page();
    try {
      await p.r.start(); expect(p.states.at(-1)).toBe('queued');
      await vi.advanceTimersByTimeAsync(24 * 3600_000);
      p.r.keptIsGone(); await vi.advanceTimersByTimeAsync(100);
      expect(p.states.at(-1)).toBe('notSaved');
      await vi.advanceTimersByTimeAsync(24 * 3600_000); expect(p.states.at(-1)).toBe('notSaved');
      p.signal(); await vi.advanceTimersByTimeAsync(100);
      expect(p.states.at(-1)).toBe('sentNoReply'); expect(new Set(p.refs).size, 'one request, however often it was tried').toBe(1); expect(p.listeners()).toBe(0);
    } finally { p.end(); vi.useRealTimers(); }
  });
  it('it goes while it is being kept: never "saved"', async () => {
    let done = () => {}; const p = await page(() => new Promise<void>((ok) => { done = ok; }));
    try { const s = p.r.start(); p.r.keptIsGone(); done(); await s; expect(p.states).not.toContain('queued'); expect(p.states.at(-1)).toBe('notSaved'); } finally { p.end(); }
  });
  it('a second press after it was spent is a new try, and the old one is over', async () => {
    vi.useFakeTimers(); const p = await page(async () => { throw new Error('emptied meanwhile'); });
    try {
      await p.r.start(); await vi.advanceTimersByTimeAsync(24 * 3600_000); const n = p.refs.length;
      await p.r.start(); expect(p.refs.length).toBe(n + 1); expect(p.listeners()).toBe(1);
      p.signal(); await vi.advanceTimersByTimeAsync(100); expect(p.refs.length).toBe(n + 2); expect(p.states.at(-1)).toBe('sentNoReply');
    } finally { p.end(); vi.useRealTimers(); }
  });
  it('the queue had already delivered it when it went: it is never sent again with signal', async () => {
    const p = await page();
    try { await p.r.start(); const n = p.refs.length; p.r.keptIsGone(); expect(p.r.settledByQueue(p.refs[0], true, 'sent')).toBe(true); p.signal(); await new Promise((ok) => setTimeout(ok, 20)); expect(p.refs).toHaveLength(n); expect(p.states.at(-1)).toBe('sent'); expect(p.listeners()).toBe(0); } finally { p.end(); }
  });
  it('already sent, or nothing asked: nothing changes', async () => {
    const p = await page(); try { p.r.keptIsGone(); expect(p.states).toEqual([]); p.signal(); await p.r.start(); p.r.keptIsGone(); expect(p.states.at(-1)).toBe('sentNoReply'); expect(p.refs).toHaveLength(1); } finally { p.end(); }
  });
});

describe('N20 joined with F261: "it isn\'t me" on a page where another tab has logged him out', () => {
  /** a page with no signal until `ok` is set; every kept copy and every send is written down */
  function page() {
    const states: string[] = [], sent: { notHim?: boolean; clientRef: string }[] = [], kept: { notHim?: boolean }[] = [], on = new Set<() => void>();
    const was = g.window; const p = { states, sent, kept, ok: false, gate: null as Promise<void> | null };
    g.window = { addEventListener: (_: string, l: () => void) => on.add(l), removeEventListener: (_: string, l: () => void) => on.delete(l) };
    const r = createHelpRequester({
      enqueue: async (_p: string, b: { notHim?: boolean }) => { if (p.gate) await p.gate; kept.push(b); }, removeQueued: async () => { kept.length = 0; }, setState: (s) => { states.push(s); },
      fetchImpl: (async (_u: string, o: { body: string }) => { if (!p.ok) throw new Error('no signal'); sent.push(JSON.parse(o.body)); return json(200, { ok: true, ticketId: 't' }); }) as unknown as typeof fetch
    });
    return { p, r, signal: async () => { for (const l of [...on]) l(); await new Promise((ok) => setTimeout(ok, 10)); }, end: () => { r.cancel(); g.window = was; } };
  }
  it('logged out first: nothing is kept on the phone again, he is not told it is saved, and it goes when signal is back', async () => {
    const { p, r, signal, end } = page();
    try {
      await r.start(); expect(p.states.at(-1)).toBe('queued'); p.kept.length = 0; r.keptIsGone(); p.states.length = 0;
      await r.notHim(); expect(p.kept).toEqual([]); expect(p.states).not.toContain('queued'); expect(p.states.at(-1)).toBe('notSaved');
      p.ok = true; await signal(); expect(p.sent.map((b) => b.notHim)).toEqual([true]); expect(p.states.at(-1)).toBe('sent');
    } finally { end(); }
  });
  it('the queue answers for the first copy, under the name he says is not his: the marked one is still to go, and the line says whose name may be there', async () => {
    const { p, r, signal, end } = page();
    try {
      expect(r.settledByQueue('x', true)).toBe(false); await r.start(); await r.notHim(); const ref = r.ref()!; p.states.length = 0;
      expect([r.settledByQueue('another', true), r.settledByQueue(ref, false), p.states]).toEqual([false, true, []]); // refused: nothing is there under any name
      expect([r.settledByQueue(ref, true), p.states]).toEqual([true, ['nameStays']]); expect(r.unanswered()).toBe(true);
      p.ok = true; await signal(); expect(p.sent.map((b) => b.notHim)).toEqual([true]); expect(p.states.at(-1)).toBe('sent');
      p.states.length = 0; expect([r.settledByQueue(ref, true), p.states], 'answered already: the line stands').toEqual([true, []]);
    } finally { end(); }
  });
  it('it comes while the marked one is on its way: that one speaks when it is known; and he says "not me" only after the first was taken', async () => {
    const one = page();
    try {
      await one.r.start(); await one.r.notHim(); one.p.states.length = 0; const back = one.signal(); one.p.states.length = 0;
      expect([one.r.settledByQueue(one.r.ref(), true), one.p.states]).toEqual([true, []]); await back; expect(one.p.states.at(-1)).toBe('nameStays');
    } finally { one.end(); }
    const two = page();
    try { await two.r.start(); two.r.settledByQueue(two.r.ref(), true); await two.r.notHim(); expect(two.p.states.at(-1)).toBe('nameStays'); } finally { two.end(); }
    const none = page();
    try { await none.r.start(); none.r.settledByQueue(none.r.ref(), false); await none.r.notHim(); expect(none.p.states.at(-1)).not.toBe('nameStays'); } finally { none.end(); }
  });
  it('the marked copy itself is answered: that is the answer', async () => {
    const { p, r, signal, end } = page();
    try { await r.start(); await r.notHim(); expect(r.settledByQueue(r.ref(), true, 'sentNoReply', { notHim: true })).toBe(true); expect(p.states.at(-1)).toBe('sentNoReply'); p.ok = true; await signal(); expect(p.sent).toEqual([]); } finally { end(); }
  });
  it('logged out while the marked copy is being kept: never told it is saved', async () => {
    const { p, r, end } = page(); let open = () => {};
    try {
      await r.start(); p.states.length = 0; p.gate = new Promise((ok) => { open = () => ok(); });
      const n = r.notHim(); await new Promise((ok) => setTimeout(ok, 5)); r.keptIsGone(); open(); await n;
      expect(p.states).not.toContain('queued'); expect(p.states.at(-1)).toBe('notSaved');
    } finally { end(); }
  });
  it('it had gone under that name, and the phone would keep nothing: the marked one still goes when signal is back', async () => {
    const { p, r, signal, end } = page();
    try {
      p.ok = true; await r.start(); expect(p.states.at(-1)).toBe('sent'); p.ok = false; r.keptIsGone(); p.gate = Promise.reject(new Error('full')); p.gate.catch(() => {});
      await r.notHim(); expect(p.states.at(-1), 'the team has it, and the name may still be on it').toBe('nameStays');
      p.ok = true; await signal(); expect(p.sent.map((b) => b.notHim ?? false)).toEqual([false, true]); expect(new Set(p.sent.map((b) => b.clientRef)).size).toBe(1);
    } finally { end(); }
  });
  it('the tries are spent as well: it still goes when signal is back', async () => {
    vi.useFakeTimers(); const { p, r, signal, end } = page();
    try {
      p.ok = true; await r.start(); p.ok = false; p.gate = Promise.reject(new Error('full')); p.gate.catch(() => {}); await r.notHim();
      await vi.advanceTimersByTimeAsync(60 * 60_000); p.ok = true; await vi.advanceTimersByTimeAsync(60 * 60_000); expect(p.sent.length).toBe(1);
      vi.useRealTimers(); r.keptIsGone(); await signal(); expect(p.sent.length).toBe(2);
    } finally { vi.useRealTimers(); end(); }
  });
  it('logged out while the marked copy is being kept: that copy does not stay on the phone', async () => {
    const { p, r, end } = page(); let open = () => {};
    try {
      await r.start(); p.gate = new Promise((ok) => { open = () => ok(); });
      const n = r.notHim(); await new Promise((ok) => setTimeout(ok, 5)); r.keptIsGone(); open(); await n;
      expect(p.kept).toEqual([]);
    } finally { end(); }
  });
  it.each([['is kept', false], ['can not be kept', true]])('the queue delivered it while this page\'s own try was still on its way, then "it isn\'t me", which %s: the marked one goes at once', async (_, full) => {
    const states: string[] = [], sent: { notHim?: boolean; clientRef: string }[] = [], was = g.window; let land = () => {};
    g.window = { addEventListener() {}, removeEventListener() {} };
    const r = createHelpRequester({
      enqueue: async (_p: string, b: { notHim?: boolean }) => { if (full && b.notHim) throw new Error('full'); }, removeQueued: async () => {}, setState: (x) => { states.push(x); },
      fetchImpl: (async (_u: string, o: { body: string }) => { sent.push(JSON.parse(o.body)); if (sent.length === 1) await new Promise<void>((ok) => { land = ok; }); return json(200, { ok: true, line: sent.length === 1 ? 'sent' : 'sentNoName' }); }) as unknown as typeof fetch
    });
    try {
      const first = r.start(); await new Promise((ok) => setTimeout(ok, 5)); expect(sent).toHaveLength(1);
      r.settledByQueue(r.ref(), true, 'sent'); await r.notHim(); land(); await first; await new Promise((ok) => setTimeout(ok, 5));
      expect(sent.map((b) => b.notHim ?? false)).toEqual([false, true]); expect(new Set(sent.map((b) => b.clientRef)).size).toBe(1); expect(states.at(-1)).toBe('sentNoName');
    } finally { r.cancel(); g.window = was; }
  });
});

describe('L946, L948: what is said of a request that is stopped, asked about, or pressed again', () => {
  const lost = () => { throw new TypeError('x'); };
  /** each answer in turn, the last one for ever */
  async function app(answers: (() => Response | Promise<Response>)[], over: object = {}) {
    vi.useFakeTimers(); onLine(true);
    const sent: Record<string, unknown>[] = [], states: string[] = [], asked: unknown[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s: string) => { states.push(s); }, askNow: (k) => { asked.push(k); },
      fetchImpl: (async (_u: string, o: { body: string }) => { sent.push(JSON.parse(o.body)); return (answers.length > 1 ? answers.shift()! : answers[0])(); }) as unknown as typeof fetch, ...over });
    return { r, sent, states, asked };
  }
  afterEach(() => vi.useRealTimers());
  const noRoom = { enqueue: async () => { throw new Error('storage is blocked'); } }, down = () => json(503, { ok: false, reason: 'store_unavailable' }), team = () => json(503, { ok: false, reason: 'with_team' });

  it('his yes was taken while a try was under way: the page is told so with the refusal; one taken before that try began counts for nothing', async () => {
    let yeses = 3; const no = () => json(403, { ok: false, reason: 'consent_required' });
    const a = await app([() => { yeses++; return no(); }, no], { yeses: () => yeses }); await a.r.start(); expect(a.asked).toEqual([expect.objectContaining({ crossed: true })]);
    await a.r.again({ clientRef: a.r.ref(), tappedAt: 1 }, async () => ({ kept: true })); expect(a.asked).toHaveLength(2); expect(a.asked[1]).not.toHaveProperty('crossed');
    const plain = await app([no]); await plain.r.start(); expect(plain.asked[0]).not.toHaveProperty('crossed');
  });
  it('stopped: "not sent" only when that is certain', async () => {
    const end = async (answer: () => Response | Promise<Response>, opts = {}) => { const a = await app([answer]); void a.r.start(opts); await vi.advanceTimersByTimeAsync(0); return a.r.cancel(); };
    expect(await end(down)).toBe('signedOut');
    expect(await end(lost), 'it may have arrived').toBe('notSure');
    expect(await end(() => new Promise<Response>(() => {})), 'still on its way').toBe('notSure');
    expect(await end(team, { notHim: true }), 'they have it, and a name that is not his').toBe('sentNamed');
    expect(await end(() => json(200, { ok: true }))).toBe('sentOnly');
    expect((await app([down])).r.cancel(), 'nothing was asked').toBe('signedOut');
  });
  it('another man is signed in now: the same words, never "not sent" about one that may have arrived', async () => {
    const line = async (answer: () => Response, opts = {}) => { const a = await app([answer, () => new Promise<Response>(() => {})]); void a.r.start(opts); await vi.advanceTimersByTimeAsync(0); a.r.notHisSession(a.sent[0].clientRef as string); return a.states.at(-1); };
    expect([await line(down), await line(lost), await line(team, { notHim: true })]).toEqual(['signedOut', 'notSure', 'sentNamed']);
  });
  it('the queue tried the kept copy and heard nothing: this page says so, for that request only', async () => {
    const a = await app([down]); void a.r.start(); await vi.advanceTimersByTimeAsync(0);
    a.r.maybeArrived('another'); expect(a.states.at(-1)).toBe('queuedOurs');
    a.r.maybeArrived(a.sent[0].clientRef as string); expect(a.states.at(-1)).toBe('queuedNotSure');
    a.r.settledByQueue(a.sent[0].clientRef as string, true); const n = a.states.length;
    a.r.maybeArrived(a.sent[0].clientRef as string); expect(a.states, 'answered: nothing more is said').toHaveLength(n);
    a.r.cancel(); a.r.maybeArrived(undefined); expect(a.states).toHaveLength(n + 1);
    const b = await app([() => new Promise<Response>(() => {})]); void b.r.start(); await vi.advanceTimersByTimeAsync(0);
    b.r.maybeArrived(b.sent[0].clientRef as string); expect(b.states.at(-1), 'a try is on its way: that comes first').toBe('sending');
    b.r.cancel();
  });
  it('the name could not be taken off, and no try is left: never "we are trying to take it off"', async () => {
    const kept = await app([team]); void kept.r.start({ notHim: true }); await vi.advanceTimersByTimeAsync(3600_000); expect(kept.states.at(-1)).toBe('nameStays'); kept.r.cancel();
    const a = await app([team], noRoom); void a.r.start({ notHim: true }); await vi.advanceTimersByTimeAsync(0); expect(a.states.at(-1)).toBe('nameStays');
    await vi.advanceTimersByTimeAsync(3600_000); expect(a.states.at(-1)).toBe('sentNamed'); a.r.cancel();
  });
  it('pressed again soon after a try that may have arrived, on a phone that keeps nothing: the same request, so the team gets one', async () => {
    const again = async (first: () => Response, over: object, wait: number, opts = {}) => {
      const a = await app([first], over); void a.r.start(); await vi.advanceTimersByTimeAsync(400_000); const n = a.sent.length;
      vi.setSystemTime(Date.now() - 400_000 + wait); void a.r.start(opts); await vi.advanceTimersByTimeAsync(0);
      expect(a.sent.length).toBe(n + 1); const line = a.states.at(-1); a.r.cancel(); return [a.sent[n].clientRef === a.sent[0].clientRef, line];
    };
    expect(await again(lost, noRoom, 599_000)).toEqual([true, 'notSure']);
    expect(await again(lost, noRoom, 600_000), 'later it is a new request: the first may be closed by now').toEqual([false, 'notSure']);
    expect((await again(lost, noRoom, -3_600_000))[0], 'the clock was put back: nobody can say that it was soon').toBe(false);
    expect((await again(down, noRoom, 1000))[0], 'F903: also one that surely did not arrive').toBe(true);
    expect((await again(lost, {}, 1000))[0], 'F903: and one that is kept: one press, one request').toBe(true);
    expect((await again(lost, noRoom, 1000, { notHim: true }))[0], 'another man').toBe(false);
  });
  it('no yes behind it: he is asked about that very request; his yes sends the same one, with when he pressed and when he said yes', async () => {
    const a = await app([() => json(403, { ok: false, reason: 'consent_required' }), down, () => json(200, { ok: true })]); const t = Date.now();
    void a.r.start(); await vi.advanceTimersByTimeAsync(0); const ref = a.sent[0].clientRef as string; expect(a.asked).toEqual([{ clientRef: ref, tappedAt: t, kept: true, unsure: false }]);
    await vi.advanceTimersByTimeAsync(3600_000); expect(a.sent, 'nothing goes until he answers').toHaveLength(1);
    void a.r.again({ clientRef: ref, tappedAt: t, askedNow: true, yesAt: Date.now() }, async () => ({ kept: true })); await vi.advanceTimersByTimeAsync(0);
    expect(a.sent[1]).toMatchObject({ clientRef: ref, attemptedSeconds: 3600, askedNow: true, yesSeconds: 0 }); expect(a.states.at(-1), 'its copy is still on the phone').toBe('queuedOurs');
    await vi.advanceTimersByTimeAsync(10_000); expect(a.sent[2]).toMatchObject({ clientRef: ref }); expect(a.states.at(-1)).toBe('sent'); a.r.cancel();
    const b = await app([down]); void b.r.again({ clientRef: ref, tappedAt: undefined, notHim: true }, async () => ({ kept: false })); await vi.advanceTimersByTimeAsync(0);
    expect(b.sent[0]).toMatchObject({ clientRef: ref, notHim: true, ageUnknown: true }); expect(b.sent[0]).not.toHaveProperty('yesSeconds'); expect(b.states.at(-1)).toBe('notTaken'); b.r.cancel();
  });
  it('asked about an earlier one while another is still going: that one stops, so two never go at once', async () => {
    const a = await app([down]); void a.r.start(); await vi.advanceTimersByTimeAsync(0); void a.r.again({ clientRef: 'earlier', tappedAt: Date.now() }, async () => ({ kept: true })); await vi.advanceTimersByTimeAsync(20_000);
    expect(a.sent.slice(1).every((b) => b.clientRef === 'earlier')).toBe(true); a.r.cancel();
  });
});
it('no line about a request that waits promises a try it does not make: nothing goes by itself "when you next open it"', async () => {
  const { readFileSync } = await import('node:fs');
  const lines = Object.entries(JSON.parse(readFileSync('config/copy-overrides.v0.json', 'utf8')).additions as Record<string, { value: string }>).filter(([k]) => /^(ticketQueued|askNow|ticket)/.test(k)); expect(lines.length).toBeGreaterThan(10);
  for (const [k, { value }] of lines) expect(value, k).not.toMatch(/next open/i);
});

describe('F318: Safari cuts off what the page waits for when he taps a line, and never says so', () => {
  it.each([['a call', 'tel:'], ['a text', 'sms:'], ['WhatsApp', 'https://wa.me/'], ['another page: nothing extra', '/help']])('%s', async (what, start) => {
    vi.useFakeTimers();
    const w = globalThis as unknown as Record<string, unknown>, add = w.addEventListener, off = w.removeEventListener; let tap: ((e: unknown) => void) | undefined;
    w.addEventListener = (kind: string, fn: (e: unknown) => void) => { if (kind === 'click') tap = fn; }; w.removeEventListener = () => {};
    let tries = 0; const states: string[] = [];
    const r = createHelpRequester({ enqueue: async () => {}, removeQueued: async () => {}, setState: (s) => { states.push(s); }, fetchImpl: (() => (++tries === 1 ? new Promise(() => {}) : Promise.resolve(json(200, { ok: true })))) as unknown as typeof fetch });
    try {
      void r.start(); await vi.advanceTimersByTimeAsync(10); expect(tries).toBe(1);
      const link = { href: start + (start === '/help' ? '' : 'synthetic') };
      tap!({ target: { closest: (sel: string) => (sel.split(',').some((s) => link.href.startsWith(/\^="([^"]+)"/.exec(s)![1])) ? link : null) } });
      await vi.advanceTimersByTimeAsync(5500);
      expect(tries, 'asked again on the usual time, beside the first').toBe(what.startsWith('another') ? 1 : 2);
      if (tries === 2) expect(states.at(-1)).toBe('sent');
    } finally { r.cancel(); w.addEventListener = add; w.removeEventListener = off; vi.useRealTimers(); }
  });
});

/** F334: Safari has sometimes never answered when a page asks for its storage. His request must not wait for that. */
describe('the phone’s storage does not answer', () => {
  const gone = () => { throw new TypeError('no signal'); }; // the phone says so itself (onLine): a 502 may have arrived, and that line comes first
  const page = (answers: (() => Response | Promise<Response>)[]) => {
    const states: string[] = [], bodies: any[] = [], refs: string[] = [], kept: string[] = [], removed: string[] = [];
    let land = () => {}, give = () => {};
    vi.useFakeTimers();
    const r = createHelpRequester({
      enqueue: (_p: string, b: { clientRef: string }) => new Promise<void>((ok, no) => { land = () => { kept.push(b.clientRef); ok(); }; give = () => no(new Error('no')); }),
      removeQueued: async (pred: (p: string, b: unknown) => boolean) => { for (const k of [...kept]) if (pred('/api/crisis/tickets', { clientRef: k })) { removed.push(k); kept.splice(kept.indexOf(k), 1); } },
      setState: (s: string) => { states.push(s); },
      fetchImpl: (async (_u: string, o: RequestInit) => { bodies.push(JSON.parse(String(o.body))); refs.push(bodies.at(-1).clientRef); return (answers.shift() ?? gone)(); }) as never
    } as never);
    return { r, states, bodies, refs, kept, removed, land: async () => { land(); await vi.advanceTimersByTimeAsync(0); }, give: async () => { give(); await vi.advanceTimersByTimeAsync(0); } };
  };
  const ok = () => json(200, { ok: true, ticketId: 't' });
  const after = async (f: (p: ReturnType<typeof page>) => Promise<void>, answers: Parameters<typeof page>[0]) => { const p = page(answers); try { await f(p); } finally { p.r.cancel(); vi.useRealTimers(); } };

  it('it never answers: his request goes after a third of a second, once', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350);
    expect(p.refs).toHaveLength(1); expect(p.states.at(-1)).toBe('sent');
    await vi.advanceTimersByTimeAsync(400_000); expect(p.refs).toHaveLength(1);
  }, [ok]));
  it('it never answers and there is no signal: he is told it has not gone, never that it can not be kept, and it goes when signal is back', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states.at(-1)).toBe('notYet');
    await vi.advanceTimersByTimeAsync(6500); expect(p.states.at(-1)).toBe('sent'); expect(new Set(p.refs).size).toBe(1);
  }, [gone, ok]));
  it('MCSA answered and did not take it, and the phone still says nothing: never "no connection", nor that it could not be kept', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states.at(-1)).toBe('notYetOther');
  }, [() => json(503, { ok: false, reason: 'store_unavailable' })]));
  it('it answers late, after the request went: the copy is taken away again, and nothing goes twice', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); await p.land();
    expect(p.kept).toEqual([]); expect(p.removed).toEqual([p.refs[0]]); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
  it('it answers late and the request has not gone: it is kept, and he is told so', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states.at(-1)).toBe('notYet'); await p.land();
    expect(p.states.at(-1)).toBe('queued'); expect(p.kept).toEqual([p.refs[0]]);
  }, []));
  it('it answers while the request is on its way: kept, and taken away when the answer comes', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(1500); await p.land(); expect(p.states.at(-1)).toBe('sending'); expect(p.kept).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2000); expect(p.states.at(-1)).toBe('sent'); expect(p.kept).toEqual([]);
  }, [() => new Promise<Response>((r) => setTimeout(() => r(ok()), 2000))]));
  it('it answers late, after he logged out or asked anew: that copy is taken away, so one press is never two requests', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); p.r.cancel(); await p.land();
    expect(p.kept).toEqual([]);
  }, []));
  it('it says no late: only then is he told it could not be kept', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); expect(p.states).not.toContain('notSaved'); await p.give(); expect(p.states.at(-1)).toBe('notSaved');
  }, []));
  it('its tries are spent and the phone still has not answered: "not sent yet" stays, whatever comes later is said', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(400_000); expect(p.states.at(-1)).toBe('notYet'); expect(p.states).not.toContain('notSaved'); await p.land(); expect(p.states.at(-1)).toBe('queued');
  }, []));
  it('another tab logs him out before the phone has answered: it is not kept any more, and he is told so', () => after(async (p) => {
    void p.r.start(); await vi.advanceTimersByTimeAsync(350); p.r.keptIsGone(); expect(p.states.at(-1)).toBe('notSaved'); expect(p.r.taken()).toBe(true); await p.land(); expect(p.kept).toEqual([]); expect(p.states.at(-1)).toBe('notSaved');
  }, []));
  it('the check: when it answers at once, he waits for nothing', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.refs).toHaveLength(1); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
  it('"I\'m not him", and the phone does not answer: it goes at once without the name, the same one request', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.states.at(-1)).toBe('sent'); expect(p.refs).toHaveLength(1);
    void p.r.notHim(); await vi.advanceTimersByTimeAsync(350);
    expect(p.bodies).toHaveLength(2); expect(p.bodies[1]).toMatchObject({ notHim: true, clientRef: p.refs[0] }); expect(p.states.at(-1)).toBe('sentNoReply');
    await p.land(); expect(p.kept).toEqual([]);
  }, [ok, () => json(200, { ok: true, line: 'sentNoReply' })]));
  it('"I\'m not him" while the first copy is still on its way to the phone: only a copy without the name stays', async () => {
    vi.useFakeTimers(); const kept: any[] = [], lands: (() => void)[] = [], sent: any[] = [];
    const r = createHelpRequester({ enqueue: (_p: string, b: any) => new Promise<void>((done) => lands.push(() => { kept.push(b); done(); })), removeQueued: async (f: any) => { for (const b of [...kept]) if (f('/api/crisis/tickets', b)) kept.splice(kept.indexOf(b), 1); },
      setState: () => {}, fetchImpl: (async (_u: string, o: RequestInit) => { sent.push(JSON.parse(String(o.body))); throw new Error('no signal'); }) as never });
    try {
      void r.start(); await vi.advanceTimersByTimeAsync(350); expect(sent).toHaveLength(1); void r.notHim(); await vi.advanceTimersByTimeAsync(350); expect(sent.at(-1).notHim).toBe(true);
      lands[0](); await vi.advanceTimersByTimeAsync(0); expect(kept).toEqual([]); lands[1](); await vi.advanceTimersByTimeAsync(0); expect(kept).toHaveLength(1); expect(kept[0]).toMatchObject({ notHim: true, clientRef: sent[0].clientRef });
    } finally { r.cancel(); vi.useRealTimers(); }
  });
  it('F335: the team has it, and then its copy is refused: he still reads that it was sent', () => after(async (p) => {
    void p.r.start(); await p.land(); expect(p.r.settledByQueue(p.refs[0], false)).toBe(true); expect(p.states.at(-1)).toBe('sent');
  }, [ok]));
});

/** "do both" (operator, 30 Nov): it went at once without his name, because the server could not tell who he is; the phone goes on, to put his name to it. */
describe('sent without his name while the sign-in check was failing', () => {
  const again = () => json(200, { ok: true, line: 'sentNoReply', again: true });
  const page = (answers: (() => Response)[]) => {
    const states: string[] = [], kept: any[] = [], refs: string[] = [];
    vi.useFakeTimers();
    const r = createHelpRequester({
      enqueue: async (_p: string, b: any) => { kept.push(b); }, removeQueued: async (f: any) => { for (const b of [...kept]) if (f('/api/crisis/tickets', b)) kept.splice(kept.indexOf(b), 1); }, setState: (s: string) => { states.push(s); }, askNow: () => { states.push('ASKED'); }, mark: async (ref: unknown, b: object) => { for (const k of kept) if (k.clientRef === ref) Object.assign(k, b); },
      fetchImpl: (async (_u: string, o: RequestInit) => { refs.push(JSON.parse(String(o.body)).clientRef); return (answers.shift() ?? (() => html(502)))(); }) as never
    } as never);
    return { r, states, kept, refs };
  };
  it('he reads that it went without his name; the kept copy stays; the next try puts his name to the same request', async () => {
    const p = page([again, () => json(200, { ok: true, ticketId: 't' })]);
    try {
      await p.r.start(); expect(p.states.at(-1)).toBe('sentNoReply'); await vi.advanceTimersByTimeAsync(0); expect(p.kept).toEqual([expect.objectContaining({ clientRef: p.refs[0], went: true })]); expect(p.r.unanswered()).toBe(false);
      await vi.advanceTimersByTimeAsync(8000);
      expect(p.states.at(-1)).toBe('sent'); expect(new Set(p.refs).size).toBe(1); expect(p.kept).toEqual([]);
    } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it.each([['no signal', () => html(502)], ['a no', () => json(403, { ok: false, reason: 'consent_required' })]])('then %s: the line never goes back to "not sent", and he is not asked again', async (_n, next) => {
    const p = page([again, next, next, next, next, next, next]);
    try { await p.r.start(); await vi.advanceTimersByTimeAsync(400_000); expect(p.states.slice(p.states.indexOf('sentNoReply')).every((s) => s === 'sentNoReply')).toBe(true); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it('"I\'m not him" after that: it goes again so marked, only a copy without the name stays, and the line never says "not sent"', async () => {
    const p = page([again, () => html(502), () => json(200, { ok: true, line: 'sentNoReply' })]);
    try {
      await p.r.start(); await p.r.notHim(); expect(p.kept).toHaveLength(1); expect(p.kept[0]).toMatchObject({ notHim: true }); expect(p.kept[0].went).toBeUndefined();
      expect(p.states.at(-1)).toBe('sentNoReply'); await vi.advanceTimersByTimeAsync(20_000); expect(p.kept).toEqual([]); expect(p.states.slice(1).every((s) => s === 'sentNoReply')).toBe(true);
    } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it('he presses again: a new request, as after any that was sent', async () => {
    const p = page([again, () => json(200, { ok: true, ticketId: 't' })]);
    try { await p.r.start(); expect(p.r.open()).toBe(false); await p.r.start(); expect(new Set(p.refs).size).toBe(2); expect(p.states.at(-1)).toBe('sent'); await vi.advanceTimersByTimeAsync(400_000); expect(p.refs).toHaveLength(2); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
  it('the kept copy is answered while its marked one is being written: neither stays on the phone', async () => {
    const p = page([again]);
    try { await p.r.start(); await vi.advanceTimersByTimeAsync(0); expect(p.kept).toHaveLength(1); p.r.settledByQueue(p.refs[0], true); await vi.advanceTimersByTimeAsync(0); expect(p.kept).toEqual([]); expect(p.states.at(-1)).toBe('sent'); } finally { p.r.cancel(); vi.useRealTimers(); }
  });
});
