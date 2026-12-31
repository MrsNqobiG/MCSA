import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

/**
 * L942: a stored value that does not open (its key is missing, or it is damaged). The expert got a bare error and "decrypted"
 * went on record; one bad care message hid the rest; one bad value cost a man his whole file. Real database, synthetic words.
 */
const guard = vi.hoisted(() => ({ says: null as object | null, back: null as 'yes' | 'no' | 'fails' | null, given: [] as unknown[] }));
vi.mock('$lib/server/decrypt-guard', async (real) => { const m = await real<typeof import('../../src/lib/server/decrypt-guard')>(); return { ...m, beforeDecrypt: (...a: Parameters<typeof m.beforeDecrypt>) => (guard.says ? Promise.resolve(guard.says) : m.beforeDecrypt(...a)) }; });
vi.mock('$lib/server/triage', async (real) => { const m = await real<typeof import('../../src/lib/server/triage')>(); return { ...m, handBackHeld: (...a: Parameters<typeof m.handBackHeld>) => (guard.given = a, guard.back ? (guard.back === 'fails' ? Promise.reject(new Error('down')) : Promise.resolve(guard.back === 'yes')) : m.handBackHeld(...a)) }; });
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 words-not-readable SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('words that do not open (Tier 1)', () => {
  let cl: pg.Pool, op: pg.Pool, au: pg.Pool, man = '', expert = '', ticket = '', good = '', bad = '';
  let triage: typeof import('../../src/lib/server/triage'), metrics: typeof import('../../src/lib/server/metrics'), crypto: typeof import('../../src/lib/server/crypto');
  const join = async (role: 'member' | 'expert') => {
    const res = await (await import('../../src/lib/server/identity')).signUp({ handle: 'N_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId as string;
  };
  const events = async () => (await cl.query(`SELECT kind FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'decrypted'`, [ticket])).rowCount;
  beforeAll(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL }); op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    triage = await import('../../src/lib/server/triage'); metrics = await import('../../src/lib/server/metrics'); crypto = await import('../../src/lib/server/crypto');
    man = await join('member'); expert = await join('expert');
    await op.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [expert]);
    ticket = (await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe', text: 'SYNTH words' })).ticketId;
    expect(await triage.claimTicket(ticket, expert)).toBe(true);
    good = randomUUID(); bad = randomUUID();
    await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $3, 'member', $4, $5), ($2, $3, 'member', $4, $6)`,
      [good, bad, ticket, man, crypto.seal('care.message.content', good, 'SYNTH care words'), randomBytes(60)]);
    return async () => {
      await cl.query(`DELETE FROM clinical.care_messages WHERE id = ANY($1::uuid[])`, [[good, bad]]);
      await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [ticket]);
      await cl.end(); await op.end(); await au.end();
    };
  });
  const view = async (id = ticket, why = 'synthetic check', who = expert) => {
    const { actions } = await import('../../src/routes/expert/+page.server');
    const form = new FormData(); form.set('ticketId', id); form.set('why', why);
    return (actions.view as unknown as (e: unknown) => Promise<{ content?: string; message?: string; status?: number; data?: { message: string } }>)({
      locals: { session: { id: 's', accountId: who, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, request: new Request('http://x/expert', { method: 'POST', body: form }) });
  };

  it('reading needs a real request, a reason, and that he holds it; a request with no words says so', async () => {
    const no = async (...a: Parameters<typeof view>) => { const r = await view(...a); return [r.status, r.data?.message]; };
    expect(await no('x')).toEqual([400, 'Bad request.']);
    expect(await no(ticket, '  ')).toEqual([400, 'A reason is required to view clinical content (justification checkpoint).']);
    expect(await no(randomUUID())).toEqual([404, 'no such ticket']);
    expect(await no(ticket, 'x', randomUUID())).toEqual([403, 'claim the ticket first']);
    const bare = (await triage.raiseTicket({ raisedBy: null, source: 'help', hint: 'not_safe' })).ticketId;
    try { expect(await triage.claimTicket(bare, expert)).toBe(true); expect((await view(bare)).content).toBe('(no text content)'); }
    finally { await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [bare]); }
  });
  it('his reads are held or paused: he is told which, and whether the request went back; a read allowed in a lockdown says so', async () => {
    const said = async () => { const r = await view(); return [r.status, (r.data as { held?: boolean } | undefined)?.held, r.data?.message]; };
    try {
      guard.says = { ok: false, held: true };
      guard.back = 'yes'; expect(await said()).toEqual([403, true, expect.stringContaining('has gone back to the queue so another professional can read it')]);
      expect(guard.given, 'this request, from him').toEqual([ticket, expert]);
      for (guard.back of ['no', 'fails'] as const) expect(await said()).toEqual([403, true, expect.stringContaining('Ask another on-call professional to read this one')]);
      guard.says = { ok: false, lockdown: true }; expect(await said()).toEqual([403, true, expect.stringContaining('a security lockdown')]);
      const before = await events();
      guard.says = { ok: true, breakGlass: true };
      const glass = await view(); guard.says = { ok: true }; const plain = await view();
      expect([glass.content, plain.content, await events()]).toEqual(['SYNTH words', 'SYNTH words', Number(before) + 2]);
      expect(glass.message, 'a lockdown read says so').toContain('Logged as break-glass');
      expect(plain).not.toHaveProperty('message');
    } finally { guard.says = null; guard.back = null; }
  });
  it('the expert: he is told, told to carry on, "decrypted" is not on record, and the monitor hears of it', async () => {
    const before = Number(await events());
    expect((await view()).content).toBe('SYNTH words');
    expect(await events()).toBe(before + 1);
    expect((await cl.query(`SELECT meta FROM clinical.ticket_events WHERE ticket_id = $1 AND kind = 'decrypted'`, [ticket])).rows[0].meta, 'who read it').toEqual({ by: expert });
    await cl.query(`UPDATE clinical.crisis_tickets SET content_enc = $2 WHERE id = $1`, [ticket, randomBytes(60)]);
    metrics.snapshotAndReset();
    const count = async (type: string) => (await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND event_type = $2`, [expert, type])).rows[0].n as number;
    const reads = await count('clinical.decrypt');
    const r = await view();
    expect([r.status, r.data?.message]).toEqual([500, expect.stringMatching(/could not be opened.*still yours.*do not wait for the words/)]);
    expect(await events(), 'he did not get the words').toBe(before + 1);
    expect([await count('clinical.decrypt') - reads, await count('clinical.not_opened')], 'no read counted against him, and it is on record').toEqual([0, 1]);
    expect((await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'clinical.not_opened'`, [expert])).rows[0].meta).toEqual({ ticketId: ticket, reason: 'synthetic check', role: 'expert' });
    try { guard.says = { ok: false, lockdown: true }; const paused = await view(); expect([paused.status, paused.data?.message], 'paused: that is what he is told, and nothing is tried').toEqual([403, expect.stringContaining('a security lockdown')]); } finally { guard.says = null; }
    expect(await count('clinical.not_opened')).toBe(1);
    expect(vi.mocked(console.error).mock.calls.flat().join(), 'and it is in the log').toContain('"ticket_words_unreadable"');
    const { runDetectors } = await import('../../src/lib/server/monitor-core.js');
    const alerts = await runDetectors({ q: async () => ({ rows: [] }), now: new Date(), cfg: (await import('../../config/monitor.v0.json')).default, metrics: metrics.snapshotAndReset(), only: ['background_failures'] } as never);
    expect(alerts[0]?.summary).toMatchObject({ valuesNotReadable: 1, fieldKeyChecksFailed: 0 });
  });
  it('a care thread: the message that does not open says so, the others are there', async () => {
    const { readCareThread } = await import('../../src/lib/server/care');
    const r = await readCareThread({ ticketId: ticket, readerId: man, reason: 'his own messages' });
    expect(r.ok && r.messages.map((m) => [m.text, m.lost]).sort()).toEqual([[crypto.NOT_READABLE, true], ['SYNTH care words', false]]);
  });
  it('the professional\'s page: "decrypted" is on record only when he could read one of the man\'s messages', async () => {
    const { actions } = await import('../../src/routes/expert/care/[id]/+page.server'), body = new FormData(); body.set('why', 'synthetic check');
    const open = async () => (actions.read as unknown as (e: unknown) => Promise<{ messages?: { lost: boolean }[] }>)({ params: { id: ticket }, request: new Request('http://x/', { method: 'POST', body }), locals: { session: { id: 's', accountId: expert, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } } });
    const before = Number(await events());
    expect((await open()).messages?.map((m) => m.lost).sort()).toEqual([false, true]);
    expect(await events(), 'one of two opened').toBe(before + 1);
    const enc = (await cl.query(`SELECT body_enc FROM clinical.care_messages WHERE id = $1`, [good])).rows[0].body_enc;
    await cl.query(`UPDATE clinical.care_messages SET body_enc = $2 WHERE id = $1`, [good, randomBytes(60)]);
    const count = async (type: string) => (await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE actor = $1 AND event_type = $2 AND meta->>'ticketId' = $3`, [expert, type, ticket])).rows[0].n as number;
    const [reads, lost] = [await count('clinical.decrypt'), await count('clinical.not_opened')];
    try {
      expect((await open()).messages?.map((m) => m.lost)).toEqual([true, true]); expect(await events(), 'none opened').toBe(before + 1);
      expect([await count('clinical.decrypt') - reads, await count('clinical.not_opened') - lost], 'no read counts against him; that it was lost is on record').toEqual([0, 1]);
    }
    finally { await cl.query(`UPDATE clinical.care_messages SET body_enc = $2 WHERE id = $1`, [good, enc]); }
    // L942: he writes back while none of the man's words open. His own reply opens, and still nothing of the man's was read.
    const reply = randomUUID(), of = async (r: Promise<unknown>) => ((await r) as { messages: { role: string; lost: boolean; text: string }[] }).messages.map((m) => [m.role, m.lost, m.lost ? '' : m.text]).sort();
    await cl.query(`UPDATE clinical.care_messages SET body_enc = $2 WHERE id = $1`, [good, randomBytes(60)]);
    const said = new FormData(); said.set('why', 'synthetic check'); said.set('text', 'SYNTH I am here');
    const { accessLogFor } = await import('../../src/lib/server/access-log'), seenBy = async () => (await accessLogFor(man)).filter((l) => l.what === 'help_request').length, tried = async () => (await accessLogFor(man)).filter((l) => l.what === 'help_request_lost');
    const [marks, was, seen] = [await events(), await count('clinical.decrypt'), await seenBy()], since = (await au.query('SELECT max(id) AS id FROM audit.log')).rows[0].id;
    try {
      const sent = (actions.reply as unknown as (e: unknown) => Promise<{ done?: string; messages: { role: string; lost: boolean; text: string }[] }>)({ params: { id: ticket }, request: new Request('http://x/', { method: 'POST', body: said }), locals: { session: { id: 's', accountId: expert, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } } });
      expect(await of(sent)).toEqual([['expert', false, 'SYNTH I am here'], ['member', true, ''], ['member', true, '']]);
      expect([(await sent).done, await events(), await count('clinical.decrypt'), await seenBy()], 'sent; no read of HIS words on any record').toEqual(['Sent.', marks, was, seen]);
      expect(await tried(), 'his own list says that his words were not read').toEqual([expect.objectContaining({ role: 'expert', purpose: 'opened your help request, but could not read your words' })]);
      expect((await accessLogFor(man)).filter((l) => l.what === 'help_request_replies').map((l) => l.purpose), 'and that what the team wrote to him was').toEqual(['opened your help request. Your own words could not be read, but what the team wrote to you could']);
      expect((await (await import('../../src/lib/server/rights')).exportData(man)).whoHasSeenYourRecord.filter((l: { line: string }) => /could not (be )?read/.test(l.line))).toHaveLength(2);
      expect((await au.query(`SELECT meta->'repliesShown' AS n FROM audit.log WHERE id > $1 AND event_type IN ('clinical.not_opened', 'clinical.replies_read') AND meta->>'ticketId' = $2`, [since, ticket])).rows.map((r) => r.n), 'on record: how many of ours he saw').toEqual([1]);
      const { OUR_SIDE } = await import('../../src/lib/server/care');
      for (const [once, line] of [[true, OUR_SIDE], [false, 'SYNTH I am here']] as const) try { guard.says = { ok: false, held: false, lockdown: false, lost: true, once }; expect((await of(open()))[0], 'one read only, in a lockdown: what we wrote waits for it').toEqual(['expert', false, line]); } finally { guard.says = null; }
      await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $2, 'expert', $3, $4)`, [reply, ticket, expert, randomBytes(60)]);
      const { threadOpens } = await import('../../src/lib/server/care');
      expect((await threadOpens(ticket)).opens(), 'his words are there and none opens').toBe(false);
      expect(await of(open()), 'a reply that does not open says so').toEqual([['expert', false, 'SYNTH I am here'], ['expert', true, ''], ['member', true, ''], ['member', true, '']]);
    } finally { await cl.query(`UPDATE clinical.care_messages SET body_enc = $2 WHERE id = $1`, [good, enc]); await cl.query(`DELETE FROM clinical.care_messages WHERE ticket_id = $1 AND sender_role = 'expert'`, [ticket]); }
  });
  it('a thread where he has written nothing: nothing of his is missing, so it opens even if a reply is lost', async () => {
    const { threadOpens } = await import('../../src/lib/server/care'), id = randomUUID();
    const t = (await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, status) VALUES ($1, 'manual', 'open') RETURNING id`, [man])).rows[0].id;
    try {
      expect((await threadOpens(t)).opens(), 'empty').toBe(true);
      await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $2, 'expert', $3, $4)`, [id, t, expert, randomBytes(60)]);
      const r = await threadOpens(t);
      expect([r.opens(), r.marked(false).map((m) => [m.role, m.lost]), r.replies()]).toEqual([true, [['expert', true]], 0]);
    } finally { await cl.query(`DELETE FROM clinical.care_messages WHERE id = $1`, [id]); await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = $1`, [t]).catch(() => {}); }
  });
  it('his own file still comes, with the one value marked', async () => {
    await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app')`, [man, randomBytes(60)]);
    const whole = await (await import('../../src/lib/server/rights')).exportData(man), file = JSON.stringify(whole);
    expect([whole.entriesWeCouldNotOpen, Object.keys(whole).slice(0, 2), whole.notice], 'it says at the top that it is not complete').toEqual([3, ['generatedAt', 'notice'], expect.stringMatching(/^THIS COPY IS NOT COMPLETE\. Entries that could not be opened now: 3\. Each says so where it stands\./)]);
    expect(file).toContain('SYNTH care words'); expect(whole.notice, 'never "everything" beside "not complete"').not.toContain('This is everything'); expect(whole.notice).toContain('Apart from that, this is what Men’s Conference SA holds about this handle. Analytics are');
    expect(file.split(crypto.NOT_READABLE).length - 1, 'the request, the message and the check-in').toBe(3);
    const { exportData } = await import('../../src/lib/server/rights');
    const other = await exportData(expert);
    expect([other.entriesWeCouldNotOpen, other.notice.startsWith('This is everything')], 'a file with nothing missing does not say that it is not complete').toEqual([0, true]);
    const logged = (await au.query(`SELECT meta FROM audit.log WHERE actor = ANY($1) AND event_type = 'subject.access_export' ORDER BY id DESC LIMIT 2`, [[man, expert]])).rows.map((r) => r.meta.notOpened);
    expect(logged, 'each file asked for is on record, with how much was missing').toEqual([0, 3]);
  });
  it('the header his download page reads is the one the server sends, and says what the file says', async () => {
    const { POST } = await import('../../src/routes/api/me/export/+server');
    const get = async (who: string) => { const url = new URL('http://x/api/me/export'), res = await (POST as unknown as (e: unknown) => Promise<Response>)({ url, request: new Request(url, { method: 'POST', body: JSON.stringify({ passphrase: 'correct horse battery' }) }), locals: { session: { id: 's', accountId: who, handle: (await op.query('SELECT handle FROM operational.accounts WHERE id = $1', [who])).rows[0].handle, role: 'member' } }, cookies: { get: () => undefined }, getClientAddress: () => '10.0.0.7' }); const file = await res.json(); return [res.status, res.headers.get('x-mcsa-not-opened'), String(file.entriesWeCouldNotOpen), res.headers.get('x-mcsa-lost-for-good'), String(file.entriesLostForGood)]; };
    const [status, header, inFile, ...gone] = await get(man);
    expect([status, header, Number(header) > 0, gone]).toEqual([200, inFile, true, ['0', '0']]);
    expect(await get(expert)).toEqual([200, '0', '0', '0', '0']);
  });
  it('what a named person recorded as lost for good is told as that, never as "ask again", and is no news to the monitor; his own words equal to our line are his', async () => {
    const b = randomBytes(60), { snapshotAndReset } = await import('../../src/lib/server/metrics');
    const id = (await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app') RETURNING id`, [expert, b])).rows[0].id, note = randomUUID();
    await op.query(`INSERT INTO operational.contact_notes (id, account_id, topic, body_enc, client_ref) VALUES ($1, $2, 'idea', $3, $4)`, [note, expert, crypto.seal('contact.note.body', note, crypto.NOT_READABLE), randomUUID()]);
    const entry = { purpose: 'clinical.checkin.mood', sha256: createHash('sha256').update(b).digest('hex') };
    crypto.LOST_FOR_GOOD.values.push(entry);
    try {
      const { exportData } = await import('../../src/lib/server/rights'); snapshotAndReset();
      const f = await exportData(expert);
      expect([f.entriesWeCouldNotOpen, f.entriesLostForGood, f.notice.startsWith('Entries that are lost for good: 1. Each says that it could not be opened where it stands.'), f.notice.includes('NOT COMPLETE'), f.notice.includes('This is everything')]).toEqual([0, 1, true, false, false]);
      const two = (await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app') RETURNING id`, [expert, randomBytes(60)])).rows[0].id;
      try { const g = await exportData(expert); expect([g.entriesWeCouldNotOpen, g.entriesLostForGood, g.notice.includes('NOT COMPLETE'), g.notice.includes('This is everything')], 'one of each').toEqual([1, 1, true, false]); } finally { await cl.query('DELETE FROM clinical.checkins WHERE id = $1', [two]); snapshotAndReset(); }
      expect((await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'subject.access_export' ORDER BY id DESC LIMIT 2`, [expert])).rows.map((r) => r.meta.notOpened), 'both kinds are counted in the log').toEqual([2, 1]);
      expect([crypto.canOpen('clinical.checkin.mood', id, b), snapshotAndReset().failOpen.field_unreadable ?? 0]).toEqual([false, 0]);
      expect([crypto.canOpen('clinical.checkin.mood', id, randomBytes(60)), snapshotAndReset().failOpen.field_unreadable], 'one nobody recorded still is').toEqual([false, 1]);
    } finally { crypto.LOST_FOR_GOOD.values.pop(); await cl.query('DELETE FROM clinical.checkins WHERE id = $1', [id]); await op.query('DELETE FROM operational.contact_notes WHERE id = $1', [note]); }
  });
  it('an enrolment token never opens as "passphrase accepted"', async () => {
    const mfa = await import('../../src/lib/server/mfa');
    const token = mfa.sealPending('enrolment', { accountId: man });
    expect([mfa.openPending('sign-in', token), mfa.openPending('enrolment', token)]).toEqual([null, expect.objectContaining({ accountId: man })]);
  });
  it('the seed tools seal as the app does, also under a ring', async () => {
    const { sealField } = await import('../../tools/lib/seal-field.mjs');
    expect(crypto.open('auth.totp_secret', man, sealField('auth.totp_secret', man, 'SYNTH'))).toBe('SYNTH');
    expect(() => crypto.open('auth.totp_secret', expert, sealField('auth.totp_secret', man, 'SYNTH'))).toThrow('field could not be opened');
    expect(sealField('auth.totp_secret', man, 'x', { FIELD_KEYS: `1:${'a'.repeat(64)},7:${'b'.repeat(64)}`, FIELD_ACTIVE_KEY_ID: '7', FIELD_WRITE_FORMAT: 'mcs2' })[4]).toBe(7);
    const old = sealField('auth.totp_secret', man, 'SYNTH', { ...process.env, FIELD_WRITE_FORMAT: undefined });
    expect([old.subarray(0, 4).toString('latin1') === 'MCS2', crypto.open('auth.totp_secret', man, old)], 'and the old form until the settings say so').toEqual([false, 'SYNTH']);
  });
});
