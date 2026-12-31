// F498 (operator, 30 Dec 2026: "Keep them encrypted"): what waits on a phone is bound to one man, and only named pages may keep anything.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { tagOf } from '../../src/lib/private-wipe.js';
import { anotherMans, markOf } from '../../src/lib/server/as-guard';

const files = (fs.readdirSync('src', { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => /\.(svelte|ts|js)$/.test(f));
const read = (f: string) => fs.readFileSync(`src/${f}`, 'utf8');
describe('what waits on his phone', () => {
  it('the server makes the same mark as his phone, whatever the capitals', async () => {
    for (const h of ['Thabo_x', 'thabo_x', 'a-b-c']) expect(markOf(h)).toBe(await tagOf(h));
  });
  it("another man's is refused; his own, a request without a mark, and nobody signed in are not", () => {
    expect(anotherMans(markOf('one'), 'two')).toBe(true); expect(anotherMans('', 'two')).toBe(true);
    expect(anotherMans(markOf('One'), 'one')).toBe(false); expect(anotherMans(null, 'two')).toBe(false); expect(anotherMans(markOf('one'), undefined)).toBe(false);
  });
  it('the server asks before any page or address answers', () => {
    const h = read('hooks.server.ts'); expect(h.indexOf("anotherMans(event.request.headers.get('x-mcsa-as')")).toBeGreaterThan(0); expect(h.indexOf('anotherMans(event')).toBeLessThan(h.indexOf('await resolve(event'));
  });
  it('only these pages keep what he pressed; another one is added here on purpose, and never one that holds health information', () => {
    expect(files.filter((f) => /<Waiting[ >]/.test(read(f))).sort()).toEqual(['lib/look/StaffHuddle.svelte', 'routes/better-man/plans/cosign/choose/+page.svelte', 'routes/better-man/tasks/offer/+page.svelte', 'routes/events/on/[id]/+page.svelte', 'routes/grootman/check-in/[id]/+page.svelte', 'routes/grootman/task/[id]/+page.svelte', 'routes/majita/new-brothers/+page.svelte', 'routes/posts/[id]/+page.svelte', 'routes/privacy/details/+page.svelte', 'routes/privacy/research/[id]/+page.svelte', 'routes/welcome/card/+page.svelte']);
    expect(files.filter((f) => /keepJob\(/.test(read(f)) && f !== 'lib/jobs.ts')).toEqual(['lib/kept-react.ts', 'lib/look/Waiting.svelte']); // F514: a Respect or Solidarity, by the post's number only
  });
  it('an answer to a professional, and a yes to a study, are never kept (F500)', () => {
    expect(read('routes/better-man/tasks/offer/+page.svelte')).toMatch(/t\.from !== 'pro' && await waiting\?\.keep/);
    expect(read('routes/bookings/details/+page.svelte')).not.toMatch(/keep/); // his real name and area: never on the phone
    expect(read('routes/privacy/research/[id]/+page.svelte')).toMatch(/getAttribute\('value'\) === 'yes'\) return;/);
  });
  it('F501: a newer press about the same thing ends the one that waits, on every page that keeps choices (the huddle keeps words, each its own; the post page keeps two choices with one line)', () => {
    for (const f of files.filter((x) => /<Waiting[ >]/.test(read(x)) && x !== 'lib/look/StaffHuddle.svelte')) { const s = read(f), n = (re: RegExp) => (s.match(re) ?? []).length; expect(n(/waiting\?\.fresh\(/g), f).toBe(n(/waiting\?\.keep(Call)?\(/g)); }
  });
  it('nothing of it is ever logged', () => { for (const f of ['lib/jobs.ts', 'lib/look/Waiting.svelte', 'lib/server/as-guard.ts']) expect(read(f), f).not.toMatch(/console\.|log\./); });
});
