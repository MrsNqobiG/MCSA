import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import cfg from '../../config/pro-practice.v0.json';
import triage from '../../config/triage.v0.json';
import { RETURNED_LINE } from '../../src/lib/server/triage';
import { load } from '../../src/routes/expert/practice/+page.server';

/** F250 (PR-19) — a made-up shift: true to the real queue's times and words, for a verified professional only, and nothing kept. */
const run = (q = '', role = 'expert', expertStatus = 'verified') => (load as (e: object) => any)({ locals: { session: { accountId: 'x', role, mfaEnrolled: true, mfaVerified: true, expertStatus } }, url: new URL(`https://x.invalid/${q}`) });
const best = cfg.steps.map((s) => s.best[0]).join('');
describe('the professionals’ practice shift', () => {
  it('every step has a best pick that exists, nothing is left unfilled, and no number could be a phone number', () => {
    for (const s of cfg.steps) { expect(s.best.length).toBeGreaterThan(0); for (const b of s.best) expect(s.picks[b]).toBeTruthy(); }
    let a = ''; const seen = [JSON.stringify(run())]; for (const c of best) { a += c; seen.push(JSON.stringify(run(`?a=${a}`))); }
    expect(seen.join()).not.toMatch(/[{]\w+[}]|undefined|\d[\d ]{6,}\d/);
  });
  it('says the times and the words the real queue uses', () => {
    const end = JSON.stringify(run(`?a=${best}`).all); expect(end).toContain(`${triage.claimLeaseSeconds / 60} minutes`); expect(end).toContain(`${triage.tier1TimeoutSeconds / 60} minutes`);
    expect(run(`?a=${best.slice(0, -1)}`).step.scene.join()).toContain(RETURNED_LINE);
    const real = readFileSync('src/routes/expert/+page.svelte', 'utf8'); for (const b of ['First contact made', 'Still with him']) { expect(real).toContain(`>${b}</button>`); expect(JSON.stringify(cfg)).toContain(`“${b}”`); }
    expect(readFileSync('src/routes/expert/+page.server.ts', 'utf8')).toContain('ORDER BY severity_tier NULLS LAST, created_at, id'); // the order the first step shows
  });
  it('no answer before he picks; a pick that is not there stops the walk; the end has them all', () => {
    expect(JSON.stringify(run())).not.toContain(cfg.steps[0].why.slice(0, 20)); expect(run()).toMatchObject({ a: '', last: null });
    expect(run('?a=19<0')).toMatchObject({ a: '1', last: { same: false, best: [cfg.steps[0].picks[0]] } });
    const end = run(`?a=${best}77`); expect(end.step).toBeNull(); expect(end.all).toHaveLength(cfg.steps.length); expect(end.all.every((x: any) => x.same)).toBe(true);
  });
  it('a member, a moderator and a professional who is not checked yet are kept out', () => { for (const r of ['member', 'moderator']) expect(() => run('', r)).toThrow(); expect(() => run('', 'expert', 'pending')).toThrow(); });
});
