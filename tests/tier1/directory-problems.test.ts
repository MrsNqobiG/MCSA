import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L838 (HP-32, AD-08 in part). Written first. Real database; the directory itself is made up, no entry is published yet.
 * The rule: anybody can say an entry is wrong, with no account, and nothing about who he is is kept; there is no box to write in,
 * so nobody can ask for help in a place where nobody answers; a report changes nothing in the directory; an admin checks it.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 directory problems SKIPPED: databases not configured. Not closable on a skip.');
const tag = `synthetic-${randomBytes(4).toString('hex')}`;
vi.mock('$lib/generated/directory.json', () => ({ default: { records: ['one', 'two', 'gone'].map((n) => ({ id: `${tag}-${n}`, organisation: `Made-up place ${n}`, serviceType: null, status: n === 'gone' ? 'dead' : 'human-verified', fields: {}, numbers: [], numberState: 'not-dialled', sourceUrl: '', verifiedAt: null })) } }));

describe.skipIf(!HAVE_DB)('a problem with a directory entry', () => {
  let D: typeof import('../../src/lib/server/directory-problems'), page: any, admin: any, db: pg.Client;
  type Me = { accountId: string; role: string }; let a: Me;
  const one = async (role: string): Promise<Me> => ({ role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [`dp_${randomBytes(5).toString('hex')}`, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id });
  const form = (f: Record<string, string>) => new Request('https://localhost/x', { method: 'POST', body: new URLSearchParams(f) });
  const press = (id: string, f: Record<string, string>, ip = '192.0.2.1') => page.actions.problem({ params: { id }, request: form(f), locals: {}, getClientAddress: () => ip }).catch((e: any) => e);
  const rows = async () => (await db.query('SELECT * FROM operational.directory_problems WHERE entry_id LIKE $1 ORDER BY captured_at', [`${tag}%`])).rows;
  const open = async () => (await D.problemsFor(a)).open.filter((p) => p.entryId.startsWith(tag));
  beforeAll(async () => {
    [D, page, admin] = await Promise.all([import('../../src/lib/server/directory-problems'), import('../../src/routes/directory/[id]/+page.server'), import('../../src/routes/admin/directory/+page.server')]);
    db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); a = await one('admin');
    return async () => { await db.query('DELETE FROM operational.directory_problems WHERE entry_id LIKE $1', [`${tag}%`]); await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'dp\\_%'`); await db.end(); };
  });
  beforeEach(async () => { await db.query('DELETE FROM operational.directory_problems WHERE entry_id LIKE $1', [`${tag}%`]); });

  it('a man with no account reports it: kept with the entry and what is wrong, and nothing else', async () => {
    expect(await press(`${tag}-one`, { what: 'number', name: 'x', note: 'I need help' })).toMatchObject({ status: 303, location: '?reported' });
    const [r] = await rows(); expect(r).toMatchObject({ entry_id: `${tag}-one`, entry_name: 'Made-up place one', what: 'number', times: 1, outcome: null });
    expect(Object.keys(r).sort()).toEqual(['captured_at', 'checked_at', 'checked_by', 'checked_how', 'corrected_at', 'corrected_by', 'derived_from', 'entry_id', 'entry_name', 'id', 'last_at', 'outcome', 'pipeline_version', 'source', 'times', 'what']);
    expect(JSON.stringify(r)).not.toMatch(/192\.0\.2|I need help/);
  });

  it('the same problem again is one line with a count, also when two press at once; another problem is its own line', async () => {
    await Promise.all([1, 2, 3].map((n) => press(`${tag}-one`, { what: 'closed' }, `192.0.2.1${n}`))); await press(`${tag}-one`, { what: 'details' });
    expect((await rows()).map((r) => [r.what, r.times]).sort()).toEqual([['closed', 3], ['details', 1]]);
  });

  it('nothing picked, a made-up pick, an unknown or a taken-off entry: nothing is kept, and it says so', async () => {
    for (const f of [{}, { what: 'x' }] as Record<string, string>[]) expect(await press(`${tag}-one`, f)).toMatchObject({ status: 400, data: { message: expect.stringContaining('Nothing was sent') } });
    for (const id of [`${tag}-gone`, 'nobody']) expect(await press(id, { what: 'number' })).toMatchObject({ status: 404 });
    expect(await rows()).toEqual([]);
  });

  it('one connection can send only so many; the address is stored nowhere', async () => {
    const ip = `198.51.100.${Math.floor(Math.random() * 250)}-${tag}`; let last: any;
    for (let i = 0; i <= D.MOST_AN_HOUR * Number(process.env.RATE_LIMIT_MULTIPLIER ?? 1); i++) last = await press(`${tag}-two`, { what: 'other' }, ip);
    expect(last).toMatchObject({ status: 429, data: { message: expect.stringContaining('Nothing was sent') } }); expect((await press(`${tag}-two`, { what: 'other' }, '203.0.113.9')).status).toBe(303);
    expect(JSON.stringify((await db.query('SELECT * FROM operational.rate_buckets')).rows)).not.toContain('198.51.100');
  });

  it('only an admin sees or closes them; he writes how he checked; one that grew while he read is not closed', async () => {
    await press(`${tag}-one`, { what: 'number' }); const [p] = await open(); expect(p).toMatchObject({ entryName: 'Made-up place one', what: 'number', times: 1 });
    const mod = await one('moderator'), pro = await one('expert'), man = await one('member'), fake = { accountId: man.accountId, role: 'admin' };
    for (const x of [mod, pro, man, fake]) { await expect(D.problemsFor(x)).rejects.toThrow('forbidden'); expect(await D.closeProblem(x, p.id, 1, 'right', 'x')).toBe('forbidden'); }
    expect(await D.closeProblem(a, p.id, 1, 'fix', '  ')).toBe('no_how'); await press(`${tag}-one`, { what: 'number' }); expect(await D.closeProblem(a, p.id, 1, 'fix', 'I called them.')).toBe('moved');
    expect(await admin.actions.default({ locals: { session: { ...a, mfaEnrolled: true } }, request: form({ id: p.id, times: '2', outcome: 'fix', how: 'I called them.' }) }).catch((e: any) => e)).toMatchObject({ status: 303 });
    expect(await open()).toEqual([]); expect((await D.problemsFor(a)).toFix.find((d) => d.id === p.id)).toMatchObject({ outcome: 'fix', how: 'I called them.' });
    expect((await db.query(`SELECT meta FROM audit.log WHERE event_type = 'directory.problem_checked' AND actor = $1`, [a.accountId])).rows.map((r) => r.meta)).toEqual([{ problem: p.id, outcome: 'fix' }]);
    await press(`${tag}-one`, { what: 'number' }); expect(await open(), 'a new report after the check is a new line').toHaveLength(1);
  });

  it('one that must be corrected stays on a list of its own, and is counted, until an admin says the correction is in', async () => {
    const send = (m: Me, f: Record<string, string>) => admin.actions.default({ locals: { session: { ...m, mfaEnrolled: true } }, request: form(f) }).catch((e: any) => e);
    const mine = (l: { entryId: string }[]) => l.filter((p) => p.entryId.startsWith(tag)), all = () => D.problemsFor(a), before = await D.problemsToFix();
    await press(`${tag}-one`, { what: 'number' }); await press(`${tag}-two`, { what: 'closed' }); const [x, y] = await open();
    expect(await D.closeProblem(a, x.id, 1, 'fix', 'I called them.')).toBe('ok'); expect(await D.closeProblem(a, y.id, 1, 'right', 'I went there.')).toBe('ok');
    let l = await all(); expect(mine(l.toFix)).toMatchObject([{ id: x.id, how: 'I called them.' }]); expect(mine(l.done)).toMatchObject([{ id: y.id }]); expect(await D.problemsToFix()).toBe(before + 1);
    const { waits } = await import('../../src/lib/server/admin-cockpit'); expect((await waits(async () => 0)).directoryToFix).toBe(before + 1);
    expect(await D.markCorrected(await one('moderator'), x.id)).toBe(false); expect(await D.markCorrected(a, y.id), 'the entry was right').toBe(false); expect(await D.problemsToFix()).toBe(before + 1);
    const b = await one('admin'); expect(await send(b, { corrected: x.id })).toMatchObject({ status: 303 }); expect(await send(a, { corrected: x.id }), 'a second press').toMatchObject({ status: 409 });
    l = await all(); expect(mine(l.toFix)).toEqual([]); expect(mine(l.done)).toHaveLength(2); expect(await D.problemsToFix()).toBe(before);
    expect((await db.query(`SELECT meta FROM audit.log WHERE event_type = 'directory.corrected' AND actor = $1`, [b.accountId])).rows.map((r) => r.meta)).toEqual([{ problem: x.id }]);
  });

  it('a report changes nothing about the entry: it stays as it was', async () => {
    const { load } = await import('../../src/routes/directory/[id]/+page'), see = () => load({ params: { id: `${tag}-one` }, url: new URL('https://localhost/x') } as any);
    const was = see(); await press(`${tag}-one`, { what: 'closed' }); expect(see()).toEqual(was);
  });
});
