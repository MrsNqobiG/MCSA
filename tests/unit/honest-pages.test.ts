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
  it('every milestone on the profile page has a page of its own', () => {
    const ids = part2.n101.milestones.map((m) => m.id);
    const listed = JSON.stringify(profile.pf06).match(/"id":"[^"]+"/g)!.map((x) => x.slice(6, -1));
    expect(listed.length).toBeGreaterThan(0);
    expect(listed.filter((i) => !ids.includes(i))).toEqual([]);
  });
  it('a full note under the longest report label still fits the 300 characters the server keeps', () => {
    const longest = Math.max(...posts.n9.categories.map((c) => c.label.length));
    expect(longest + 2 + posts.maxNoteLength).toBeLessThanOrEqual(300);
  });
  it('no page claims a "last saved copy" while nothing is saved', () => {
    const files = [...walk('src/routes'), ...walk('config')].filter((f) => /\.(svelte|json)$/.test(f));
    expect(files.filter((f) => /showing the last saved/i.test(read(f)))).toEqual([]);
  });
  it('the two course end pages say nothing is recorded', () => {
    for (const p of ['complete', 'finished']) expect(read(`src/routes/better-man/courses/[id]/${p}/+page.svelte`)).toContain('Demo · nothing is recorded');
  });
  it('the webinars page says there is nothing to hear, watch or caption yet', () => {
    expect(onboarding.n5.audioDefaultNote).toMatch(/^There is no sound or video here yet\./);
    expect(onboarding.n5.mediaPendingNote).toMatch(/^No recording and no captions exist yet\./);
  });
  it('cheering for side B passes side B on', () => {
    expect(read('src/routes/challenges/join/+page.svelte')).toContain("(check.playSide ?? check.cheerSide) === 'b'");
  });
  it('a copy is known by its title, so it is left alone while another Plan has the same one', () => {
    const c = { backers: [], shares: [{ shareId: 's1', title: 'Walk', cosignedAt: null, tweak: null }] };
    expect(copiesOf({ title: 'Walk' }, [], c)).toEqual(['s1']);
    expect(copiesOf({ title: 'Walk' }, [{ title: 'Walk' }], c)).toEqual([]);
    expect(copiesOf({ title: 'Read' }, [], c)).toEqual([]);
  });
});
