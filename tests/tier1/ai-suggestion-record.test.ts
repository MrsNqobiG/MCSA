import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/**
 * L763 — what the moderator sees of a suggestion, and what is kept of it. The rules about what may be SENT had tests
 * (ai-moderation); these did not: a removed post sent anyway, "keep" shown as nothing, or an empty list for the moderator
 * passed them all. Real database, a stand-in provider: no network, no key, no cost.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_OWNER && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 ai-suggestion-record SKIPPED: database not configured. Not closable on a skip.');
const SPAM = 'Make R5000 a day!! click here www.example.test/win';
const GOOD = { category: 'spam', suggestion: 'remove', draftNote: 'Advertising.', reason: 'Link and sales pitch.' };

describe.skipIf(!HAVE_DB)('the record of a suggestion (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let posts: typeof import('../../src/lib/server/posts');
  let reports: typeof import('../../src/lib/server/reports');
  let assist: typeof import('../../src/lib/server/ai/moderation-assist');
  let owner: pg.Client;
  let moderator: string;
  const member = async () => {
    const res = await id.signUp({ handle: 'ar_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId;
  };
  const reported = async () => {
    const p = await posts.createPost({ accountId: await member(), roomId: 'father', body: SPAM, isDemo: true });
    if (!p.ok) throw new Error('post failed');
    await reports.fileReport(await member(), { kind: 'post', ref: p.postId, reason: null });
    return { post: p.postId, report: (await owner.query('SELECT id FROM operational.reports WHERE target_ref = $1', [p.postId])).rows[0].id as string };
  };
  const ask = async (report: string, answer: Record<string, string> | null, mode: 'synthetic' | 'live' = 'synthetic') => {
    const sent: string[] = [];
    const out = await assist.requestSuggestion(report, moderator, { mode, provider: { name: 'fake' as const, model: 'stand-in', async suggest(t: string) { sent.push(t); return answer as never; } } });
    return { out, sent };
  };
  const stored = async (report: string) => (await owner.query('SELECT id, status, skip_reason, model, prompt_version, category, suggested_decision, draft_note, reason FROM operational.ai_suggestions WHERE report_id = $1 ORDER BY created_at DESC', [report])).rows;

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    posts = await import('../../src/lib/server/posts');
    reports = await import('../../src/lib/server/reports');
    assist = await import('../../src/lib/server/ai/moderation-assist');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
    await owner.connect();
    moderator = await member();
    await posts.ensureRooms();
    return async () => { await owner.end(); };
  });

  it('a suggestion is kept and shown whole, with the model and wording it came from, and is on the trail by its ids', async () => {
    const { report } = await reported();
    const { out } = await ask(report, { ...GOOD, draftNote: '  Advertising. ', reason: ' Link and sales pitch.  ' });
    const view = { status: 'suggested', skipReason: null, category: 'spam', suggestedDecision: 'removed', draftNote: 'Advertising.', reason: 'Link and sales pitch.' };
    expect(out).toEqual(view);
    expect(await assist.latestSuggestions([report])).toEqual({ [report]: view });
    const [row] = await stored(report);
    expect(row).toMatchObject({ status: 'suggested', skip_reason: null, model: 'stand-in', category: 'spam', suggested_decision: 'removed', draft_note: 'Advertising.', reason: 'Link and sales pitch.' });
    expect(row.prompt_version).toBeTruthy();
    const trail = (await owner.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'moderate.ai_suggested' AND meta->>'reportId' = $2`, [moderator, report])).rows;
    expect(trail).toEqual([{ meta: { reportId: report, suggestionId: row.id, status: 'suggested' } }]);
  });

  it('keep is shown as keep, not sure as no decision, and an empty note as none', async () => {
    const { report } = await reported();
    expect((await ask(report, { ...GOOD, suggestion: 'keep', draftNote: '   ' })).out).toMatchObject({ suggestedDecision: 'kept', draftNote: null });
    expect((await ask(report, { ...GOOD, suggestion: 'unsure' })).out).toMatchObject({ status: 'suggested', suggestedDecision: null });
  });

  it('a note or a reason of 300 letters is kept; one letter more in either is no suggestion at all', async () => {
    const { report } = await reported();
    const full = 'x'.repeat(300);
    expect((await ask(report, { ...GOOD, draftNote: full, reason: full })).out).toMatchObject({ status: 'suggested', draftNote: full, reason: full });
    for (const over of [{ draftNote: full + 'x' }, { reason: full + 'x' }]) {
      expect((await ask(report, { ...GOOD, ...over })).out).toEqual({ status: 'unavailable', skipReason: null, category: null, suggestedDecision: null, draftNote: null, reason: null });
    }
  });

  it('a post that is gone is never sent, and the record says why, with no wording or model claimed', async () => {
    const { post, report } = await reported();
    await owner.query('UPDATE operational.posts SET deleted_at = now() WHERE id = $1', [post]);
    const { out, sent } = await ask(report, GOOD, 'live');
    expect(sent).toEqual([]);
    expect(out).toMatchObject({ status: 'skipped', skipReason: 'post_gone' });
    expect(await stored(report)).toEqual([expect.objectContaining({ status: 'skipped', skip_reason: 'post_gone', model: null, prompt_version: null, category: null, suggested_decision: null })]);
  });

  it('a post whose row is gone altogether is never sent either', async () => {
    const { post, report } = await reported();
    await owner.query('DELETE FROM operational.posts WHERE id = $1', [post]);
    expect(await ask(report, GOOD, 'live')).toEqual({ sent: [], out: expect.objectContaining({ status: 'skipped', skipReason: 'post_gone' }) });
  });

  it('a real post is sent in live mode; a report already decided, or that never was, is not looked at', async () => {
    const { post, report } = await reported();
    await owner.query('UPDATE operational.posts SET is_demo = false WHERE id = $1', [post]);
    expect((await ask(report, GOOD, 'live')).sent).toEqual([SPAM]);
    expect((await reports.decideReport({ accountId: moderator, role: 'moderator' }, report, 'kept', 'Fine in context.')).ok).toBe(true);
    for (const r of [report, '00000000-0000-4000-8000-000000000000']) expect(await ask(r, GOOD, 'live')).toEqual({ out: null, sent: [] });
  });

  it('the moderator sees the latest suggestion for each report he asked about, and no others', async () => {
    const a = await reported(), b = await reported(), c = await reported();
    await ask(a.report, GOOD);
    await ask(a.report, { ...GOOD, suggestion: 'keep' });
    await ask(b.report, GOOD);
    await ask(c.report, GOOD);
    const seen = await assist.latestSuggestions([a.report, b.report]);
    expect(Object.keys(seen).sort()).toEqual([a.report, b.report].sort());
    expect(seen[a.report].suggestedDecision).toBe('kept');
    expect(seen[b.report].suggestedDecision).toBe('removed');
    expect(await assist.latestSuggestions([])).toEqual({});
  });

  it('the assistant is on unless the setting is off, and off means nothing is asked', async () => {
    const { report } = await reported();
    const withMode = async (mode: string) => {
      vi.resetModules();
      vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, AI_MODE: mode, AI_PROVIDER: 'fake' } }));
      try {
        const m = await import('../../src/lib/server/ai/moderation-assist');
        return { on: m.aiAssistOn(), asked: await m.requestSuggestion(report, moderator) };
      } finally { vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); }
    };
    expect(await withMode('off')).toEqual({ on: false, asked: null });
    expect(await stored(report)).toEqual([]);
    expect((await withMode('synthetic')).on).toBe(true);
    expect(await stored(report)).toHaveLength(1);
  });
});
