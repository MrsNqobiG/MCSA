import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import cfg from '../../config/demo-paths.v0.json';

/** F244 (AD-16): a demo path never sends the presenter to a page that isn't there. */
describe('the demo paths', () => {
  it.each(Object.entries(cfg.paths))('%s: every step opens a real page', (_, p) => {
    for (const s of p.steps.filter((x) => x.open)) { const at = new URL(s.open, 'https://x').pathname.replace(/\/$/, ''); expect(existsSync(`src/routes${at}/+page.svelte`) || existsSync(`src/routes${at}/+server.ts`), s.open).toBe(true); }
  });
  it('a path for men never opens a staff page', () => {
    for (const p of Object.values(cfg.paths)) if (['', 'member', 'grootman'].includes(p.as)) for (const s of p.steps) expect(s.open, p.name).not.toMatch(/^\/(staff|admin|moderate|expert|review|verify)/);
  });
  it('one path for each role, the help path and a run that fails; about 5 steps each', () => {
    expect(Object.keys(cfg.paths).sort()).toEqual(['admin', 'expert', 'failure', 'grootman', 'help', 'member', 'moderator']); for (const p of Object.values(cfg.paths)) expect(p.steps.length).toBeLessThanOrEqual(5);
  });
});
