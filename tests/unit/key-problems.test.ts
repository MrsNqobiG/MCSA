import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'node:fs';
import { createCipheriv, createHash, randomBytes } from 'node:crypto';

/** L942: is a key missing, or is another key under its id? The answer opens an incident, so each number of good and bad values is tried. Keys here are synthetic. */
const K1 = 'ab'.repeat(32), K2 = 'cd'.repeat(32), OTHER = 'ef'.repeat(32), ROW = '00000000-0000-4000-8000-00000000000a';
type Kept = { purpose: string; v: Buffer };
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
let kept: Kept[] = [], down: string[] = [], columns: readonly { purpose: string; table: string; column: string }[] = [];
const load = async (env: Record<string, string>) => {
  vi.resetModules();
  vi.doMock('$lib/server/private-env.js', () => ({ env: { AGE_POLICY: '18_PLUS', SESSION_SECRET: 'unit-test-session-secret-32-chars-min-x', FIELD_WRITE_FORMAT: 'mcs2', ...env } }));
  vi.doMock('../../src/lib/server/db', () => ({ getPool: () => ({ query: async (sql: string, args: string[][] = []) => {
    const c = columns.find((x) => sql.includes(x.table) && sql.includes(x.column + ')'))!;
    if (down.includes(c.purpose)) throw new Error('down');
    const his = kept.filter((k) => k.purpose === c.purpose && !(args[0] ?? []).includes(sha(k.v)));
    const idOf = (b: Buffer) => (b.subarray(0, 4).toString('latin1') === 'MCS2' ? b[4] : 0);
    return sql.includes('DISTINCT') ? { rows: [...new Set(his.map((k) => idOf(k.v)))].map((id) => ({ id })) } : { rows: his.map((k) => ({ id: idOf(k.v), ref: ROW.toUpperCase(), v: k.v })) };
  } }) }));
  const tool = await import('../../src/lib/server/field-reseal'), crypto = await import('../../src/lib/server/crypto');
  columns = tool.COLUMNS;
  const keyProblems = async (...a: Parameters<typeof tool.keyProblems>) => { const { unread: _u, seenIn: _s, ...r } = await tool.keyProblems(...a); return r; };
  return { tool: { ...tool, keyProblems }, where: async () => { const { unread, seenIn } = await tool.keyProblems(); return { unread, seenIn }; }, crypto };
};
const RING = { CLINICAL_FIELD_KEY: K1, FIELD_KEYS: `1:${K1},2:${K2}`, FIELD_ACTIVE_KEY_ID: '2' };
const v1 = (key: string) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', Buffer.from(key, 'hex'), iv), ct = Buffer.concat([c.update('synthetic'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), ct]); };
const STAFF = ['auth.totp_secret', 'staff.alert.device', 'staff.alert.phone', 'expert.registration'] as const;
const NONE = { missing: [], wrong: [], oldFormat: false, unchecked: 0, badEntries: 0, noKey: false };

describe('is every key right?', () => {
  beforeEach(() => { kept = []; down = []; });
  const good = (c: { seal: (p: never, r: string, t: string) => Buffer }, purpose: string) => ({ purpose, v: c.seal(purpose as never, ROW, 'synthetic') });
  const bad = (purpose: string, id = 2) => ({ purpose, v: Buffer.concat([Buffer.from('MCS2'), Buffer.from([id]), randomBytes(60)]) });

  it('nothing stored, or every value opens: nothing is wrong', async () => {
    const { tool, crypto } = await load(RING);
    expect(await tool.keyProblems()).toEqual(NONE);
    kept = STAFF.map((p) => good(crypto, p));
    expect(await tool.keyProblems()).toEqual(NONE);
  });
  it.each(STAFF)('%s that does not open under a key held here: that key looks wrong', async (purpose) => {
    const { tool } = await load(RING);
    kept = [bad(purpose)];
    expect(await tool.keyProblems()).toEqual({ ...NONE, wrong: [2] });
  });
  it('a man\'s own words are never opened to test a key', async () => {
    const { tool } = await load(RING);
    kept = [bad('crisis.ticket.content'), bad('clinical.checkin.mood'), bad('care.message.content')];
    expect(await tool.keyProblems()).toEqual(NONE);
  });
  it('one damaged value among more good ones is not a wrong key; as many bad as good is one to look at', async () => {
    const { tool, crypto } = await load(RING);
    const two = [good(crypto, 'auth.totp_secret'), good(crypto, 'staff.alert.phone')];
    kept = [...two, bad('staff.alert.device')];
    expect(await tool.keyProblems()).toEqual(NONE);
    kept = [...two, bad('staff.alert.device'), bad('expert.registration')];
    expect(await tool.keyProblems()).toEqual({ ...NONE, wrong: [2] });
  });
  it('keys that are not here are named, lowest first, and are missing, not wrong', async () => {
    const { tool } = await load(RING);
    kept = [bad('staff.alert.phone', 200), bad('crisis.ticket.content', 30), bad('auth.totp_secret', 4)];
    expect(await tool.keyProblems()).toEqual({ ...NONE, missing: [4, 30, 200] });
  });
  it('values from before key ids: fine under the right first key, key 1 looks wrong under another, unreadable when that format is off', async () => {
    kept = [{ purpose: 'auth.totp_secret', v: v1(K1) }];
    expect(await (await load(RING)).tool.keyProblems()).toEqual(NONE);
    expect(await (await load({ CLINICAL_FIELD_KEY: OTHER })).tool.keyProblems()).toEqual({ ...NONE, wrong: [1] });
    expect(await (await load({ ...RING, ALLOW_LEGACY_FIELD_FORMAT: 'false' })).tool.keyProblems()).toEqual({ ...NONE, oldFormat: true });
    expect([(await load(RING)).crypto.readsOldFormat(), (await load({ ...RING, ALLOW_LEGACY_FIELD_FORMAT: 'false' })).crypto.readsOldFormat()]).toEqual([true, false]);
  });
  it('key 1 is judged once, whichever form its values have: one damaged old value among good new ones is not a wrong key', async () => {
    const { tool, crypto } = await load({ CLINICAL_FIELD_KEY: K1 }), old = { purpose: 'auth.totp_secret', v: v1(OTHER) }, fine = [good(crypto, 'staff.alert.phone'), good(crypto, 'staff.alert.device')];
    kept = [...fine, old]; expect(await tool.keyProblems()).toEqual(NONE);
    kept = [...fine, old, { ...old, v: v1(OTHER) }]; expect(await tool.keyProblems()).toEqual({ ...NONE, wrong: [1] });
  });
  it('two wrong keys are both named, lowest first', async () => {
    const { tool } = await load({ ...RING, FIELD_KEYS: `1:${K1},2:${K2},10:${OTHER}` });
    kept = [bad('staff.alert.device', 10), bad('staff.alert.phone', 2)];
    expect(await tool.keyProblems()).toEqual({ ...NONE, wrong: [2, 10] });
  });
  it('it says which column showed each fault, and which could not be read', async () => {
    const { where, crypto } = await load({ ...RING, ALLOW_LEGACY_FIELD_FORMAT: 'false' });
    kept = [bad('staff.alert.phone'), good(crypto, 'staff.alert.device'), bad('crisis.ticket.content', 9), { purpose: 'contact.note.body', v: v1(K1) }, bad('auth.totp_secret')]; down = ['care.message.content'];
    const { unread, seenIn } = await where(); expect([unread, seenIn.missing, [...seenIn.wrong].sort(), seenIn.oldFormat]).toEqual([['care.message.content'], ['crisis.ticket.content'], ['auth.totp_secret', 'staff.alert.phone'], ['contact.note.body']]);
    kept = [bad('staff.alert.phone'), good(crypto, 'staff.alert.device'), good(crypto, 'auth.totp_secret')]; expect((await where()).seenIn.wrong, 'one damaged value is no wrong key').toEqual([]);
  });
  it('the release waits longer than the check can take, so what it found is never lost', () => {
    const num = (file: string, re: RegExp) => Number(fs.readFileSync(file, 'utf8').match(re)![1].replace(/_/g, '')), db = 'src/lib/server/db.ts';
    const budget = num('src/lib/server/field-reseal.ts', /budgetMs = ([\d_]+)/), connect = num(db, /connectionTimeoutMillis: ([\d_]+)/), query = num(db, /query_timeout: ([\d_]+)/);
    expect(budget + 2 * (connect + query) + 5_000, 'with five seconds to start').toBeLessThanOrEqual(num('tools/release.mjs', /LIMIT_MS = ([\d_]+)/));
  });
  it('no key at all is said even when nothing is stored', async () => {
    expect(await (await load({})).tool.keyProblems()).toEqual({ ...NONE, noKey: true });
  });
  it('one store is down: what the others show still counts, and it says how many columns it could not ask', async () => {
    const { tool } = await load(RING);
    kept = [bad('staff.alert.phone', 9)]; down = ['crisis.ticket.content', 'auth.totp_secret'];
    expect(await tool.keyProblems()).toEqual({ ...NONE, missing: [9], unchecked: 2 });
  });
  it('a slow database: past its time it asks no more, keeps what it found, and counts the rest as not checked', async () => {
    const { tool } = await load(RING); kept = [bad(columns[0].purpose, 9)];
    const clock = vi.spyOn(Date, 'now'); let t = 1000; clock.mockImplementation(() => (t += 10_000));
    try {
      expect(await tool.keyProblems(undefined, { budgetMs: 15_000 })).toEqual({ ...NONE, missing: [9], unchecked: columns.length - 1 });
      t = 1000; expect(await tool.keyProblems(undefined, { budgetMs: 20_000 }), 'at the limit itself it stops too').toEqual({ ...NONE, missing: [9], unchecked: columns.length - 1 });
      t = 1000; expect((await tool.keyProblems()).unchecked, '30 s: well under the 60 s after which the release ends it').toBe(columns.length - 2);
    } finally { clock.mockRestore(); }
    expect((await tool.keyProblems()).unchecked).toBe(0);
  });
  it('the server is stopping: it asks nothing more', async () => {
    const { tool } = await load(RING); let asked = 0; kept = [bad(columns[0].purpose, 9)];
    expect(await tool.keyProblems(undefined, { stop: () => asked++ > 0 })).toEqual({ ...NONE, missing: [9], unchecked: columns.length - 1 });
  });
  it('a value a person recorded as lost for good is no news; a new one under the same key, or the same bytes in another column, is', async () => {
    const { tool } = await load(RING), lost = bad('staff.alert.phone', 9), on = (purpose: string) => [{ purpose, sha256: sha(lost.v).toUpperCase() }] as never;
    kept = [lost];
    expect(await tool.keyProblems(on('staff.alert.phone'))).toEqual(NONE);
    expect(await tool.keyProblems(on('staff.alert.device'))).toEqual({ ...NONE, missing: [9] });
    kept = [lost, bad('staff.alert.phone', 9)];
    expect(await tool.keyProblems(on('staff.alert.phone'))).toEqual({ ...NONE, missing: [9] });
  });
  it('the pages read the same list: only that value, in that column, is lost for good; every other one counts as our fault', async () => {
    const lost = bad('staff.alert.phone', 9).v, other = bad('staff.alert.phone', 9).v, by = { ledger: 'L000', by: 'a synthetic person', on: '2026-12-27' };
    const typed = { values: [...['staff.alert.phone', 'auth.mfa_pending'].map((purpose) => ({ purpose, sha256: sha(lost).toUpperCase(), ...by })), { purpose: 'care.message.content', sha256: 'a'.repeat(64), ...by }] };
    vi.doMock('../../config/field-values-lost.v0.json', () => ({ default: typed }));
    try {
      const { crypto } = await load(RING);
      expect([crypto.LOST_FOR_GOOD.values.map((l) => l.purpose), crypto.LOST_FOR_GOOD.bad], 'a sign-in step is never stored, so it can never be lost').toEqual([['staff.alert.phone', 'care.message.content'], 1]);
      const { snapshotAndReset } = await import('../../src/lib/server/metrics'), told = () => snapshotAndReset().failOpen.field_unreadable ?? 0; told();
      const open = async (purpose: string, v: Buffer) => (await crypto.countNotOpened(async () => crypto.openOrLost(purpose as never, ROW, v)))[1];
      expect(await open('staff.alert.phone', lost)).toEqual({ now: 0, forGood: 1 });
      expect([told(), crypto.canOpen('staff.alert.phone', ROW, lost), told()], 'recorded by a person already: no news to the monitor').toEqual([0, false, 0]);
      expect(await open('staff.alert.device', lost), 'the same bytes in another column').toEqual({ now: 1, forGood: 0 });
      expect(await open('staff.alert.phone', other), 'another value in that column').toEqual({ now: 1, forGood: 0 });
      expect(told(), 'the other two are news').toBe(2);
      expect([crypto.canOpen('staff.alert.phone', ROW, other), told()]).toEqual([false, 1]);
      expect(await open('staff.alert.phone', null as never), 'no bytes at all: ours, and no error').toEqual({ now: 1, forGood: 0 });
    } finally { vi.doUnmock('../../config/field-values-lost.v0.json'); }
  });
  it('a hash with one sign too many, or a list that is no list, is left out and counted', async () => {
    const { readLost } = await import('../../src/lib/server/lost-values');
    const entry = (sha256: string) => ({ purpose: 'staff.alert.phone', sha256, ledger: 'L000', by: 'a synthetic person', on: '2026-12-27' }), right = 'a'.repeat(64);
    expect(readLost([entry(right + 'a'), entry('z' + right), entry(right)], ['staff.alert.phone'])).toEqual({ values: [entry(right)], bad: 2 });
    expect(readLost('typed wrong', ['staff.alert.phone'])).toEqual({ values: [], bad: 1 });
  });
  it('the shipped list: every entry is right, and a wrong one says the check is not complete', async () => {
    const shipped = (await import('../../config/field-values-lost.v0.json')).default.values;
    expect((await load(RING)).tool.lostValues(shipped).bad).toBe(0);
    for (const typed of [{ values: [{ purpose: 'x' }] }, { values: { purpose: 'staff.alert.phone' } }, { values: null }, {}, null]) { // a slip in a file typed by hand never stops the server, the help page with it
      vi.doMock('../../config/field-values-lost.v0.json', () => ({ default: typed }));
      try { const { tool } = await load(RING); expect(await tool.keyProblems()).toEqual({ ...NONE, badEntries: 1 }); expect(tool.badEntries()).toBe(1); } finally { vi.doUnmock('../../config/field-values-lost.v0.json'); }
    }
  });
});

it('the monitor reads the last key check each round until another check says otherwise, beside the audit queue and the load', async () => {
  const m = await import('../../src/lib/server/metrics'); m.setFieldKeys({ missing: 1, wrong: 2, oldFormat: 3 });
  for (let i = 0; i < 2; i++) { const s = m.snapshotAndReset(); expect(s.fieldKeys).toEqual({ missing: 1, wrong: 2, oldFormat: 3 }); expect(Object.keys(s.auditQueue).sort()).toEqual(['buffered', 'depth', 'lost', 'oldestAgeSeconds', 'replayed']); expect(Object.keys(s.load).sort()).toEqual(['eventLoopLagMs', 'maxLagMs', 'shed']); }
  m.setFieldKeys({ missing: 0, wrong: 0, oldFormat: 0 }); m.recordTicketEndpoint(500); m.snapshotAndReset(); expect(m.snapshotAndReset().ticketEndpoint).toEqual({ requests: 0, errors: 0 });
  vi.resetModules(); expect((await import('../../src/lib/server/metrics')).snapshotAndReset().fieldKeys, 'before any check').toEqual({ missing: 0, wrong: 0, oldFormat: 0 });
});
