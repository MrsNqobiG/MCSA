import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomBytes } from 'node:crypto';

/**
 * M3.1–M3.3 (Tier 1, written first) — experts. Real database, real files under a temp
 * CREDENTIAL_DIR. Proves: the registration number is encrypted at rest and appears in NO
 * member-visible output (E3's promise: "Your name and registration stay off the profile");
 * a credential is validated by its bytes, not its name; verification is a person's logged
 * decision that rotates the account's sessions and never deletes a document (SC5).
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT);
const HAVE_KEY = /^[0-9a-f]{64}$/i.test(process.env.CLINICAL_FIELD_KEY ?? '');
if (!HAVE_DB || !HAVE_KEY) console.error('TIER-1 experts SKIPPED: database/key not configured.');

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(64, 1)]);
const PDF = Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(64, 2)]);
const ALL = [true, true, true] as [boolean, boolean, boolean];
const REG = 'HPCSA PS 9876543 SYNTHETIC';

describe.skipIf(!HAVE_DB || !HAVE_KEY)('experts (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let auth: typeof import('../../src/lib/server/auth');
  let ex: typeof import('../../src/lib/server/experts');
  let feed: typeof import('../../src/lib/server/feed');
  let owner: pg.Client, au: pg.Pool;
  const handle = () => 'exp_' + randomBytes(4).toString('hex');

  beforeAll(async () => {
    process.env.CREDENTIAL_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-cred-'));
    id = await import('../../src/lib/server/identity');
    auth = await import('../../src/lib/server/auth');
    ex = await import('../../src/lib/server/experts');
    feed = await import('../../src/lib/server/feed');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    // L362: the verifier's reveal goes through the decryption guard. Earlier files leave many reads in this shared test
    // database's window, which would trip S5's overall lockdown rule here; that rule is tested in lockdown.test.ts.
    const guard = await import('../../src/lib/server/decrypt-guard');
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    await owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
    return async () => { guard._setOverallCeilingForTests(null); await owner.end(); await au.end(); };
  });

  async function newExpert() {
    const h = handle();
    const res = await id.signUp({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: ALL, consents: [true, true, false, false] });
    const sid = (res as { sessionId: string }).sessionId;
    const s = (await auth.getSession(sid))!;
    return { handle: h, sid, accountId: s.accountId };
  }

  it('his papers leave the disk when his account is deleted for good, and nobody else\'s; a disk that fails keeps him for the next run', async () => {
    await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, deletion_requested_at) VALUES ($1, 'member', 'x', now())`, [handle()]); // somebody else is due too, and goes first
    const rights = await import('../../src/lib/server/rights'), [me, other] = [await newExpert(), await newExpert()], dir = (a: string) => path.join(process.env.CREDENTIAL_DIR!, a);
    for (const e of [me, other]) expect((await ex.addCredential(e.accountId, 'id_document', 'id.png', PNG)).ok).toBe(true); expect(fs.readdirSync(dir(me.accountId))).toHaveLength(1);
    await rights.requestDeletion(me.accountId); await rights.purgeDueDeletions(); expect(fs.existsSync(dir(me.accountId))).toBe(true); // his days to change his mind
    const due = new Date(Date.now() + (rights.deletionGraceDays() + 1) * 86_400_000), left = async () => (await owner.query('SELECT 1 FROM operational.accounts WHERE id = $1', [me.accountId])).rowCount;
    const rm = fs.rmSync, broken = vi.spyOn(fs, 'rmSync').mockImplementation((p, o) => { if (String(p) === dir(me.accountId)) throw new Error('disk'); rm(p, o); }); // his folder only
    expect((await rights.purgeDueDeletions(due)).purged).not.toContain(me.accountId); broken.mockRestore(); expect(await left()).toBe(1);
    expect((await rights.purgeDueDeletions(due)).purged).toContain(me.accountId); expect(await left()).toBe(0);
    expect(fs.existsSync(dir(me.accountId))).toBe(false); expect(fs.readdirSync(dir(other.accountId))).toHaveLength(1);
  });
  it('the registration number is encrypted at rest and never leaves the identified store to a member', async () => {
    const e = await newExpert();
    expect(await ex.saveProfile(e.accountId, { profession: 'Psychologist', years: '3–5', registration: REG, languages: ['English', 'isiZulu'] })).toEqual({ ok: true });
    const row = (await owner.query(`SELECT registration_number_enc FROM operational.expert_profiles WHERE account_id = $1`, [e.accountId])).rows[0];
    expect(row.registration_number_enc).toBeInstanceOf(Buffer);
    expect(row.registration_number_enc.toString('latin1')).not.toContain('9876543');
    // verify him so the member-visible list includes him, then check every member-visible surface
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [e.accountId]);
    const list = await ex.listVerifiedExperts();
    const mine = list.find((x) => x.handle === e.handle);
    expect(mine).toEqual({ handle: e.handle, profession: 'Psychologist', languages: ['English', 'isiZulu'], how: null, modes: ['Call', 'Video', 'Text'], verified: true });
    expect(JSON.stringify(list)).not.toContain('9876543');
    expect(JSON.stringify(await feed.feedFor(e.accountId))).not.toContain('9876543');
    const st = await ex.myStatus(e.accountId);
    expect(JSON.stringify(st)).not.toContain('9876543'); // even his own wall does not echo it back
  });

  it('every verified expert is on the list the experts page and search start from, however many there are', async () => {
    const run = 'zz_many_' + randomBytes(3).toString('hex') + '_';
    try {
      // 101 more, so the last by name is always past 100. Each has a made-up passphrase hash: nobody can sign in as them.
      await owner.query(`WITH a AS (INSERT INTO operational.accounts (handle, pass_hash, role, expert_status) SELECT $1 || lpad(n::text, 3, '0'), 'synthetic', 'expert', 'verified' FROM generate_series(1, 101) n RETURNING id)
        INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) SELECT id, 'Counsellor', '3–5', '{English}' FROM a`, [run]);
      const mine = (await ex.listVerifiedExperts()).filter((x) => x.handle.startsWith(run));
      expect(mine.length).toBe(101);
      const names = (await ex.listVerifiedExperts()).map((x) => x.handle), low = names.map((n) => n.toLowerCase()); // L829: small and capital letters together
      expect(low).toEqual([...low].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
      expect(names.some((n) => /^[A-Z]/.test(n)) && names.some((n) => /^[a-z]/.test(n))).toBe(true);
    } finally {
      await owner.query(`DELETE FROM operational.expert_profiles WHERE account_id IN (SELECT id FROM operational.accounts WHERE handle LIKE $1 || '%')`, [run]);
      await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE $1 || '%'`, [run]);
    }
  });

  it('a credential is validated by its bytes, not its name; too large is refused; the file lands outside static/', async () => {
    const e = await newExpert();
    expect(await ex.addCredential(e.accountId, 'certificate', 'cert.png', PDF)).toEqual({ ok: false, reason: 'bad_type' }); // PDF bytes, .png name
    expect(await ex.addCredential(e.accountId, 'certificate', 'cert.exe', PNG)).toEqual({ ok: false, reason: 'bad_type' });
    expect(await ex.addCredential(e.accountId, 'certificate', 'cert.png', Buffer.from('<script>alert(1)</script>'))).toEqual({ ok: false, reason: 'bad_type' });
    expect(await ex.addCredential(e.accountId, 'certificate', 'big.png', Buffer.concat([PNG, Buffer.alloc(ex.MAX_CREDENTIAL_BYTES)]))).toEqual({ ok: false, reason: 'bad_size' });
    expect(await ex.addCredential(e.accountId, 'nonsense' as never, 'x.png', PNG)).toEqual({ ok: false, reason: 'bad_kind' });
    const ok = await ex.addCredential(e.accountId, 'certificate', 'my real name certificate.png', PNG);
    expect(ok.ok).toBe(true);
    const row = (await owner.query(`SELECT storage_path, mime, bytes, sha256 FROM operational.expert_credentials WHERE account_id = $1`, [e.accountId])).rows[0];
    expect(row.mime).toBe('image/png');
    expect(row.bytes).toBe(PNG.length);
    expect(row.storage_path).not.toMatch(/static|real name/);
    expect(fs.existsSync(path.join(process.env.CREDENTIAL_DIR!, row.storage_path))).toBe(true);
    // the audit trail carries the kind and the size — never the file name
    const audit = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'expert.credential_uploaded'`, [e.accountId])).rows;
    expect(audit.length).toBeGreaterThanOrEqual(1);
    expect(JSON.stringify(audit)).not.toContain('real name');
    // a re-upload of the same kind replaces, never duplicates
    await ex.addCredential(e.accountId, 'certificate', 'again.pdf', PDF);
    expect((await owner.query(`SELECT count(*)::int n FROM operational.expert_credentials WHERE account_id = $1`, [e.accountId])).rows[0].n).toBe(1);
  });

  it('submit needs all three documents; verification is a logged human decision that rotates sessions and keeps the documents', async () => {
    const e = await newExpert();
    await ex.saveProfile(e.accountId, { profession: 'Social worker', years: '6–10', registration: REG, languages: ['English'] });
    expect(await ex.submitForReview(e.accountId)).toEqual({ ok: false, reason: 'documents_missing' });
    for (const k of ex.CREDENTIAL_KINDS) expect((await ex.addCredential(e.accountId, k, `${k}.png`, PNG)).ok).toBe(true);
    expect(await ex.submitForReview(e.accountId)).toEqual({ ok: true });
    expect((await ex.myStatus(e.accountId))!).toMatchObject({ status: 'pending', hasProfile: true, attached: expect.arrayContaining([...ex.CREDENTIAL_KINDS]) });
    // L362: the queue says a number was given but decrypts nothing; the verifier reveals it, one at a time, through the guard
    expect((await ex.pendingExperts()).some((p) => p.accountId === e.accountId && p.hasRegistration === true && p.documents.length === 3)).toBe(true);

    // a member cannot decide; a moderator can — with a note
    const member = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: ALL, consents: [true, true, false, false] });
    const ms = (await auth.getSession((member as { sessionId: string }).sessionId))!;
    expect(await ex.decideVerification({ accountId: ms.accountId, role: ms.role }, e.accountId, 'verified', 'x')).toEqual({ ok: false, reason: 'forbidden' });
    const mod = (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0];
    expect(mod, 'a seeded moderator').toBeTruthy();
    expect(await ex.revealRegistration({ accountId: mod.id, role: 'moderator' }, e.accountId, 'council check (synthetic)')).toEqual({ ok: true, registration: REG });
    expect(await ex.decideVerification({ accountId: mod.id, role: 'moderator' }, e.accountId, 'verified', '')).toEqual({ ok: false, reason: 'note_required' });
    expect(await ex.decideVerification({ accountId: mod.id, role: 'moderator' }, e.accountId, 'verified', 'Council confirmed by phone (synthetic).')).toEqual({ ok: true });

    expect(await auth.getSession(e.sid)).toBeNull(); // his old session is gone: privilege changed
    const acc = (await owner.query(`SELECT expert_status FROM operational.accounts WHERE id = $1`, [e.accountId])).rows[0];
    expect(acc.expert_status).toBe('verified');
    expect((await owner.query(`SELECT decision, note, decided_by FROM operational.verification_decisions WHERE account_id = $1`, [e.accountId])).rows).toMatchObject([{ decision: 'verified', decided_by: mod.id }]);
    expect((await owner.query(`SELECT active, is_backup FROM operational.on_call WHERE account_id = $1`, [e.accountId])).rows).toEqual([{ active: false, is_backup: false }]);
    expect((await owner.query(`SELECT count(*)::int n FROM operational.expert_credentials WHERE account_id = $1`, [e.accountId])).rows[0].n).toBe(3); // SC5: kept
    const ev = (await au.query(`SELECT event_type FROM audit.log WHERE actor = $1 AND event_type IN ('expert.verified','expert.declined')`, [mod.id])).rows;
    expect(ev.length).toBeGreaterThanOrEqual(1);
    expect((await ex.pendingExperts()).some((p) => p.accountId === e.accountId)).toBe(false);
  });

  it('L1147: once a person has verified them, the profession, registration number and papers that were checked can\'t be changed', async () => {
    const e = await newExpert(), row = async () => (await owner.query(`SELECT profession, years_band, languages, encode(registration_number_enc, 'hex') AS reg, updated_at FROM operational.expert_profiles WHERE account_id = $1`, [e.accountId])).rows[0];
    const papers = async () => (await owner.query(`SELECT id, sha256 FROM operational.expert_credentials WHERE account_id = $1 ORDER BY kind`, [e.accountId])).rows;
    await ex.saveProfile(e.accountId, { profession: 'Counsellor', years: '3–5', registration: REG, languages: ['English'] });
    for (const k of ex.CREDENTIAL_KINDS) await ex.addCredential(e.accountId, k, `${k}.png`, PNG);
    await ex.submitForReview(e.accountId);
    const mod = { accountId: (await owner.query(`SELECT id FROM operational.accounts WHERE role = 'moderator' LIMIT 1`)).rows[0].id as string, role: 'moderator' };
    const mine = async () => (await ex.pendingExperts()).find((p) => p.accountId === e.accountId)!;
    // what the reviewer had on the page is what they decide on: details or a paper changed since then stop it
    let seen = (await mine()).seen;
    await ex.saveProfile(e.accountId, { profession: 'Psychiatrist', years: '3–5', registration: 'OTHER 1 SYNTHETIC', languages: ['English'] });
    expect(await ex.decideVerification(mod, e.accountId, 'verified', 'checked (synthetic)', seen)).toEqual({ ok: false, reason: 'changed' });
    seen = (await mine()).seen; await ex.addCredential(e.accountId, 'id_document', 'other.pdf', PDF);
    expect(await ex.decideVerification(mod, e.accountId, 'verified', 'checked (synthetic)', seen)).toEqual({ ok: false, reason: 'changed' });
    expect((await ex.myStatus(e.accountId))!.status).toBe('pending');
    expect(await ex.decideVerification(mod, e.accountId, 'verified', 'checked (synthetic)', (await mine()).seen)).toEqual({ ok: true });

    const was = [await row(), await papers()], files = fs.readdirSync(path.join(process.env.CREDENTIAL_DIR!, e.accountId)).sort();
    expect(await ex.saveProfile(e.accountId, { profession: 'Surgeon', years: '20+', registration: 'FAKE SYNTHETIC', languages: ['English'] })).toEqual({ ok: false, reason: 'already_verified' });
    expect(await ex.addCredential(e.accountId, 'certificate', 'swap.pdf', PDF)).toEqual({ ok: false, reason: 'already_verified' });
    expect([await row(), await papers()]).toEqual(was); expect(fs.readdirSync(path.join(process.env.CREDENTIAL_DIR!, e.accountId)).sort()).toEqual(files);
    // declined: they may put it right and send it again
    expect(await ex.decideVerification(mod, e.accountId, 'declined', 'registration lapsed (synthetic)')).toEqual({ ok: true });
    expect(await ex.saveProfile(e.accountId, { profession: 'Counsellor', years: '3–5', registration: REG, languages: ['English'] })).toEqual({ ok: true });
  });

  it('L1148 (N49): a verified professional changes only what is theirs to say; men see it, and can only ask for a way that is offered', async () => {
    const e = await newExpert(), bk = await import('../../src/lib/server/bookings');
    await ex.saveProfile(e.accountId, { profession: 'Counsellor', years: '3–5', registration: REG, languages: ['English'] });
    const good = { how: ' I listen first.\r\nThen we plan. ', languages: ['isiZulu', 'English', 'Klingon'], modes: ['Text', 'Fax'] };
    expect(await ex.saveShown(e.accountId, good)).toEqual({ ok: false, reason: 'not_verified' });
    await owner.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [e.accountId]);
    const seen = async () => (await ex.listVerifiedExperts()).find((x) => x.handle === e.handle);
    expect(await seen()).toEqual({ handle: e.handle, profession: 'Counsellor', languages: ['English'], how: null, modes: ['Call', 'Video', 'Text'], verified: true });
    for (const [part, reason] of [[{ how: 'Call me on 5555555555' }, 'contact'], [{ how: 'me@example.test' }, 'contact'], [{ how: 'see example.co.za' }, 'contact'], [{ how: 'x'.repeat(401) }, 'long'], [{ languages: [] }, 'language'], [{ modes: ['Fax'] }, 'mode']] as const)
      expect(await ex.saveShown(e.accountId, { ...good, ...(part as object) }), reason).toEqual({ ok: false, reason });
    expect((await seen())!.how).toBeNull();
    expect(await ex.saveShown(e.accountId, { ...good, how: 'I have worked for 12 years, since 2014. 45 minutes each time.' })).toEqual({ ok: true }); // numbers that are not a contact
    expect(await ex.saveShown(e.accountId, good)).toEqual({ ok: true });
    expect(await seen()).toEqual({ handle: e.handle, profession: 'Counsellor', languages: ['English', 'isiZulu'], how: 'I listen first.\nThen we plan.', modes: ['Text'], verified: true });
    const man = await id.signUp({ handle: handle(), passphrase: 'correct horse battery', role: 'member', acks: ALL, consents: [true, false, false, false] }), manId = (man as { accountId: string }).accountId;
    const free = (await bk.availability(e.handle)) as { days: { dow: string; d: string; times: { time: string; off: boolean }[] }[] }, day = free.days.find((d) => d.times.some((t) => !t.off))!;
    const ask = (mode: 'Call' | 'Text') => bk.requestBooking(manId, e.handle, { mode, day: `${day.dow} ${day.d}`, time: day.times.find((t) => !t.off)!.time });
    expect(await ask('Call')).toEqual({ ok: false, reason: 'bad_mode' }); expect((await ask('Text')).ok).toBe(true);
  });

  it('a new expert is on the list however many were declined before him, and the count is of all of them (L794)', async () => {
    const tag = 'l794_' + randomBytes(4).toString('hex');
    const add = (n: number, status: string, when: string) => owner.query(
      `WITH a AS (INSERT INTO operational.accounts (handle, pass_hash, role, expert_status) SELECT $1 || '_' || $3 || g, 'x', 'expert', $3 FROM generate_series(1, $2::int) g RETURNING id)
       INSERT INTO operational.expert_profiles (account_id, profession, years_band, submitted_at) SELECT id, 'Counsellor', '3-5', $4::timestamptz FROM a`, [tag, n, status, when]);
    const before = await ex.pendingExpertCount();
    try {
      await add(55, 'declined', '2020-01-01'); await add(1, 'pending', '2026-12-25');
      const list = await ex.pendingExperts();
      expect(list).toHaveLength(50);
      expect(list.map((p) => p.handle)).toContain(`${tag}_pending1`);
      expect(list.map((p) => p.status)).toEqual(list.map((p) => p.status).sort().reverse()); // those waiting come first
      expect(await ex.pendingExpertCount()).toBe(before + 56);
    } finally { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE $1`, [tag + '%']); }
  });
});
