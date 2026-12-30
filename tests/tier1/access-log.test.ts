import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * L350 (post-demo prompt, workstream 6 item 1; screens N33 "Access log" and Pro spec C14 "the access log lists
 * every reader"): "Who has seen my record". A man sees every staff read of his data: the reader's ROLE, the
 * purpose in plain words, and the time. Never the reader's account or handle, never the typed reason (it can
 * hold clinical words), never another man. Written before the implementation. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 access-log SKIPPED: database not configured. Not closable on a skip.');

const ACKS = [true, true, true];

describe.skipIf(!HAVE_DB)('who has seen my record (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let access: typeof import('../../src/lib/server/access-log');
  let audit: typeof import('../../src/lib/server/audit');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;

  const join = async (role: 'member' | 'moderator' | 'expert' = 'member') => {
    const handle = 'AL_' + randomBytes(5).toString('hex');
    const res = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: ACKS, consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    if (role !== 'member') await op.query(`UPDATE operational.accounts SET role = $2, expert_status = $3 WHERE id = $1`, [res.accountId, role, role === 'expert' ? 'verified' : 'none']);
    return { accountId: res.accountId, handle, role };
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    access = await import('../../src/lib/server/access-log');
    audit = await import('../../src/lib/server/audit');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await Promise.all([op.end(), cl.end(), au.end()]); };
  });

  it('a staff read of his post appears with role, purpose and time, and nothing that names the reader', async () => {
    const man = await join();
    const mod = await join('moderator');
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [man.accountId], 'distress_review');
    const log = await access.accessLogFor(man.accountId);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ role: 'moderator', what: 'distress_review' });
    expect(typeof log[0].who).toBe('string');
    expect(typeof log[0].purpose).toBe('string');
    expect(new Date(log[0].at).getTime()).toBeGreaterThan(Date.now() - 60_000);
    const text = JSON.stringify(log);
    expect(text).not.toContain(mod.accountId);
    expect(text).not.toContain(mod.handle);
  });

  it('a read that names another man never appears in his log, and his own actions never do', async () => {
    const a = await join();
    const b = await join();
    const mod = await join('moderator');
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [b.accountId], 'report_review');
    await audit.auditEvent(a.accountId, 'subject.access_export', { checkIns: 0, helpRequests: 0 });
    await audit.auditEvent(a.accountId, 'post.created', { postId: randomUUID() });
    expect(await access.accessLogFor(a.accountId)).toEqual([]);
    expect(await access.accessLogFor(b.accountId)).toHaveLength(1);
  });

  it('L942: words that could not be opened are a line of their own, in plain words, and never read as "read" what was not read', async () => {
    const man = await join(), other = await join(), pro = await join('expert'), admin = await join('moderator'), q = randomUUID();
    await cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES ($1, $2, $3, 'gp', '\\x01')`, [q, man.accountId, pro.accountId]);
    await audit.auditEvent(pro.accountId, 'question.decrypt', { questionId: q }); await audit.auditEvent(pro.accountId, 'question.not_opened', { questionId: q });
    await audit.auditEvent(admin.accountId, 'registration.decrypt', { accountId: man.accountId, role: 'admin' }); await audit.auditEvent(admin.accountId, 'registration.not_opened', { accountId: man.accountId, role: 'admin' });
    for (const what of ['fund_request_lost', 'contact_note_lost'] as const) await access.recordStaffRead({ accountId: admin.accountId, role: 'admin' }, [man.accountId], what);
    expect((await access.accessLogFor(man.accountId)).reverse().map((l) => [l.what, l.role, l.purpose])).toEqual([
      ['expert_question', 'expert', 'opened the question you asked, to answer it'], ['expert_question_lost', 'expert', 'opened the question you asked, but could not read your words'],
      ['expert_registration', 'admin', 'read your registration number, to verify you'], ['expert_registration_lost', 'admin', 'asked for your registration number, but it could not be opened'],
      ['fund_request_lost', 'admin', "saw what you asked the brother's fund for, but could not open your note"], ['contact_note_lost', 'admin', 'saw that you wrote to the team, but could not open your words']]);
    expect(await access.accessLogFor(other.accountId)).toEqual([]);
  });

  it('one read of several men is one line in each of their logs; the subject list never shows another man', async () => {
    const a = await join();
    const b = await join();
    const mod = await join('moderator');
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [a.accountId, b.accountId, a.accountId], 'distress_review');
    const la = await access.accessLogFor(a.accountId);
    expect(la).toHaveLength(1);
    expect(JSON.stringify(la)).not.toContain(b.accountId);
    expect(await access.accessLogFor(b.accountId)).toHaveLength(1);
  });

  it('an expert opening his help request (clinical.decrypt) is listed; the typed reason is never shown', async () => {
    const man = await join();
    const ex = await join('expert');
    const t = (await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source) VALUES ($1, 'help') RETURNING id`, [man.accountId])).rows[0].id as string;
    const reason = 'secret-reason-' + randomBytes(4).toString('hex');
    await audit.auditEvent(ex.accountId, 'clinical.decrypt', { ticketId: t, reason });
    const log = await access.accessLogFor(man.accountId);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ role: 'expert', what: 'help_request' });
    const text = JSON.stringify(log);
    expect(text).not.toContain(reason);
    expect(text).not.toContain(ex.accountId);
    expect(text).not.toContain(t); // not even the ticket id: the line says what, not which row
  });

  it("staff checking an expert's file (documents viewed, the decision) appear in that expert's log", async () => {
    const ex = await join('expert');
    const mod = await join('moderator');
    const cred = randomUUID();
    await op.query(
      `INSERT INTO operational.expert_credentials (id, account_id, kind, original_name, mime, bytes, sha256, storage_path) VALUES ($1, $2, 'certificate', 'x.pdf', 'application/pdf', 10, '${'a'.repeat(64)}', 'none')`,
      [cred, ex.accountId]
    );
    await audit.auditEvent(mod.accountId, 'credential.viewed', { credentialId: cred });
    await audit.auditEvent(mod.accountId, 'expert.verified', { accountId: ex.accountId, reason: 'checked register' });
    const log = await access.accessLogFor(ex.accountId);
    expect(log.map((l) => l.what).sort()).toEqual(['expert_decision', 'expert_document']);
    expect(log.every((l) => l.role === 'moderator')).toBe(true);
    expect(JSON.stringify(log)).not.toContain('checked register');
  });

  it('only real account ids are recorded as subjects; an empty read and a read of himself record nothing', async () => {
    const mod = await join('moderator');
    const n = async () => (await au.query(`SELECT count(*)::int n FROM audit.log WHERE actor = $1 AND event_type = 'record.read'`, [mod.accountId])).rows[0].n;
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [], 'distress_review');
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, ['not-a-uuid', ''], 'distress_review');
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [mod.accountId], 'distress_review');
    expect(await n()).toBe(0);
  });

  it('his own reads of his own help request or document never appear (the reader is excluded, not just the event)', async () => {
    const ex = await join('expert');
    const t = (await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source) VALUES ($1, 'help') RETURNING id`, [ex.accountId])).rows[0].id as string;
    await audit.auditEvent(ex.accountId, 'clinical.decrypt', { ticketId: t, reason: 'mine' });
    const cred = randomUUID();
    await op.query(`INSERT INTO operational.expert_credentials (id, account_id, kind, original_name, mime, bytes, sha256, storage_path) VALUES ($1, $2, 'certificate', 'x.pdf', 'application/pdf', 10, '${'b'.repeat(64)}', 'none')`, [cred, ex.accountId]);
    await audit.auditEvent(ex.accountId, 'credential.viewed', { credentialId: cred });
    expect(await access.accessLogFor(ex.accountId)).toEqual([]);
  });

  it("another man's help request and documents never appear in his list; an upper-case id still finds the right man", async () => {
    const a = await join();
    const b = await join('expert');
    const ex = await join('expert');
    const t = (await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source) VALUES ($1, 'help') RETURNING id`, [b.accountId])).rows[0].id as string;
    await audit.auditEvent(ex.accountId, 'clinical.decrypt', { ticketId: t.toUpperCase(), reason: 'x' });
    const cred = randomUUID();
    await op.query(`INSERT INTO operational.expert_credentials (id, account_id, kind, original_name, mime, bytes, sha256, storage_path) VALUES ($1, $2, 'certificate', 'x.pdf', 'application/pdf', 10, '${'c'.repeat(64)}', 'none')`, [cred, b.accountId]);
    await audit.auditEvent(ex.accountId, 'credential.viewed', { credentialId: cred.toUpperCase() });
    expect(await access.accessLogFor(a.accountId)).toEqual([]);
    expect((await access.accessLogFor(b.accountId)).map((l) => l.what).sort()).toEqual(['expert_document', 'help_request']);
  });

  it("older entries without a role take the reader's role from the account; a reader whose account is gone is 'a staff member'", async () => {
    const man = await join();
    const mod = await join('moderator');
    const t = (await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source) VALUES ($1, 'help') RETURNING id`, [man.accountId])).rows[0].id as string;
    await audit.auditEvent(mod.accountId, 'clinical.decrypt', { ticketId: t, reason: 'x' });
    await audit.auditEvent(randomUUID(), 'record.read', { subjects: [man.accountId], what: 'report_review', role: 'junk' });
    await audit.auditEvent(randomUUID(), 'record.read', { subjects: [man.accountId], what: 'not-a-kind', role: 'moderator' });
    const log = await access.accessLogFor(man.accountId);
    expect(log.map((l) => [l.what, l.role]).sort()).toEqual([['help_request', 'moderator'], ['report_review', 'staff']]);
    expect(log.find((l) => l.role === 'staff')?.who).toBe('A staff member');
  });

  it('newest first; the limit holds; reloads by one reader within ten minutes are one line; a long queue is split, never lost', async () => {
    const man = await join();
    const mod = await join('moderator');
    const other = await join('moderator');
    for (let i = 0; i < 3; i++) await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [man.accountId], 'distress_review');
    await access.recordStaffRead({ accountId: mod.accountId, role: 'moderator' }, [man.accountId], 'report_review');
    await access.recordStaffRead({ accountId: other.accountId, role: 'moderator' }, [man.accountId], 'distress_review');
    const log = await access.accessLogFor(man.accountId);
    expect(log.map((l) => l.what)).toEqual(['distress_review', 'report_review', 'distress_review']); // newest first, three reloads folded
    expect(await access.accessLogFor(man.accountId, 2)).toHaveLength(2);
    expect(await access.accessLogFor('not-a-uuid')).toEqual([]);
    // 201 men on one screen: two entries, and the 201st man still sees it
    const many = Array.from({ length: 200 }, () => randomUUID());
    const last = await join();
    await access.recordStaffRead({ accountId: other.accountId, role: 'moderator' }, [...many, last.accountId], 'report_review');
    expect(await access.accessLogFor(last.accountId)).toHaveLength(1);
  });

  it('the moderator queue knows whose post, profile and report it shows (post and member reports, any case)', async () => {
    const reports = await import('../../src/lib/server/reports');
    const posts = await import('../../src/lib/server/posts');
    const author = await join();
    const target = await join();
    const reporter = await join();
    const p = await posts.createPost({ accountId: author.accountId, roomId: 'father', body: 'synthetic post for the access log ' + randomUUID() });
    if (!p.ok) throw new Error('post failed');
    expect((await reports.fileReport(reporter.accountId, { kind: 'post', ref: p.postId, reason: 'synthetic' })).ok).toBe(true);
    expect((await reports.fileReport(reporter.accountId, { kind: 'member', ref: target.handle.toUpperCase(), reason: 'synthetic' })).ok).toBe(true);
    const r = await reports.openReportsWithSubjects(200);
    expect(r.subjects).toEqual(expect.arrayContaining([author.accountId, target.accountId]));
    expect(r.reporters).toContain(reporter.accountId);
    expect(JSON.stringify(r.items)).not.toContain(author.accountId); // the ids never travel with the items
  });

  it('every staff page that shows a man\'s content records the read (source check, comments removed)', () => {
    const code = (f: string) => fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const calls = (f: string, kind: string) => new RegExp(String.raw`^\s*await recordStaffRead\(me, [^;]*'${kind}'\);`, 'm').test(code(f));
    expect(calls('src/routes/review/+page.server.ts', 'distress_review')).toBe(true);
    expect(calls('src/routes/moderate/+page.server.ts', 'report_review')).toBe(true);
    expect(calls('src/routes/moderate/+page.server.ts', 'report_filed')).toBe(true);
    expect(calls('src/routes/moderate/+page.server.ts', 'rally_review')).toBe(true);
    // L365: the verify page logs through recordQueueView, which records the read on EVERY render (never inside a condition)
    expect(/^\s*await recordQueueView\(me, /m.test(code('src/routes/verify/+page.server.ts'))).toBe(true);
    expect(/^  await recordStaffRead\(me, shown, 'expert_file'\);/m.test(code('src/lib/server/verify-log.ts'))).toBe(true);
    // and the only thing that can skip the opening entry is the action's own server-side mark, never the address or method
    expect(code('src/routes/verify/+page.server.ts')).toContain('{ afterReveal: locals.verifyRevealed === true }');
    expect(/url\.searchParams\.get\('\/reveal'\)|request\.method/.test(code('src/routes/verify/+page.server.ts'))).toBe(false);
    expect(calls('src/routes/expert/+page.server.ts', 'booking')).toBe(true);
  });
});
