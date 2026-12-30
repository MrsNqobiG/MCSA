// F388: a page any man can open belongs on the list the public checks use (help in three taps, signed out, no signal). On the staff list
// it is only ever opened signed in as staff, and those checks never see it.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const file = readFileSync('tests/e2e/targets.ts', 'utf8');
const list = (name: string) => { const at = file.indexOf(`export const ${name}: Target[]`); return [...file.slice(at, file.indexOf('\n];', at)).matchAll(/name: '((?:[^'\\]|\\.)*)', url: '([^']*)'[^\n]*group: '(\w+)'/g)].map((m) => ({ name: m[1], url: m[2], group: m[3] })); };
describe('the lists of pages to check', () => {
  it('a public page is never on a staff list, and each moderator page is on the moderators\' own', () => {
    const staff = [...list('STAFF_TARGETS'), ...list('MODERATOR_TARGETS'), ...list('ADMIN_TARGETS')];
    expect(staff.length).toBeGreaterThan(80); expect(list('TARGETS').length).toBeGreaterThan(80);
    expect(staff.filter((t) => t.group === 'native').map((t) => t.name)).toEqual([]);
    expect(list('STAFF_TARGETS').filter((t) => t.url.startsWith('/moderate')).map((t) => t.name)).toEqual([]);
  });
});
