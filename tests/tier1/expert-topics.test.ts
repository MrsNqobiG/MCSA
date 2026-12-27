import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/expert-topics.v0.json';

/** F344 (N49) — a professional ticks what he can help with, up to five, only from the list; men see it, and it is in his own copy of his data. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 expert topics SKIPPED: databases not configured. Not closable on a skip.');
it('the list: what the operator agreed, in that order, unsigned, with neither suicide nor violence at home on it', () => {
  expect(cfg.topics.map((t) => t.label)).toEqual(['Stress and worry', 'Feeling low', 'Anger', 'Sleep', 'Grief and loss', 'Relationships and break-ups', 'Fatherhood and family', 'Work and money stress', 'Alcohol, drugs and gambling', 'Trauma', "Men's health and sex"]);
  expect(cfg.most).toBe(5); expect(cfg.status).toContain('⟦CLINICIAN-UNSIGNED⟧'); expect(cfg.status).toContain('⟦COPY-UNREVIEWED⟧'); expect(cfg.leftOut).toMatch(/Suicide.*Violence at home/s);
  expect(new Set(cfg.topics.map((t) => t.id)).size).toBe(11); expect(cfg.topics.some((t) => /suicid|violen/i.test(t.id + t.label))).toBe(false);
});
describe.skipIf(!HAVE_DB)('what he can help with (Tier 1)', () => {
  let ex: typeof import('../../src/lib/server/experts'), owner: pg.Client, id: string; const h = 'et_' + randomBytes(4).toString('hex');
  const words = { bio: '', how: '', languages: ['English'], modes: ['Text'] }, save = (topics: string[]) => ex.saveOwnProfile(id, { ...words, topics }), shown = async () => (await ex.listVerifiedExperts()).find((e) => e.handle === h)?.topics;
  beforeAll(async () => {
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); ex = await import('../../src/lib/server/experts');
    id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, 'expert', 'x', 'verified') RETURNING id`, [h])).rows[0].id;
    await owner.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'Clinical psychologist', '3–5', '{English}')`, [id]);
  });
  afterAll(async () => { await owner.query('DELETE FROM operational.accounts WHERE id = $1', [id]); await owner.end(); });
  it('none until he ticks one: never guessed from his profession; then in the order of the list, and gone again when he unticks', async () => {
    expect(await shown()).toEqual([]); expect(await save(['trauma', 'stress'])).toEqual({ ok: true }); expect(await shown()).toEqual(['Stress and worry', 'Trauma']);
    const { exportData } = await import('../../src/lib/server/rights'); expect(JSON.stringify(await exportData(id))).toContain('"canHelpWith":["Stress and worry","Trauma"]');
    expect(await save([])).toEqual({ ok: true }); expect(await shown()).toEqual([]);
  });
  it('a sixth, or one that is not on the list, saves nothing', async () => {
    const all = cfg.topics.map((t) => t.id); expect(await save(all.slice(0, 5))).toEqual({ ok: true });
    for (const bad of [all.slice(0, 6), ['suicide'], ['stress', 'Something of my own']]) expect(await save(bad), bad.join()).toEqual({ ok: false, reason: 'topics' });
    expect(await shown()).toHaveLength(5); await expect(owner.query(`UPDATE operational.expert_profiles SET topics = $2 WHERE account_id = $1`, [id, all.slice(0, 6)])).rejects.toThrow(/check/);
  });
});
