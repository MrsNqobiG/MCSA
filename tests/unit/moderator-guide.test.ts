import { describe, expect, it } from 'vitest';
import cfg from '../../config/moderator-guide.v0.json';
import mod from '../../config/moderation.v0.json';
import { load } from '../../src/routes/staff/practice/+page.server';
import { load as guide } from '../../src/routes/staff/guide/+page.server';

/** F170 (MD-19, MD-20) — the practice answers agree with the real rules, and both pages are for moderators only. */
const as = (role: string) => ({ session: { accountId: 'x', role, mfaEnrolled: true, mfaVerified: true, expertStatus: 'none' } });
const run = (f: unknown, role: string, q = '') => (f as (e: object) => any)({ locals: as(role), url: new URL(`https://x.invalid/${q}`), setHeaders: () => {} });

describe('rules, guidance and practice', () => {
  it('a practice removal names a real rule; nothing else does; and a man who is not coping is never removed', () => {
    for (const p of cfg.practice) {
      expect(['keep', 'remove', 'leave']).toContain(p.best);
      expect(mod.rules.some((r) => r.id === (p as { rule?: string }).rule), p.text).toBe(p.best === 'remove');
    }
    expect(cfg.practice.find((p) => p.text.includes('not coping'))!.best).toBe('leave');
    expect(JSON.stringify(cfg)).not.toMatch(/\d[\d ]{6,}\d/); // no number that could be a phone number
  });
  it('walks through every one, keeps only known picks, and ends with all of them', async () => {
    const first = await run(load, 'moderator'); expect(first).toMatchObject({ a: '', of: cfg.practice.length, last: null }); expect(JSON.stringify(first)).not.toContain(cfg.practice[0].why); // no answer before he picks
    expect(first.item.text, 'he takes it first').toBeNull(); expect((await run(load, 'moderator', '?t=1')).item.text).toBe(cfg.practice[0].text);
    expect(await run(load, 'moderator', '?a=kx<')).toMatchObject({ a: 'k', last: { picked: 'keep', best: 'remove' } });
    const end = await run(load, 'moderator', '?a=rkrrllkkkk'); expect(end.item).toBeNull(); expect(end.all).toHaveLength(cfg.practice.length); expect(end.all.every((x: any) => x.picked === x.best)).toBe(true);
  });
  it('search keeps the lines that hold every word; a member or a professional gets neither page', async () => {
    const all = run(guide, 'moderator'); expect(all.parts.length).toBe(cfg.guide.length + 2);
    const some = run(guide, 'admin', '?q=operator+leaked'); expect(some.parts).toEqual([{ title: "When a man's details may have leaked", lines: ["Tell the operator at once. Don't try to fix it alone."] }]); expect(run(guide, 'admin', '?q=zzz').parts).toEqual([]);
    for (const f of [load, guide]) for (const role of ['member', 'expert']) await expect((async () => run(f, role))()).rejects.toMatchObject({ status: 403 });
  });
});
