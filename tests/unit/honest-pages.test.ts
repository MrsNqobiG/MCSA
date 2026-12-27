// G70: small rules from the full review of 24 Dec 2026 that a file check can hold. The behaviour is in tests/e2e/honest-pages.spec.ts.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import part2 from '../../config/onboarding-part2.v0.json';
import profile from '../../config/profile-settings.v0.json';
import onboarding from '../../config/onboarding.v0.json';
import posts from '../../config/posts-rally-wins.v0.json';
import { copiesOf } from '../../src/lib/shares-client';

const read = (f: string) => fs.readFileSync(f, 'utf8');
const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));

describe('G70', () => {
  // F122: on this branch the milestones are real (F3): the server decides which he reached. So the rule is: every one the
  // server can give has a card, and the list links to that card by the same id.
  it('every milestone the server can give has a page of its own', () => {
    const ids = part2.n101.milestones.map((m) => m.id);
    const given = [...read('src/lib/server/progress.ts').matchAll(/SELECT '([a-z-]+)', \(SELECT min\(/g)].map((m) => m[1]);
    expect(given.length).toBeGreaterThan(3);
    expect(given.filter((i) => !ids.includes(i))).toEqual([]);
    expect(read('src/routes/profile/milestones/+page.svelte')).toContain('href="/milestones/{m.id}"');
    expect(JSON.stringify(profile.pf06)).not.toMatch(/demoMilestones/);
  });
  it('a full note under the longest report label still fits the 300 characters the server keeps', () => {
    const longest = Math.max(...posts.n9.categories.map((c) => c.label.length));
    expect(longest + 2 + posts.maxNoteLength).toBeLessThanOrEqual(300);
  });
  it('no page claims a "last saved copy" while nothing is saved', () => {
    const files = [...walk('src/routes'), ...walk('config')].filter((f) => /\.(svelte|json)$/.test(f));
    expect(files.filter((f) => /showing the last saved/i.test(read(f)))).toEqual([]);
  });
  // F122: on this branch a finished lesson IS recorded, on his phone (F-series courses-store). So neither page may say "demo",
  // and both must read or write that record.
  it('the two course end pages record the lesson for real, and do not call themselves a demo', () => {
    for (const p of ['complete', 'finished']) {
      const page = read(`src/routes/better-man/courses/[id]/${p}/+page.svelte`);
      expect(page).toMatch(/markDone|loadDone/);
      expect(page).not.toMatch(/Demo · nothing is recorded/);
    }
  });
  it('the webinars page says there is nothing to hear, watch or caption yet', () => {
    expect(onboarding.n5.audioDefaultNote).toMatch(/^There is no sound or video here yet\./);
    expect(onboarding.n5.mediaPendingNote).toMatch(/^No recording and no captions exist yet\./);
  });
  // F122: /challenges/join is not on this branch (F9 replaced the demo challenge pages), so the side-B check has no page to read.
  it('the demo challenge join page is not here', () => {
    expect(fs.existsSync('src/routes/challenges/join/+page.svelte')).toBe(false);
  });
  it('a copy is known by its title, so it is left alone while another Plan has the same one', () => {
    const c = { backers: [], shares: [{ shareId: 's1', title: 'Walk', titleLost: false, cosignedAt: null, tweak: null, tweakLost: false }] };
    expect(copiesOf({ title: 'Walk' }, [], c)).toEqual(['s1']);
    expect(copiesOf({ title: 'Walk' }, [{ title: 'Walk' }], c)).toEqual([]);
    expect(copiesOf({ title: 'Read' }, [], c)).toEqual([]);
  });
});
