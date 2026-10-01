import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L75 — the moderator assistant's rules, against the real database, with a SPY provider that records
 * exactly what it would have sent to a model (no network, no key, no cost). operator/OPERATOR_AI_v1.md:
 * never the distress or crisis path, the minimum data, a suggestion never a decision, ids-only audit.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 ai-moderation SKIPPED: database not configured. Not closable on a skip.');

type Sent = string[];
const spy = (answer: Record<string, string> | null) => {
  const sent: Sent = [];
  return {
    sent,
    provider: { name: 'fake' as const, model: 'spy', async suggest(t: string) { sent.push(t); return answer as never; } }
  };
};

describe.skipIf(!HAVE_DB)('AI moderator assistant (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let reports: typeof import('../../src/lib/server/reports');
  let assist: typeof import('../../src/lib/server/ai/moderation-assist');
  let op: pg.Pool, au: pg.Pool;
  let moderatorId: string;

  const member = async () => {
    const res = await id.signUp({ handle: 'AI_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  /** a post (demo or not), reported by someone else; returns the report id */
  const reported = async (body: string, isDemo: boolean) => {
    const author = await member(), reporter = await member();
    const p = await posts.createPost({ accountId: author, roomId: 'father', body, isDemo });
    if (!p.ok) throw new Error('post failed');
    await reports.fileReport(reporter, { kind: 'post', ref: p.postId, reason: 'reporter words that must never be sent' });
    return (await op.query(`SELECT id FROM operational.reports WHERE target_ref = $1`, [p.postId])).rows[0].id as string;
  };
  const SPAM = 'Make R5000 a day!! click here www.example.test/win';
  const GOOD = { category: 'spam', suggestion: 'remove', draftNote: 'Advertising.', reason: 'Link and sales pitch.' };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    reports = await import('../../src/lib/server/reports');
    assist = await import('../../src/lib/server/ai/moderation-assist');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    moderatorId = await member();
    await posts.ensureRooms();
    return async () => { await Promise.all([op.end(), au.end()]); };
  });

  it('AI off → nothing is sent and nothing is stored', async () => {
    const r = await reported(SPAM, true);
    const s = spy(GOOD);
    expect(await assist.requestSuggestion(r, moderatorId, { provider: s.provider, mode: 'off' })).toBeNull();
    expect(s.sent).toEqual([]);
    expect((await op.query(`SELECT 1 FROM operational.ai_suggestions WHERE report_id = $1`, [r])).rowCount).toBe(0);
  });

  it('synthetic mode never sends a real (non-demo) post', async () => {
    const r = await reported(SPAM, false);
    const s = spy(GOOD);
    expect((await assist.requestSuggestion(r, moderatorId, { provider: s.provider, mode: 'synthetic' }))?.skipReason).toBe('synthetic_only');
    expect(s.sent).toEqual([]);
  });

  it('a post the keyword pre-sort flags for DISTRESS is never sent — in any mode', async () => {
    const r = await reported("I'm tired of everything, I can't do this anymore", true);
    const s = spy(GOOD);
    expect((await assist.requestSuggestion(r, moderatorId, { provider: s.provider, mode: 'live' }))?.skipReason).toBe('possible_distress');
    expect(s.sent).toEqual([]);
  });

  it('a post the pre-sort flags for GBV is never sent either', async () => {
    const r = await reported('He hits my mother when he drinks.', true);
    const s = spy(GOOD);
    expect((await assist.requestSuggestion(r, moderatorId, { provider: s.provider, mode: 'live' }))?.skipReason).toBe('possible_distress');
    expect(s.sent).toEqual([]);
  });

  it('member and DM reports are never sent', async () => {
    const reporter = await member();
    await reports.fileReport(reporter, { kind: 'member', ref: 'SomeoneElse', reason: null });
    const r = (await op.query(`SELECT id FROM operational.reports WHERE reporter_account_id = $1`, [reporter])).rows[0].id;
    const s = spy(GOOD);
    expect((await assist.requestSuggestion(r, moderatorId, { provider: s.provider, mode: 'live' }))?.skipReason).toBe('not_a_post');
    expect(s.sent).toEqual([]);
  });

  it('only the post text is sent — no handle, ids, room or the reporter\'s words — and a suggestion is stored, not applied', async () => {
    const r = await reported(SPAM, true);
    const s = spy(GOOD);
    const out = await assist.requestSuggestion(r, moderatorId, { provider: s.provider, mode: 'synthetic' });
    expect(out).toMatchObject({ status: 'suggested', category: 'spam', suggestedDecision: 'removed' });
    expect(s.sent).toEqual([SPAM]); // exactly the text, nothing else
    expect(s.sent[0]).not.toMatch(/reporter words|AI_[0-9a-f]{10}|father/);
    const rep = (await op.query(`SELECT status, target_ref FROM operational.reports WHERE id = $1`, [r])).rows[0];
    expect(rep.status).toBe('open'); // nothing decided by the AI
    expect((await op.query(`SELECT hidden FROM operational.posts WHERE id::text = $1`, [rep.target_ref])).rows[0].hidden).toBe(false);
  });

  it('the moderator decides; afterwards `followed` records whether it matched', async () => {
    const r = await reported(SPAM, true);
    await assist.requestSuggestion(r, moderatorId, { provider: spy(GOOD).provider, mode: 'synthetic' });
    expect((await reports.decideReport({ accountId: moderatorId, role: 'moderator' }, r, 'kept', 'Not spam in context.')).ok).toBe(true);
    await assist.recordDecision(r, 'kept');
    expect((await op.query(`SELECT followed FROM operational.ai_suggestions WHERE report_id = $1`, [r])).rows[0].followed).toBe(false);
  });

  it('fail-open: no answer, a refusal or an over-long answer → "unavailable", never an error', async () => {
    const r1 = await reported(SPAM, true);
    expect((await assist.requestSuggestion(r1, moderatorId, { provider: spy(null).provider, mode: 'synthetic' }))?.status).toBe('unavailable');
    const r2 = await reported(SPAM, true);
    const long = { ...GOOD, reason: 'x'.repeat(301) };
    expect((await assist.requestSuggestion(r2, moderatorId, { provider: spy(long).provider, mode: 'synthetic' }))?.status).toBe('unavailable');
  });

  it('the audit log records ids and a status — never the post, the suggestion or the reason', async () => {
    const r = await reported(SPAM, true);
    await assist.requestSuggestion(r, moderatorId, { provider: spy(GOOD).provider, mode: 'synthetic' });
    const rows = (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'moderate.ai_suggested'`, [moderatorId])).rows;
    expect(rows.length).toBeGreaterThan(0);
    const all = JSON.stringify(rows);
    expect(all).not.toMatch(/R5000|Advertising|Link and sales|spam/);
  });
});
