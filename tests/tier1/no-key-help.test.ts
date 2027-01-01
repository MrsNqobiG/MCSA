import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import pg from 'pg';
import { readFileSync } from 'node:fs';
import { createECDH, createHash, randomBytes, randomUUID } from 'node:crypto';

/**
 * L942: a running server with a database and no field key at all. It is not refused, so that "I'm not safe" is still stored.
 * What the settings file, the runbook and the hazard table say about such a server is what this shows. Real database, synthetic people.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 no-key-help SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a server with no field key (Tier 1)', () => {
  let cl: pg.Pool, op: pg.Pool, man = '', expert = '', heldOne = '';
  const tickets: string[] = [];
  const noKey = () => { vi.resetModules(); vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, CLINICAL_FIELD_KEY: undefined, FIELD_KEYS: undefined, FIELD_ACTIVE_KEY_ID: undefined } })); };
  const sub = () => { const e = createECDH('prime256v1'); e.generateKeys(); return { endpoint: `https://fcm.googleapis.com/send/${randomBytes(12).toString('hex')}`, keys: { p256dh: e.getPublicKey('base64url'), auth: randomBytes(16).toString('base64url') } }; };
  beforeAll(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'log').mockImplementation(() => {});
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    const id = await import('../../src/lib/server/identity');
    const join = async (role: 'member' | 'expert') => { const r = await id.signUp({ handle: 'K_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('signup failed'); return r.accountId as string; };
    man = await join('member'); expert = await join('expert'); heldOne = await join('expert');
    await op.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [expert]);
    noKey();
  });
  afterAll(async () => {
    vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); vi.restoreAllMocks();
    await cl?.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [tickets]);
    await cl?.end(); await op?.end();
  });
  const his = async () => (await cl.query(`SELECT id FROM clinical.crisis_tickets WHERE raised_by = $1`, [man])).rows.map((r) => r.id as string);

  it('"I\'m not safe" with no words is stored at the top tier, and a professional who is in can take it', async () => {
    const triage = await import('../../src/lib/server/triage');
    const r = await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe' });
    tickets.push(r.ticketId);
    expect(r.tier).toBe(1);
    expect(await his()).toEqual([r.ticketId]);
    expect(await triage.claimTicket(r.ticketId, expert)).toBe(true);
  });
  const born = async (id: string) => (await cl.query(`SELECT t.severity_tier, t.content_enc, e.meta FROM clinical.crisis_tickets t JOIN clinical.ticket_events e ON e.ticket_id = t.id AND e.kind = 'created' WHERE t.id = $1`, [id])).rows;
  const staff = (role = 'expert') => ({ session: { id: 's', accountId: expert, handle: 'e', role, expertStatus: 'verified', mfaEnrolled: true } });
  it('with words: the request is stored at the top tier, without them, and both sides are told so', async () => {
    const { POST } = await import('../../src/routes/api/crisis/tickets/+server'), before = await his();
    const url = new URL('http://x/api/crisis/tickets'), ref = randomUUID(), { snapshotAndReset } = await import('../../src/lib/server/metrics'); snapshotAndReset();
    const send = async (over = {}) => (POST as unknown as (e: unknown) => Promise<Response>)({ request: new Request(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe', text: 'SYNTH words', clientRef: ref, ...over }) }), url, cookies: { get: () => undefined }, locals: {}, getClientAddress: () => '10.0.0.8' });
    const res = await send();
    expect(snapshotAndReset().failOpen?.field_unreadable ?? 0, 'the monitor hears of it').toBe(1);
    const said = await res.json() as { ok: boolean; ticketId: string; wordsNotKept?: boolean }; tickets.push(said.ticketId);
    expect([res.status, said.ok, said.wordsNotKept]).toEqual([200, true, true]);
    expect(await born(said.ticketId)).toEqual([{ severity_tier: 1, content_enc: null, meta: expect.objectContaining({ hint: 'not_safe', wordsNotKept: true }) }]);
    for (const over of [{}, { askedNow: true }]) expect(await (await send(over)).json(), 'the same press again: the same answer').toMatchObject({ ok: true, wordsNotKept: true });
    expect(await his(), 'he was not signed in, and no name was put on it').toEqual(before);
    const triage = await import('../../src/lib/server/triage'), plain = await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' }); tickets.push(plain.ticketId);
    const { actions } = await import('../../src/routes/expert/+page.server');
    const view = async (id: string) => { expect(await triage.claimTicket(id, expert)).toBe(true); const body = new FormData(); body.set('ticketId', id); body.set('why', 'synthetic check'); const r = (await (actions.view as unknown as (e: unknown) => Promise<{ content?: string; message?: string }>)({ request: new Request('http://x/', { method: 'POST', body }), locals: staff() })); return r.message ?? r.content; };
    expect([await view(said.ticketId), await view(plain.ticketId)]).toEqual([expect.stringMatching(/^He sent words with this request, but we could not keep them\./), '(no text content)']);
    // nothing to read: the warning comes each time, and neither a hold nor a lockdown takes it away
    const au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT }), on = async (type: string) => (await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE event_type = $1 AND meta->>'ticketId' = $2`, [type, said.ticketId])).rows[0].n;
    await op.query(`INSERT INTO operational.staff_holds (account_id, reason, reads_in_window) VALUES ($1, 'decrypt_rate', 99)`, [heldOne]);
    await cl.query('UPDATE clinical.crisis_tickets SET claimed_by = $2 WHERE id = $1', [said.ticketId, heldOne]);
    const him = { session: { ...staff().session, accountId: heldOne } };
    try {
      const body = new FormData(); body.set('ticketId', said.ticketId); body.set('why', 'synthetic check');
      expect(await (actions.view as unknown as (e: unknown) => Promise<{ content?: string }>)({ request: new Request('http://x/', { method: 'POST', body }), locals: him })).toEqual({ message: expect.stringContaining('do not wait for the words') });
      expect([await on('clinical.decrypt'), await on('clinical.not_opened')], 'no read').toEqual([0, 2]);
      expect((await cl.query('SELECT claimed_by FROM clinical.crisis_tickets WHERE id = $1', [said.ticketId])).rows[0].claimed_by, 'still his').toBe(heldOne);
    } finally { await au.end(); }
  });
  it('his own file says that the words he sent with a request were not kept; a note to the team can not be called lost here', async () => {
    const triage = await import('../../src/lib/server/triage'), t = await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe', text: 'SYNTH words' }); tickets.push(t.ticketId);
    const file = await (await import('../../src/lib/server/rights')).exportData(man);
    expect(file.helpRequests.filter((r: { wordsNotKept?: string }) => r.wordsNotKept).map((r: { id: string; text: string | null }) => [r.id, r.text])).toEqual([[t.ticketId, null]]);
    const note = randomUUID(); await op.query(`INSERT INTO operational.contact_notes (id, account_id, topic, body_enc, client_ref) VALUES ($1, $2, 'idea', $3, $4)`, [note, man, randomBytes(60), randomUUID()]);
    try {
      await expect((await import('../../src/lib/server/contact')).tellLost(expert, note)).rejects.toThrow('no field key');
      expect((await op.query(`SELECT 1 FROM operational.notifications WHERE account_id = $1`, [man])).rowCount).toBe(0);
    } finally { await op.query('DELETE FROM operational.contact_notes WHERE id = $1', [note]); }
  });
  it('L942: the readable mood word can not get into a check-in\'s request, whatever version writes it; old rows lose it, and nothing else of any row changes', async () => {
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER, max: 1 }), c = await owner.connect(), sql = (f: string) => readFileSync(`db/migrations/${f}`, 'utf8');
    try {
      await c.query('BEGIN'); const t = (await c.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, status) VALUES ($1, 'checkin', 'closed') RETURNING id`, [man])).rows[0].id;
      const put = async (kind: string, meta: object) => (await c.query(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, $2, $3) RETURNING id, meta`, [t, kind, JSON.stringify(meta)])).rows[0] as { id: string; meta: object }, now = async (id: string) => (await c.query(`SELECT meta FROM clinical.ticket_events WHERE id = $1`, [id])).rows[0].meta;
      const heavy = { source: 'checkin', hint: 'heavy', tier: 2, queuedSeconds: 9 }, clean = { source: 'checkin', tier: 2, queuedSeconds: 9 }, others: [string, object][] = [['created', { source: 'help', hint: 'not_safe' }], ['broadcast', { source: 'checkin', hint: 'x' }], ['created', { source: 'checkin', tier: 1 }]];
      const a = await put('created', heavy); expect(a.meta, 'as the version before this one writes it').toEqual(clean); const kept: [string, object][] = []; for (const [kind, meta] of others) { const r = await put(kind, meta); expect(r.meta).toEqual(meta); kept.push([r.id, meta]); }
      await c.query(`UPDATE clinical.ticket_events SET meta = $2 WHERE id = $1`, [a.id, JSON.stringify(heavy)]); expect(await now(a.id), 'a row from before').toEqual(heavy);
      await c.query(sql('0225_checkin_hint_out.sql')); expect(await now(a.id)).toEqual(clean); for (const [id, meta] of kept) expect(await now(id)).toEqual(meta);
    } finally { await c.query('ROLLBACK'); c.release(); await owner.end(); }
  });
  it('a heavy check-in puts its request on the queue once; the mood waits on his phone and lands, with no second request, when the key is back', async () => {
    const { storeCheckin } = await import('../../src/lib/server/checkin'), before = await his(), ref = randomUUID();
    const moods = async () => (await cl.query(`SELECT 1 FROM clinical.checkins WHERE account_ref = $1`, [man])).rowCount;
    const { POST } = await import('../../src/routes/api/checkin/+server');
    for (const again of [1, 2]) {
      const res = await (POST as unknown as (e: unknown) => Promise<Response>)({ request: new Request('http://x/', { method: 'POST', body: JSON.stringify({ moodId: 'heavy', clientRef: ref }) }), locals: { session: { accountId: man, handle: 'm' } } });
      expect([res.status, await res.json()], `try ${again}: his phone is told to keep it, and that his request is with the team`).toEqual([503, { ok: false, reason: 'request_kept' }]);
    }
    const mine = (await his()).filter((t) => !before.includes(t)); tickets.push(...mine);
    expect([mine.length, await moods()]).toEqual([1, 0]);
    expect((await born(mine[0]))[0].meta).toEqual({ source: 'checkin', tier: expect.any(Number) }); // never the mood itself, readable
    // "in the list, nobody has been alerted" is said only while that is so
    const again = () => storeCheckin(man, 'heavy', undefined, ref), asIt = (status: string) => cl.query('UPDATE clinical.crisis_tickets SET status = $2 WHERE id = $1', [mine[0], status]);
    expect(await (await import('../../src/lib/server/triage')).claimTicket(mine[0], expert)).toBe(true); expect(await again(), 'somebody has it').toEqual({ ok: false, reason: 'not_kept' });
    for (const [status, reason] of [['fallback', 'not_kept'], ['closed', 'not_kept'], ['open', 'request_kept']]) { await asIt(status); expect(await again(), status).toEqual({ ok: false, reason }); }
    expect((await his()).length, 'never a second one').toBe(before.length + 1);
    await expect(storeCheckin(man, 'heavy'), 'with no number of its own a retry could make a second one').rejects.toThrow();
    const light = await (POST as unknown as (e: unknown) => Promise<Response>)({ request: new Request('http://x/', { method: 'POST', body: JSON.stringify({ moodId: 'good', clientRef: randomUUID() }) }), locals: { session: { accountId: man, handle: 'm' } } });
    expect([light.status, await light.json()], 'a light one: said by name, never "no connection"').toEqual([503, { ok: false, reason: 'not_kept' }]);
    // stored by the version before this one: its request carries no number of the phone's, and the phone never heard the answer
    const old = randomUUID(); await cl.query(`INSERT INTO clinical.checkins (id, account_ref, mood_enc, source, client_ref) VALUES ($1, $2, $3, 'app', $4)`, [randomUUID(), man, randomBytes(60), old]);
    try { expect([await storeCheckin(man, 'heavy', undefined, old), (await his()).length], 'no second request').toEqual([{ ok: true }, before.length + 1]); } finally { await cl.query('DELETE FROM clinical.checkins WHERE client_ref = $1', [old]); }
    expect((await his()).length).toBe(before.length + 1);
    vi.doUnmock('$lib/server/private-env.js'); vi.resetModules();
    try { expect(await (await import('../../src/lib/server/checkin')).storeCheckin(man, 'heavy', undefined, ref)).toEqual({ ok: true }); expect([(await his()).length, await moods()]).toEqual([before.length + 1, 1]); }
    finally { noKey(); }
  });
  it('the heaviest face again later that day, after a professional took the first request: it raises its own, with and without a key', async () => {
    const { storeCheckin } = await import('../../src/lib/server/checkin'), triage = await import('../../src/lib/server/triage'), before = await his(), fresh = async () => { const m = (await his()).filter((t) => !before.includes(t) && !tickets.includes(t)); tickets.push(...m); return m; };
    expect(await storeCheckin(man, 'heavy', undefined, randomUUID())).toEqual({ ok: false, reason: 'request_kept' }); const [first] = await fresh(); expect(await triage.claimTicket(first, expert)).toBe(true);
    expect(await storeCheckin(man, 'heavy', undefined, randomUUID())).toEqual({ ok: false, reason: 'request_kept' }); const second = await fresh(); expect(second).toHaveLength(1); expect(await triage.claimTicket(second[0], expert)).toBe(true);
    vi.doUnmock('$lib/server/private-env.js'); vi.resetModules();
    try { expect(await (await import('../../src/lib/server/checkin')).storeCheckin(man, 'heavy', undefined, randomUUID())).toEqual({ ok: true }); expect(await fresh()).toHaveLength(1); } finally { noKey(); }
  });
  it('a professional writes back: nothing is stored, nothing says he is still with the man, and his words come back', async () => {
    const triage = await import('../../src/lib/server/triage'), t = await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe' }); tickets.push(t.ticketId);
    expect(await triage.claimTicket(t.ticketId, expert)).toBe(true);
    const state = async () => (await cl.query(`SELECT claimed_at, lease_until, (SELECT array_agg(kind ORDER BY id) FROM clinical.ticket_events WHERE ticket_id = t.id) AS kinds, (SELECT count(*)::int FROM clinical.care_messages WHERE ticket_id = t.id) AS n FROM clinical.crisis_tickets t WHERE id = $1`, [t.ticketId])).rows[0];
    const before = await state(), { actions } = await import('../../src/routes/expert/care/[id]/+page.server'), body = new FormData(); body.set('why', 'x'); body.set('text', 'SYNTH reply');
    const r = await (actions.reply as unknown as (e: unknown) => Promise<{ status: number; data: { text: string } }>)({ params: { id: t.ticketId }, request: new Request('http://x/', { method: 'POST', body }), locals: staff() });
    expect([r.status, r.data.text]).toEqual([503, 'SYNTH reply']);
    expect([await state(), before.n]).toEqual([before, 0]);
  });
  it('a man writes to the team: nothing is stored, his words come back, and the page is told it can keep none', async () => {
    const triage = await import('../../src/lib/server/triage'), t = await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe' }); tickets.push(t.ticketId);
    const { load, actions } = await import('../../src/routes/care/+page.server'), url = new URL('http://x/care?t=' + t.ticketId), locals = { session: { accountId: man, handle: 'm' } };
    expect(await (load as unknown as (e: unknown) => Promise<object>)({ locals, url })).toMatchObject({ signedIn: true, down: false, canWrite: false, thread: { id: t.ticketId }, messages: [] });
    const ref = randomUUID(), body = new FormData(); body.set('id', t.ticketId); body.set('ref', ref); body.set('text', 'SYNTH words');
    expect(await (actions.send as unknown as (e: unknown) => Promise<unknown>)({ locals, request: new Request(url, { method: 'POST', body }) })).toMatchObject({ status: 503, data: { text: 'SYNTH words', ref, message: '' } });
    expect((await cl.query('SELECT 1 FROM clinical.care_messages WHERE ticket_id = $1', [t.ticketId])).rowCount).toBe(0);
  });
  it('a professional with no second factor yet: the set-up page opens, says what is our fault, and still offers a passkey', async () => {
    const { load, actions } = await import('../../src/routes/mfa/enrol/+page.server'), set = vi.fn(), ev = { locals: staff(), cookies: { get: () => undefined, set, delete: () => {} }, request: new Request('http://x/', { method: 'POST', body: new URLSearchParams({ code: '123456' }) }) };
    expect(await (load as unknown as (e: unknown) => Promise<object>)(ev)).toEqual({ enrolled: false, noKey: true, uri: '', secret: '' });
    expect(await (actions.default as unknown as (e: unknown) => Promise<unknown>)(ev)).toMatchObject({ status: 503 }); expect(set).not.toHaveBeenCalled();
    const { render } = await import('svelte/server'), Page = (await import('../../src/routes/mfa/enrol/+page.svelte')).default, show = (noKey: boolean) => render(Page as never, { props: { data: { enrolled: false, noKey, uri: 'u', secret: 's' }, form: null } as never }).body;
    expect([show(true), show(false)].map((h) => [h.includes('Set up a passkey<'), h.includes('the fault is on our side'), h.includes('data-mfa-secret')])).toEqual([[true, true, false], [true, false, true]]);
  });
  it('a professional adds his phone, or his number: told that it can not be saved, and the old phone stays on his list', async () => {
    const { actions, load } = await import('../../src/routes/expert/alerts/+page.server'), old = 'https://fcm.googleapis.com/send/synthetic-old';
    await op.query(`INSERT INTO operational.staff_alert_devices (account_id, endpoint_hash, sub_enc, label) VALUES ($1, $2, $3, 'Computer')`, [expert, createHash('sha256').update(old).digest(), randomBytes(60)]);
    vi.stubEnv('SMS_SENDER', 'winsms'); vi.stubEnv('WINSMS_API_KEY', 'synthetic');
    try {
      const go = async (name: 'add' | 'phone', o: Record<string, string>) => (await (actions[name] as unknown as (e: unknown) => Promise<{ status: number; data: { message: string } }>)({ request: new Request('http://x/', { method: 'POST', body: new URLSearchParams(o) }), locals: staff() }));
      for (const r of [await go('add', { subscription: JSON.stringify(sub()), old }), await go('phone', { phone: '0821234567' })]) expect([r.status, r.data.message]).toEqual([503, expect.stringContaining('That could not be saved. The fault is on our side.')]);
      expect((await op.query(`SELECT 1 FROM operational.staff_alert_devices WHERE account_id = $1`, [expert])).rowCount).toBe(1);
      expect(await (load as unknown as (e: unknown) => Promise<object>)({ locals: staff(), setHeaders: () => {} })).toMatchObject({ canKeep: false });
    } finally { vi.unstubAllEnvs(); await op.query(`DELETE FROM operational.staff_alert_devices WHERE account_id = $1`, [expert]); }
  });
  it('a professional with a second factor can not get past the passphrase, and is told what to do instead', async () => {
    const handle = (await op.query(`UPDATE operational.accounts SET mfa_totp_enc = $2, mfa_enrolled_at = now() WHERE id = $1 RETURNING handle`, [expert, randomBytes(60)])).rows[0].handle;
    const { actions } = await import('../../src/routes/signin/+page.server'), body = new FormData(); body.set('handle', handle); body.set('passphrase', 'correct horse battery');
    const set = vi.fn(), url = new URL('http://x/signin');
    const r = await (actions.default as unknown as (e: unknown) => Promise<{ status: number; data: { message: string } }>)({ request: new Request(url, { method: 'POST', body }), url, cookies: { get: () => undefined, set, delete: () => {} }, getClientAddress: () => '10.0.0.9', locals: {} });
    expect([r.status, r.data.message, set.mock.calls.length]).toEqual([503, expect.stringContaining('Use one of your recovery codes'), 0]);
  });
  it('nor with a passkey: the same answer at the passphrase, and the passkey step has nothing to go on', async () => {
    const handle = (await op.query(`UPDATE operational.accounts SET mfa_totp_enc = NULL, mfa_enrolled_at = NULL WHERE id = $1 RETURNING handle`, [heldOne])).rows[0].handle, key = randomBytes(16).toString('base64url');
    await op.query(`INSERT INTO operational.webauthn_credentials (id, account_id, public_key, counter) VALUES ($1, $2, $3, 0)`, [key, heldOne, randomBytes(60)]);
    try {
      const { actions } = await import('../../src/routes/signin/+page.server'), body = new FormData(); body.set('handle', handle); body.set('passphrase', 'correct horse battery');
      const url = new URL('http://x/signin'), cookies = { get: () => undefined, set: () => {}, delete: () => {} };
      const r = await (actions.default as unknown as (e: unknown) => Promise<{ status: number; data: { message: string } }>)({ request: new Request(url, { method: 'POST', body }), url, cookies, getClientAddress: () => '10.0.0.10', locals: {} });
      expect([r.status, r.data.message]).toEqual([503, expect.stringContaining('Use one of your recovery codes')]);
      const { POST } = await import('../../src/routes/api/passkeys/signin/options/+server');
      expect((await (POST as unknown as (e: unknown) => Promise<Response>)({ request: new Request(url, { method: 'POST' }), url, cookies, locals: {}, getClientAddress: () => '10.0.0.10' })).status).toBe(401);
    } finally { await op.query('DELETE FROM operational.webauthn_credentials WHERE id = $1', [key]); }
  });
  it('no staff phone rings; the same phone rings when the key is back', async () => {
    const { generateVAPIDKeys } = await import('web-push'), k = generateVAPIDKeys(), sent = vi.fn(async (_u: string, _i?: object) => new Response(null, { status: 201 }));
    for (const [n, v] of Object.entries({ ALERT_SENDER: 'push', VAPID_PUBLIC_KEY: k.publicKey, VAPID_PRIVATE_KEY: k.privateKey, VAPID_SUBJECT: 'https://example.org' })) vi.stubEnv(n, v);
    vi.stubGlobal('fetch', sent);
    const rings = async () => { const was = sent.mock.calls.length; return [await (await import('../../src/lib/server/staff-push')).pushTo(expert, 'SYNTH'), sent.mock.calls.length - was]; };
    try {
      vi.doUnmock('$lib/server/private-env.js'); vi.resetModules();
      expect(await (await import('../../src/lib/server/staff-push')).addDevice(expert, { subscription: sub(), userAgent: 'synthetic' })).toBe('added');
      expect(await rings(), 'with the key').toEqual([true, 1]);
      noKey(); expect(await rings(), 'without it').toEqual([false, 0]);
    } finally { noKey(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); await op.query(`DELETE FROM operational.staff_alert_devices WHERE account_id = $1`, [expert]); }
  });
  it('the fund desk: an answer that needs words is refused by name and nothing changes; a no that nobody hears needs none, and is kept', async () => {
    const { decideFund } = await import('../../src/lib/server/brothers-fund'), { actions } = await import('../../src/routes/admin/fund/+page.server'), rows: string[] = [];
    const ask = async (nominee: string | null) => { const id = (await op.query(`INSERT INTO operational.fund_requests (asker_id, nominee_id, what) VALUES ($1, $2, 'ticket') RETURNING id`, [man, nominee])).rows[0].id as string; rows.push(id); return id; };
    const now = async (id: string) => (await op.query('SELECT outcome, answer_enc FROM operational.fund_requests WHERE id = $1', [id])).rows[0], money = async () => (await op.query('SELECT coalesce(sum(rand), 0)::int AS n FROM operational.fund_money')).rows[0].n as number;
    const put = (await op.query(`INSERT INTO operational.fund_money (rand, entered_by) VALUES (500, $1) RETURNING id`, [expert])).rows[0].id, before = await money();
    try {
      const own = await ask(null), named = await ask(heldOne);
      for (const id of [own, named]) expect(await decideFund(expert, id, { outcome: 'funded', rand: 5, answer: 'SYNTH' })).toEqual({ ok: false, reason: 'no_key' });
      const body = new FormData(); for (const [k, v] of [['id', own], ['outcome', 'declined'], ['answer', 'SYNTH']]) body.set(k, v);
      expect(await (actions.decide as unknown as (e: unknown) => Promise<unknown>)({ request: new Request('http://x/', { method: 'POST', body }), locals: { session: { id: 's', accountId: expert, handle: 'a', role: 'admin', mfaEnrolled: true } } })).toMatchObject({ status: 409, data: { bad: true, answer: 'SYNTH', message: 'This server has no field key, so no answer with words can be saved now. Nothing changed. The key has to be put back first.' } });
      expect([await now(own), await now(named), await money()]).toEqual([{ outcome: null, answer_enc: null }, { outcome: null, answer_enc: null }, before]);
      expect(await decideFund(expert, named, { outcome: 'declined', answer: '' })).toEqual({ ok: true }); expect(await now(named)).toEqual({ outcome: 'declined', answer_enc: null });
    } finally { const o = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await o.connect(); await o.query('DELETE FROM operational.fund_requests WHERE id = ANY($1::uuid[])', [rows]); await o.query('DELETE FROM operational.fund_money WHERE id = $1', [put]); await o.end(); }
  });
  it('the release refuses it, and the key check says there is no key', async () => {
    const { releaseEnv } = await import('../../src/lib/server/env'), { keyProblems } = await import('../../src/lib/server/field-reseal');
    expect(() => releaseEnv()).toThrow('REFUSING TO START');
    expect((await keyProblems()).noKey).toBe(true);
  });
});
