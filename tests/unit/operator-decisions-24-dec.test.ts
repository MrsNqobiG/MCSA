import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** G60: the operator's decisions of 24 Dec 2026, as the pages say them. A page may not drift back to "not decided". */
const page = (r: string) => fs.readFileSync(`src/routes/${r}/+page.svelte`, 'utf8');
describe('G60: decided on 24 Dec 2026', () => {
  it.each([
    ['bookings/sessions', 'three free sessions a year for each man, if sponsors fund them'],
    ['bookings/session', 'you and the professional agree how to talk'],
    ['better-man/courses/awards', "once you've finished it. Voting opens once a year"],
    ['welcome/invite', 'Each code will work once'],
    ['avatar/do-over', 'three brothers must say yes within 7 days'],
    ['avatar/do-over/vote', 'three yes votes in 7 days'],
    ['grootman/become', 'Three months as an active member']
  ])('%s says "%s"', (r, words) => expect(page(r)).toContain(words));
  it('grootman, 25 Dec: one man vouches to apply, and two references are checked before he is matched', () => {
    const become = page('grootman/become'), admin = fs.readFileSync('config/admin-demo.v0.json', 'utf8');
    expect(become).toContain('one brother or staff member who vouches for you');
    expect(become).toContain('<li>Two references, which the coordinator checks before');
    expect(become).toContain('<li>The coordinator checks your two references.');
    expect(admin).toContain('one brother or staff member who vouches for him');
    expect(admin).toContain('you check two references');
  });
  it('partners: registered, checked by two founders, and none real yet', () => {
    expect(JSON.parse(fs.readFileSync('config/partners.v0.json', 'utf8')).copy.demoNote).toMatch(/No real partner is listed yet.*registered group that two of our founders have checked/);
  });
});
