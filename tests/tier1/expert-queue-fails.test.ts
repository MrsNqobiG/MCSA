import { describe, it, expect, vi, beforeAll, afterAll } from 'vitest';
import pg from 'pg';

/**
 * The expert page read the waiting list first, and one failure there took the whole page down: an expert could no longer see
 * the man he was already holding, or renew the claim, which then lapsed. Now the list fails alone, and says so.
 * Real database; only the sweep and the list's own read are made to fail. Synthetic ids.
 */
const HAVE_DB = Boolean(process.env.PG_URL_CLINICAL && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 expert-queue-fails SKIPPED: database not configured. Not closable on a skip.');
const broken = vi.hoisted(() => ({ list: false, sweep: false, rest: false, full: false, gone: false, noKey: false, read: [] as unknown[][] }));
vi.mock('$lib/server/queue-watch', async (real) => { const m = await real<typeof import('../../src/lib/server/queue-watch')>(); return { ...m, queueMark: (...a: Parameters<typeof m.queueMark>) => (broken.list ? Promise.reject(new Error('down')) : m.queueMark(...a)) }; });
vi.mock('$lib/server/triage', async (real) => { const m = await real<typeof import('../../src/lib/server/triage')>(); return { ...m, sweepTimeouts: () => (broken.sweep ? Promise.reject(new Error('down')) : m.sweepTimeouts()), returnedFor: (id: string) => (broken.full ? Promise.resolve([{ id: 'r1' }]) : broken.rest ? Promise.reject(new Error('down')) : m.returnedFor(id)) }; });
vi.mock('$lib/server/bookings', async (real) => { const m = await real<typeof import('../../src/lib/server/bookings')>(); return { ...m, expertBookingsWithMembers: async (id: string) => (broken.full ? [{ id: 'b1', memberId: 'secret-man', createdAt: new Date('2026-12-01T08:00:00Z') }] : broken.rest ? [{ memberId: 'x', memberHandle: 'synthetic_man' }] : m.expertBookingsWithMembers(id)), onCallState: (id: string) => (broken.full ? Promise.resolve({ active: true }) : broken.rest ? Promise.reject(new Error('down')) : m.onCallState(id)) }; });
vi.mock('$lib/server/staff-read', async (real) => { const m = await real<typeof import('../../src/lib/server/staff-read')>(); return { ...m, recordStaffRead: (...a: Parameters<typeof m.recordStaffRead>) => (broken.full ? Promise.resolve(void broken.read.push(a)) : broken.rest ? Promise.reject(new Error('down')) : m.recordStaffRead(...a)) }; });
vi.mock('$lib/server/staff-push', async (real) => { const m = await real<typeof import('../../src/lib/server/staff-push')>(); return { ...m, pushPublicKey: () => (broken.noKey ? '' : 'synthetic'), devicesOf: async (id: string) => (broken.full ? [{ gone: true }, { gone: broken.gone }] : broken.rest ? Promise.reject(new Error('down')) : m.devicesOf(id)) }; });
const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
const names = () => logged.mock.calls.map((c) => String(c[0])).filter((l) => /expert_queue_failed|sweep_failed|expert_page_part_failed/.test(l)).map((l) => (JSON.parse(l) as { msg: string }).msg);
const EXPERT = '00000000-0000-4000-8000-00000000e701';

describe.skipIf(!HAVE_DB)('the waiting list cannot be read (Tier 1)', () => {
  let cl: pg.Pool, held = '', waiting = '';
  const page = async (d: unknown) => (await import('svelte/server')).render((await import('../../src/routes/expert/+page.svelte')).default as never, { props: { data: d, form: null } as never }).body.replace(/<!--.*?-->/g, '').replace(/\s+/g, ' ');
  let load: (e: unknown) => Promise<{ returned: unknown[]; noAlerts: boolean | null; onCall: unknown; bookings: unknown[]; failed: Record<string, boolean>; queueFailed: boolean; mine: { id: string }[]; tickets: { id: string }[]; mark: { open: number; latest: string | null }; queue: { total: number } }>;
  beforeAll(async () => {
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    const triage = await import('../../src/lib/server/triage');
    load = (await import('../../src/routes/expert/+page.server')).load as never;
    held = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    waiting = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    expect(await triage.claimTicket(held, EXPERT)).toBe(true);
  });
  afterAll(async () => {
    await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [[held, waiting].filter(Boolean)]);
    await cl.end();
  });
  const open = (n = 1) => load({ url: new URL('http://x/expert?page=' + n), setHeaders: () => {}, locals: { session: { id: 's', accountId: EXPERT, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } } });

  it('he still sees the man he holds, and the page knows the list failed; it never counts it as empty', async () => {
    broken.list = true;
    try {
      const d = await open();
      expect(d.mine.map((m) => m.id)).toEqual([held]);
      expect([d.queueFailed, d.tickets, d.mark, d.queue.total]).toEqual([true, [], { open: 0, latest: null }, 0]);
      expect(names(), 'the people running this are told').toContain('expert_queue_failed');
      const seen = await page(d);
      expect(seen).toContain('The waiting list could not load just now, so people may be waiting. Your claimed tickets are above.');
      expect(seen.match(/could not load/g)).toHaveLength(2); // at the top, and where the list would be
      expect(seen).not.toContain('No open tickets');
      expect(await page({ ...d, mine: [] })).not.toContain('are above');
      const { runDetectors } = await import('../../src/lib/server/monitor-core.js');
      const { snapshotAndReset } = await import('../../src/lib/server/metrics');
      const cfg = (await import('../../config/monitor.v0.json')).default;
      const alerts = await runDetectors({ q: async () => ({ rows: [] }), now: new Date(), cfg, metrics: snapshotAndReset(), only: ['expert_queue_unreadable', 'background_failures'] } as never);
      expect(alerts.map((a: { detector: string; summary: unknown }) => [a.detector, a.summary])).toEqual([['expert_queue_unreadable', { expertQueueFailures: 1 }]]);
    } finally { broken.list = false; }
  });
  it('everything beside the list and his own fails: he still sees the man he holds, and nothing is guessed', async () => {
    broken.rest = true;
    try {
      const d = await open();
      expect([d.mine.map((m) => m.id), d.queueFailed, d.bookings, d.returned, d.noAlerts, d.failed]).toEqual([[held], false, [], [], null, { mine: false, bookings: true, onCall: true, returned: true }]);
      expect(names().filter((n) => n === 'expert_page_part_failed')).toHaveLength(4);
      const seen = await page(d);
      for (const line of ['if you are on call', 'if a phone of yours will be alerted', 'if a ticket of yours went back', 'Session requests could not load']) expect(seen).toContain(line);
      for (const guess of ['Go on call', 'Not on the roster', 'No phone of yours', 'No session requests', 'synthetic_man']) expect(seen).not.toContain(guess);
    } finally { broken.rest = false; }
  });
  it('this server can alert no phone: he has none that will be alerted, and nothing failed', async () => {
    broken.noKey = true; try { const d = await open(); expect([d.noAlerts, d.failed]).toEqual([true, { mine: false, bookings: false, onCall: false, returned: false }]); } finally { broken.noKey = false; }
  });
  it('his own tickets cannot be read: the page still opens, says so where they stand, and never that he holds none', async () => {
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('clinical'), real = pool.query.bind(pool);
    const spy = vi.spyOn(pool, 'query').mockImplementation(((sql: string, p?: unknown[]) => (String(sql).includes('claimed_by = $1 ORDER BY') ? Promise.reject(new Error('down')) : real(sql, p))) as never);
    try {
      const d = await open();
      expect([d.mine, d.failed.mine, d.queueFailed]).toEqual([[], true, false]);
      const seen = await page(d);
      expect(seen).toContain('We could not load the tickets you hold just now. If you hold one, it is still yours until its renew time.');
      expect(seen).toMatch(/until its renew time\. <a href="\/expert" data-sveltekit-reload="" [^>]*>Load this page again<\/a>/);
      expect(seen).toContain('open ticket');
    } finally { spy.mockRestore(); }
  });
  it('a request that waited on his phone says so, on the list and among his own; one that came at once says nothing', async () => {
    const triage = await import('../../src/lib/server/triage');
    const raise = async (meta: object, source: 'help' | 'checkin' = 'help') => (await triage.raiseTicket({ raisedBy: null, source, hint: source === 'help' ? 'not_safe' : 'heavy', meta })).ticketId;
    const ids = [await raise({ attemptedSeconds: 7200 }), await raise({ ageUnknown: true }), await raise({ attemptedSeconds: 59 }), await raise({ attemptedSeconds: 60 }), await raise({ queuedSeconds: 90_000 }, 'checkin'), await raise({ attemptedSeconds: 7200, yesSeconds: 0 }), await raise({ ageUnknown: true, yesSeconds: 120 }), await raise({ attemptedSeconds: 7200, yesSeconds: -1 }), await raise({ attemptedSeconds: 5, yesSeconds: 2 }), await raise({ attemptedSeconds: 7200, answeredSeconds: 60 }), await raise({ ageUnknown: true, answeredSeconds: -1 }), await raise({ attemptedSeconds: 7200, pressedSeconds: 60 }), await raise({ attemptedSeconds: 7200, yesSeconds: 300, pressedSeconds: -1 }), await raise({ ageUnknown: true, pressedSeconds: 0 }), await raise({ attemptedSeconds: 7200, pressedSeconds: 7140 }), await raise({ attemptedSeconds: 7200, pressedSeconds: 7141 }), await raise({ attemptedSeconds: 7200, answeredSeconds: 0 })];
    try {
      expect(await triage.claimTicket(ids[1], EXPERT)).toBe(true);
      const d = (await open()) as unknown as { mine: { id: string; late: string }[]; tickets: { id: string; late: string; created_at: string }[]; queue: { pages: number } };
      for (let n = 2; n <= d.queue.pages; n++) d.tickets.push(...((await open(n)) as unknown as typeof d).tickets); // other tests' requests may fill the first page
      const late = (id: string) => [...d.mine, ...d.tickets].find((t) => t.id === id)!.late;
      const { FMT_DATE_TIME } = await import('../../src/lib/sa-time');
      const when = (id: string, s: number) => FMT_DATE_TIME.format(new Date(Date.parse(d.tickets.find((t) => t.id === id)!.created_at) - s * 1000));
      expect(late(ids[0])).toBe(`This waited on his phone before it reached us. By his phone's clock it is from ${when(ids[0], 7200)}.`);
      expect(late(ids[1])).toBe("This waited on his phone before it reached us. We can't tell for how long.");
      expect([late(ids[2]), late(held)]).toEqual(['', '']);
      const waited = (n: number) => `This waited on his phone before it reached us. By his phone's clock it is from ${when(ids[n], 7200)}.`;
      expect(late(ids[11]), 'he pressed again: he is there now').toBe(`${waited(11)} The button was pressed again: ${when(ids[11], 60)}, by the same clock.`);
      expect(late(ids[12])).toBe(`${waited(12)} He said yes to sending it: ${when(ids[12], 300)}, by the same clock. The button was pressed again after that.`);
      expect(late(ids[13]), 'no age, but he is there this second').toBe(`This waited on his phone before it reached us. We can't tell for how long. The button was pressed again: ${when(ids[13], 0)}, by the same clock.`);
      expect([late(ids[14]), late(ids[15])], 'a minute after the first it is said; sooner it says nothing new').toEqual([`${waited(14)} The button was pressed again: ${when(ids[14], 7140)}, by the same clock.`, waited(15)]);
      expect(late(ids[16])).toBe(`${waited(16)} Somebody at that phone asked for it to be sent: ${when(ids[16], 0)}, by the same clock.`);
      expect(late(ids[3])).toContain(when(ids[3], 60));
      expect(late(ids[4])).toBe(`This check-in waited on his phone before it reached us. By his phone's clock it is from ${when(ids[4], 90_000)}.`);
      // he was asked about it later: the professional reads when he said yes, so nobody takes a man who is there now for yesterday's
      expect(ids.slice(9, 11).map(late), 'somebody said that it is not him: never a yes of his').toEqual([`This waited on his phone before it reached us. By his phone's clock it is from ${when(ids[9], 7200)}. Somebody at that phone asked for it to be sent: ${when(ids[9], 60)}, by the same clock.`, `This waited on his phone before it reached us. We can't tell for how long. Somebody at that phone asked for it to be sent after that.`]);
      expect(ids.slice(5, 9).map(late)).toEqual([`This waited on his phone before it reached us. By his phone's clock it is from ${when(ids[5], 7200)}. He said yes to sending it: ${when(ids[5], 0)}, by the same clock.`, `This waited on his phone before it reached us. We can't tell for how long. He said yes to sending it: ${when(ids[6], 120)}, by the same clock.`,
        `This waited on his phone before it reached us. By his phone's clock it is from ${when(ids[7], 7200)}. He said yes to sending it after that.`, '']);
      const seen = await page(d);
      expect(seen.match(/waited on his phone before/g)!.length).toBe([...d.mine, ...d.tickets].filter((t) => /waited on his phone before/.test(t.late)).length); // another test's request may say only that he pressed again
      expect(JSON.stringify(d), 'the raw facts stay on the server').not.toContain('"seconds"');
    } finally { await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [ids]); }
  });
  it('he pressed again once the team had the request: the professional reads it with its own time, also where nothing had waited, and in both lists', async () => {
    const triage = await import('../../src/lib/server/triage'), { randomUUID } = await import('node:crypto'), { FMT_DATE_TIME } = await import('../../src/lib/sa-time'), refs = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => randomUUID()), ids: string[] = [];
    for (const [i, meta] of [{}, { attemptedSeconds: 7200, pressedSeconds: 7000 }, {}, {}, {}, {}, { attemptedSeconds: 7200, pressedSeconds: 60 }, { attemptedSeconds: 30, pressedSeconds: 0 }, { ageUnknown: true, pressedSeconds: 20 }].entries()) ids.push((await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe', clientRef: refs[i], meta })).ticketId);
    try {
      await cl.query(`UPDATE clinical.crisis_tickets SET created_at = created_at - interval '1 hour' WHERE id = ANY($1::uuid[])`, [ids]); await cl.query(`UPDATE clinical.ticket_events SET at = at - interval '1 hour' WHERE ticket_id = ANY($1::uuid[])`, [ids]);
      await triage.notePress(refs[0], 1800); await triage.notePress(refs[0], 0); await triage.notePress(refs[1], 0); await triage.notePress(refs[2], -1); await triage.notePress(refs[3], 0); for (const s of [600, -1, -1, 1200]) await triage.notePress(refs[4], s); for (const s of [-1, 600, 0]) await triage.notePress(refs[5], s); for (const r of refs.slice(6)) await triage.notePress(r, -1); await cl.query(`DELETE FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'created'`, [ids[3]]);
      expect(await triage.claimTicket(ids[1], EXPERT)).toBe(true); const now = FMT_DATE_TIME.format(new Date()), before = FMT_DATE_TIME.format(new Date(Date.now() - 60_000));
      const d = (await open()) as unknown as { mine: { id: string; late: string }[]; tickets: { id: string; late: string }[]; queue: { pages: number } }; for (let n = 2; n <= d.queue.pages; n++) d.tickets.push(...((await open(n)) as unknown as typeof d).tickets);
      const late = (id: string) => [...d.mine, ...d.tickets].find((t) => t.id === id)!.late, said = (s: string) => [now, before].map((t) => s.replace('NOW', t));
      expect(said("The button was pressed again: NOW, by his phone's clock.")).toContain(late(ids[0]));
      expect(late(ids[1]), 'the newest press, once').toMatch(/^This waited on his phone before it reached us\. By his phone's clock it is from [^.]+\. The button was pressed again: [^.]+, by his phone's clock\.$/);
      expect(late(ids[2])).toBe("The button was pressed again. We can't tell when.");
      expect(said("This may have waited on his phone before it reached us. We can't tell. The button was pressed again: NOW, by his phone's clock.")).toContain(late(ids[3]));
      expect(late(ids[4]), 'the last time we know stays, and that one came after it').toMatch(/^The button was pressed again: [^.]+, by his phone's clock\. It may have been pressed again since\. We can't tell when\.$/); const ten = [600, 660].map((s) => FMT_DATE_TIME.format(new Date(Date.now() - s * 1000))); expect(ten.some((t) => late(ids[4]).includes(t))).toBe(true);
      expect(said("The button was pressed again: NOW, by his phone's clock.")).toContain(late(ids[5]));
      const came = (i: number) => new Date([...d.mine, ...d.tickets].find((t) => t.id === ids[i])!['created_at' as 'id']).getTime(), TAIL = "by the same clock. It may have been pressed again since. We can't tell when.";
      expect(late(ids[6]), 'the time we do know is not lost').toBe(`This waited on his phone before it reached us. By his phone's clock it is from ${FMT_DATE_TIME.format(new Date(came(6) - 7_200_000))}. The button was pressed again: ${FMT_DATE_TIME.format(new Date(came(6) - 60_000))}, ${TAIL}`);
      expect(late(ids[7]), 'under a minute after the first says nothing new').toBe("The button was pressed again. We can't tell when."); expect(late(ids[8])).toBe(`This waited on his phone before it reached us. We can't tell for how long. The button was pressed again: ${FMT_DATE_TIME.format(new Date(came(8) - 20_000))}, ${TAIL}`);
      expect(await page(d)).toContain('The button was pressed again.');
    } finally { await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [ids]); }
  });
  it.each([['help', "This may have waited on his phone before it reached us. We can't tell."], ['checkin', "This check-in may have waited on his phone before it reached us. We can't tell."],
    ['dm', '']])('a request whose first record is missing is still on the list (from: %s), and says that a wait is not known where one can be', async (source, line) => {
    const id = (await cl.query(`INSERT INTO clinical.crisis_tickets (severity_tier, source) SELECT severity_tier, $2 FROM clinical.crisis_tickets WHERE id = $1 RETURNING id`, [waiting, source])).rows[0].id as string;
    try {
      const d = (await open()) as unknown as { tickets: { id: string; late: string }[]; queue: { pages: number } };
      for (let n = 2; n <= d.queue.pages; n++) d.tickets.push(...((await open(n)) as unknown as typeof d).tickets);
      expect(d.tickets.find((t) => t.id === id)?.late).toBe(line);
    } finally { await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [id]); }
  });
  it('the clinical store answers nobody: the page still comes long before the phone gives up on it, and says which parts are missing', async () => {
    const blocker = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await blocker.connect();
    const { snapshotAndReset } = await import('../../src/lib/server/metrics'); snapshotAndReset();
    await blocker.query('BEGIN'); await blocker.query('LOCK TABLE clinical.crisis_tickets, clinical.ticket_events IN ACCESS EXCLUSIVE MODE');
    const t = Date.now(); let d;
    try { d = await open(); } finally { await blocker.query('ROLLBACK'); await blocker.end(); }
    expect(Date.now() - t).toBeLessThan(15_000);
    expect([d.queueFailed, d.failed]).toEqual([true, { mine: true, bookings: false, onCall: false, returned: true }]);
    expect(snapshotAndReset().failOpen).toMatchObject({ sweep_failed: 1, expert_queue_failed: 1, expert_page_part_failed: 2 });
  }, 30_000);
  it('the waiting list hangs: the men he holds are still there, and the connection it held is closed at once', async () => {
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('clinical'), real = pool.connect.bind(pool), given: unknown[] = []; let hung = 0, lost = (_: Error) => {};
    await vi.waitFor(() => expect(pool.idleCount).toBe(pool.totalCount), { timeout: 10_000 });
    const spy = vi.spyOn(pool, 'connect').mockImplementation(((cb?: (...a: unknown[]) => void) => cb ? real(cb as never) : (async () => { // the pool's own one-line reads ask for theirs with a callback
      const c = await real(); const query = c.query.bind(c), release = c.release.bind(c);
      return { query: (sql: string, p?: unknown[]) => { if (/REPEATABLE READ READ ONLY/.test(String(sql))) { hung++; return new Promise((_ok, no) => { lost = no; }); } return query(sql, p); }, release: (how?: boolean) => { given.push(how); release(how); lost(new Error('Connection terminated')); } };
    })()) as never);
    const { snapshotAndReset } = await import('../../src/lib/server/metrics'); snapshotAndReset();
    try {
      const d = await open(); expect([d.mine.map((m) => m.id), d.failed.mine, d.queueFailed, hung]).toEqual([[held], false, true, 1]);
      expect(given.at(-1), 'closed, not handed on').toBe(true); await new Promise((ok) => setTimeout(ok, 50)); expect(given.filter((h) => h === true), 'once, though its read fails then too').toHaveLength(1); expect(given.at(-1)).toBe(true);
    } finally { spy.mockRestore(); }
  }, 30_000);
  it('every connection is busy until after the page has given up on the list: the one that comes then is closed unused', async () => {
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('clinical'), real = pool.connect.bind(pool), given: unknown[] = [], asked: string[] = [];
    let free = () => {}; const busy = new Promise<void>((ok) => { free = ok; }); broken.sweep = true;
    const spy = vi.spyOn(pool, 'connect').mockImplementation(((cb?: (...a: unknown[]) => void) => cb ? real(cb as never) : (async () => {
      await busy; const c = await real(), release = c.release.bind(c); return { query: async (sql: string) => { asked.push(sql); return { rows: [] }; }, release: (how?: boolean) => { given.push(how); release(how); } };
    })()) as never);
    try {
      const d = await open(); expect([d.mine.map((m) => m.id), d.queueFailed, given]).toEqual([[held], true, []]);
      free(); await vi.waitFor(() => expect(given).toEqual([true])); await new Promise((ok) => setTimeout(ok, 50)); expect([given, asked]).toEqual([[true], []]);
    } finally { free(); spy.mockRestore(); broken.sweep = false; }
  }, 30_000);
  it('one clinical connection at a time: that store has five, and a request for a person needs one', async () => {
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('clinical'); let now = 0, most = 0, taken = 0;
    const took = () => { taken++; most = Math.max(most, ++now); }, back = () => { now--; };
    await vi.waitFor(() => expect(pool.idleCount).toBe(pool.totalCount), { timeout: 10_000 }); // what the test before left running
    pool.on('acquire', took); pool.on('release', back);
    try { await open(); } finally { pool.off('acquire', took); pool.off('release', back); }
    expect(taken, 'the sweep, the list, his own and the returned ones').toBeGreaterThan(3); expect(most).toBe(1);
  });
  it('only the sweep failed: the list is there', async () => {
    broken.sweep = true;
    try {
      const d = await open();
      expect(d.queueFailed).toBe(false);
      expect(d.queue.total).toBeGreaterThan(0);
      expect(names()).toContain('sweep_failed');
    } finally { broken.sweep = false; }
  });
  it('nothing failed: the list and his own', async () => {
    const d = await open();
    expect([d.queueFailed, d.mine.map((m) => m.id)]).toEqual([false, [held]]);
    expect(d.mark.open).toBeGreaterThan(0);
    expect(d.failed).toEqual({ mine: false, bookings: false, onCall: false, returned: false });
    const seen = await page(d);
    for (const line of ['Go on call', 'No session requests', 'No phone of yours']) expect(seen).toContain(line);
    expect(seen).not.toContain('could not');
    expect(await page({ ...d, tickets: [], queue: { ...d.queue, total: 0 } })).toContain('No open tickets.');
  });
  it('a long list comes in pages of 50: most urgent first, then longest waiting; any page address lands on a real page', async () => {
    const triage = await import('../../src/lib/server/triage');
    const more = await Promise.all(Array.from({ length: 56 }, () => triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })));
    const at = async (q: string) => { const set: Record<string, string>[] = []; const d = await (load as (e: unknown) => Promise<any>)({ url: new URL('http://x/expert' + q), setHeaders: (h: Record<string, string>) => set.push(h), locals: { session: { id: 's', accountId: EXPERT, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } } }); return { ...d, set }; };
    try {
      const one = await at(''), total = one.queue.total, pages = Math.ceil(total / 50);
      expect(total).toBeGreaterThan(56);
      expect(one.set).toEqual([{ 'cache-control': 'no-store' }]);
      expect(one.queue).toMatchObject({ page: 1, pages, from: 1, to: 50, nextCount: Math.min(50, total - 50), size: 50 });
      const last = await at('?page=' + pages);
      expect(last.queue).toMatchObject({ page: pages, from: (pages - 1) * 50 + 1, to: total, nextCount: 0 });
      expect(last.tickets).toHaveLength(total - (pages - 1) * 50);
      for (const [q, n] of [['?page=999', pages], ['?page=0', 1], ['?page=-4', 1], ['?page=x', 1], ['?page=2', 2]] as const) expect((await at(q)).queue.page, q).toBe(n);
      const all: { id: string; severity_tier: number | null; created_at: string; timeout_at: string | null }[] = [];
      for (let p = 1; p <= pages; p++) all.push(...(await at('?page=' + p)).tickets);
      expect(new Set(all.map((t) => t.id)).size).toBe(total);
      const key = (t: (typeof all)[0]) => `${t.severity_tier ?? 9} ${t.created_at}`;
      expect(all.map(key)).toEqual(all.map(key).sort());
      for (const t of all) for (const time of [t.created_at, t.timeout_at]) if (time !== null) expect(time).toMatch(/^\d{4}-.*Z$/);
      expect(all.some((t) => t.timeout_at), 'and one with no time set is not a fault').toBe(true);
      await cl.query(`UPDATE clinical.crisis_tickets SET timeout_at = NULL WHERE id = $1`, [more[0].ticketId]);
      const again: typeof all = []; for (let p = 1; p <= pages; p++) again.push(...(await at('?page=' + p)).tickets);
      expect(again.find((t) => t.id === more[0].ticketId)).toMatchObject({ timeout_at: null });
      expect(one.mine[0]).toMatchObject({ id: held, care: false, severity_tier: 1, created_at: expect.stringMatching(/Z$/), lease_until: expect.stringMatching(/Z$/) });
    } finally { await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [more.map((m) => m.ticketId)]); }
  }, 60_000);
  it('his bookings, on-call state, returned requests and phones each reach the page; a man\'s id never does, and the read is on record', async () => {
    broken.full = true; broken.gone = false;
    const theirs = (await (await import('../../src/lib/server/triage')).raiseTicket({ raisedBy: '00000000-0000-4000-8000-00000000e7aa', source: 'help', hint: 'not_safe' })).ticketId;
    try {
      await (await import('../../src/lib/server/triage')).claimTicket(theirs, EXPERT);
      const d = await open() as unknown as Record<string, unknown> & { mine: { id: string; care: boolean }[] };
      expect(d.bookings).toEqual([{ id: 'b1', createdAt: '2026-12-01T08:00:00.000Z' }]);
      expect(JSON.stringify(d)).not.toContain('secret-man');
      expect(broken.read).toEqual([[expect.objectContaining({ accountId: EXPERT }), ['secret-man'], 'booking']]);
      expect([d.onCall, d.returned, d.noAlerts]).toEqual([{ active: true }, [{ id: 'r1' }], false]);
      expect(d.mine.map((m) => [m.id, m.care])).toEqual([[held, false], [theirs, true]]);
      broken.gone = true;
      expect((await open()).noAlerts, 'every phone of his is gone').toBe(true);
    } finally { broken.full = false; await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [theirs]); }
  });
  it('a pending professional is led to his waiting page; anyone else is refused', async () => {
    const as = (session: unknown) => load({ url: new URL('http://x/expert'), setHeaders: () => {}, locals: { session } }).then(() => null, (e: { status: number; location?: string }) => [e.status, e.location]);
    expect(await as({ accountId: EXPERT, role: 'expert', expertStatus: 'pending' })).toEqual([303, '/?screen=pro3']);
    expect(await as({ accountId: EXPERT, role: 'member', expertStatus: 'none' })).toEqual([403, undefined]);
  });
});
