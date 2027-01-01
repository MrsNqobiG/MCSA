import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F195 (PR-03, PR-04) — a professional is told what is missing or why it is a no, and a different person answers his second look. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 verification-answers SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the answers to a professional who asked to join', () => {
  let ex: typeof import('../../src/lib/server/experts'), auth: typeof import('../../src/lib/server/auth'), n: typeof import('../../src/lib/server/notifications'), rights: typeof import('../../src/lib/server/rights'), owner: pg.Client;
  const one = async (role: string, status = 'none') => { const handle = 'va_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { id, accountId: id, handle, role }; };
  /** he applied, with a file and three papers */
  const applied = async () => {
    const e = await one('expert', 'pending'); await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, submitted_at) VALUES ($1, 'Psychologist', '3–5', now())`, [e.id]);
    for (const k of ex.CREDENTIAL_KINDS) await owner.query(`INSERT INTO operational.expert_credentials (account_id, kind, original_name, mime, bytes, sha256, storage_path) VALUES ($1, $2, 'x.png', 'image/png', 10, $3, 'synthetic/none.png')`, [e.id, k, 'a'.repeat(64)]);
    return e;
  };
  const inList = async (id: string, me: string | null = null) => (await ex.pendingExperts(me)).find((p) => p.accountId === id);
  const status = async (id: string) => (await owner.query('SELECT expert_status FROM operational.accounts WHERE id = $1', [id])).rows[0].expert_status;
  beforeAll(async () => {
    [ex, auth, n, rights] = await Promise.all([import('../../src/lib/server/experts'), import('../../src/lib/server/auth'), import('../../src/lib/server/notifications'), import('../../src/lib/server/rights')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'va\\_%'`); await owner.end(); };
  });

  it('more is needed: he reads what, stays signed in, leaves the list, and is back on it when he sends his file again', async () => {
    const [e, m] = [await applied(), await one('moderator')], sid = await auth.createSession(e.id);
    expect(await ex.decideVerification(m, e.id, 'more_info', 'council said renew', '')).toEqual({ ok: false, reason: 'words_required' }); expect(await inList(e.id)).toBeTruthy();
    expect(await ex.decideVerification(m, e.id, 'more_info', 'council said renew', '', 'Your certificate is from last year. Send this year\'s.')).toEqual({ ok: true });
    expect(await inList(e.id)).toBeUndefined(); expect(await status(e.id)).toBe('pending'); expect(await auth.getSession(sid)).not.toBeNull();
    const c = (await ex.myCheck(e.id))!; expect(c).toEqual({ status: 'pending', sentAt: null, missing: [], answer: { decision: 'more_info', toHim: 'Your certificate is from last year. Send this year\'s.', at: expect.any(String) }, look: null }); expect(JSON.stringify(c)).not.toContain('council said'); expect(JSON.stringify(c)).not.toContain(m.handle);
    await expect.poll(async () => (await n.listNotifications(e.id))[0]).toMatchObject({ why: 'expert_file', text: n.lines.moreAsked() });
    expect(await ex.decideVerification(m, e.id, 'verified', 'x', '')).toEqual({ ok: false, reason: 'gone' }); // a page that was still open
    expect(await ex.submitForReview(e.id)).toEqual({ ok: true }); expect((await inList(e.id))?.before).toMatchObject([{ decision: 'more_info', note: 'council said renew' }]);
  });

  it('F273: more men wait than one page shows: those who waited longest come first, and the count of the rest is true', async () => {
    for (let i = 0; i < 3; i++) await applied(); const all = await ex.pendingExpertCount(); expect(all).toBeGreaterThanOrEqual(3);
    const two = await ex.pendingExperts(null, 2), more = await ex.pendingExperts(null, 1000); expect(two).toHaveLength(2); expect(two.map((x) => x.accountId)).toEqual(more.slice(0, 2).map((x) => x.accountId));
    const at = more.map((x) => new Date(x.submittedAt).getTime()); expect(at).toEqual([...at].sort((x, y) => x - y));
  });

  it('a no: he reads why and leaves the list; his second look is answered by somebody else, once', async () => {
    const [e, m, other] = [await applied(), await one('moderator'), await one('moderator')];
    expect(await ex.askVerificationLook(e.id, '')).toEqual({ ok: false, reason: 'not_now' }); expect(await ex.decideVerification(m, e.id, 'declined', 'not on the register', '')).toEqual({ ok: false, reason: 'words_required' });
    expect(await ex.decideVerification(m, e.id, 'declined', 'not on the register', '', 'The council could not find your number.')).toEqual({ ok: true });
    expect(await inList(e.id)).toBeUndefined(); expect(await ex.myCheck(e.id)).toMatchObject({ status: 'declined', look: 'can_ask', answer: { toHim: 'The council could not find your number.' } });
    expect(await ex.askVerificationLook(e.id, 'x'.repeat(401))).toEqual({ ok: false, reason: 'too_long' });
    expect((await Promise.all([ex.askVerificationLook(e.id, 'I changed my name.'), ex.askVerificationLook(e.id, 'I changed my name.')])).filter((r) => r.ok)).toHaveLength(1); expect(await ex.myCheck(e.id)).toMatchObject({ status: 'pending', look: 'waiting' });
    expect((await inList(e.id, m.id))?.look).toEqual({ words: 'I changed my name.', mine: true }); const item = (await inList(e.id, other.id))!; expect(item.look?.mine).toBe(false);
    for (const d of ['verified', 'declined', 'more_info'] as const) expect(await ex.decideVerification(m, e.id, d, 'x', item.seen, 'x')).toEqual({ ok: false, reason: 'own_decision' });
    expect(await ex.decideVerification(other, e.id, 'declined', 'same answer', '', 'It is still not on the register.')).toEqual({ ok: true }); expect(await ex.myCheck(e.id)).toMatchObject({ status: 'declined', look: 'used' }); expect(await ex.askVerificationLook(e.id, 'again')).toEqual({ ok: false, reason: 'not_now' });
    expect(await ex.submitForReview(e.id)).toEqual({ ok: true }); const again = (await inList(e.id, m.id))!; expect(again.look).toBeNull(); expect(await ex.decideVerification(m, e.id, 'verified', 'found it', again.seen)).toEqual({ ok: true }); expect(await status(e.id)).toBe('verified');
    const copy = JSON.stringify((await rights.exportData(e.id)).expertFile); for (const his of ['I changed my name.', 'It is still not on the register.']) expect(copy).toContain(his);
  });

  it('a moderator can\'t take the role from a verified professional here: that is for an admin', async () => {
    const [e, m] = [await applied(), await one('moderator')]; expect(await ex.decideVerification(m, e.id, 'verified', 'ok', (await inList(e.id))!.seen)).toEqual({ ok: true }); const sid = await auth.createSession(e.id);
    for (const d of ['declined', 'more_info'] as const) expect(await ex.decideVerification(m, e.id, d, 'x', '', 'x')).toEqual({ ok: false, reason: 'gone' }); expect(await status(e.id)).toBe('verified'); expect(await auth.getSession(sid)).not.toBeNull();
  });
});
