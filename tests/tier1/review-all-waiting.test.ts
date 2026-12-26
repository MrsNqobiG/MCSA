import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * F288: the distress queue showed the 50 oldest posts and never said that more waited, so a new one could sit unseen behind them. Every one
 * that waits can be reached, the number is the true one, and the order stays the operator's: longest waiting first. Real database.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT);
if (!HAVE_DB) console.error('TIER-1 review-all-waiting SKIPPED: database not configured. Not closable on a skip.');

type Page = { items: { id: string; at: string }[]; total: number; before: number; next: string | null };
describe.skipIf(!HAVE_DB)('every post that waits in the distress queue can be reached (Tier 1)', () => {
  let load: (e: never) => Promise<unknown>, cl: pg.Pool, session: { accountId: string; handle: string; role: string; mfaEnrolled: boolean };
  beforeAll(async () => {
    const id = await import('../../src/lib/server/identity'), op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }), handle = 'rv_' + randomBytes(5).toString('hex');
    load = (await import('../../src/routes/review/+page.server')).load as never; cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }); if (!r.ok) throw new Error('sign-up failed');
    await op.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [r.accountId]); await op.end();
    session = { accountId: r.accountId, handle, role: 'moderator', mfaEnrolled: true };
    return async () => { await cl.end(); };
  });
  const open = async (after = ''): Promise<Page> => (await load({ locals: { session }, url: new URL('http://x/review?why=synthetic' + (after && `&after=${encodeURIComponent(after)}`)) } as never)) as Page;
  /** `n` posts: every three share one moment, to the microsecond */
  const wait = async (n: number, when = `now() - interval '1 hour'`): Promise<string[]> => (await cl.query(
    `INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, lexicon_version, created_at) SELECT gen_random_uuid(), $1, 'distress', '{synthetic}', 'v0', ${when} + (g / 3) * interval '1 microsecond' FROM generate_series(1, $2::int) g RETURNING id`, [randomUUID(), n])).rows.map((r) => r.id);
  const reviewed = (ids: string[]) => cl.query(`UPDATE clinical.review_items SET status = 'reviewed', reviewed_at = now() WHERE id = ANY($1)`, [ids]);
  const count = async () => (await cl.query(`SELECT count(*)::int AS n FROM clinical.review_items WHERE queue = 'distress' AND status = 'open' AND (follow_up_at IS NULL OR follow_up_at <= now())`)).rows[0].n as number;
  const walk = async (between?: (p: Page, n: number) => Promise<unknown>) => { const pages: Page[] = []; let after = ''; for (;;) { const p = await open(after); pages.push(p); await between?.(p, pages.length); if (!p.next || pages.length > 40) return pages; after = p.next; } };

  it('120 wait: each is shown once, longest waiting first, and the number is true on every page', async () => {
    const mine = await wait(120), pages = await walk(), all = pages.flatMap((p) => p.items), n = await count();
    expect(all.map((i) => i.id).filter((i) => mine.includes(i)).sort()).toEqual([...mine].sort());
    expect(new Set(all.map((i) => i.id)).size, 'nobody twice').toBe(all.length); expect(all).toHaveLength(n);
    expect(all.map((i) => i.at)).toEqual(all.map((i) => i.at).sort());
    let seen = 0; for (const p of pages) { expect(p.total).toBe(n); expect(p.before).toBe(seen); expect(p.items.length).toBeLessThanOrEqual(50); seen += p.items.length; }
    await reviewed(mine);
  });
  it('others decide the first page while he reads: nobody is skipped', async () => {
    const mine = await wait(70), gone: string[] = [], seen = (await walk(async (p, n) => { if (n === 1) { gone.push(...p.items.map((i) => i.id)); await reviewed(gone); } })).flatMap((p) => p.items.map((i) => i.id));
    expect(mine.filter((i) => !seen.includes(i))).toEqual([]); await reviewed(mine);
  });
  it('the last ones are decided meanwhile: he is back at the longest waiting, never at an empty page', async () => {
    const mine = await wait(55), next = (await open()).next!; expect(next).toBeTruthy();
    let p = await open(next); expect(p.before).toBe(50);
    for (; p.before > 0; p = await open(next)) await reviewed(p.items.map((i) => i.id));
    expect(p.items.length).toBeGreaterThan(0); expect(p.items).toEqual((await open()).items); await reviewed(mine);
  });
  it('a place that is not one is the start, never an error', async () => {
    const mine = await wait(3), first = await open();
    for (const bad of ['x', '1', '.', "1.' OR 1=1", '99999999999999999999999.' + randomUUID(), '-1.' + randomUUID(), '5.not-a-uuid']) expect((await open(bad)).items.map((i) => i.id), bad).toEqual(first.items.map((i) => i.id));
    await reviewed(mine);
  });
  it('one that comes back later is not in the number until its time', async () => {
    const mine = await wait(2), before = (await open()).total;
    await cl.query(`UPDATE clinical.review_items SET outcome = 'waiting', follow_up_at = now() + interval '1 hour' WHERE id = $1`, [mine[0]]);
    expect((await open()).total).toBe(before - 1); await reviewed(mine);
  });
});
