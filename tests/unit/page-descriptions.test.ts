import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import lighthouse from '../../lighthouserc.cjs';
import unlighthouse from '../../unlighthouse.config.mjs';

/**
 * L775 — each page anyone can open says in one line what it is, for search engines and shared links. No page had one, and
 * Lighthouse marked every one of them down for it. The pages are the ones the Lighthouse tools are told to open, plus the
 * other public help and about pages. A private page is not listed: it is not for search engines. The help card (/help) is not
 * listed either: its bytes are pinned, and any change to it is its own reviewed step (crisis-card-pin.test.ts).
 */
// L1010: and the pages that tell a signed-out man something useful. Left out on purpose: pages that only ask him to sign in,
// staff pages and demo pages
const readable = [
  '/better-man', '/better-man/welcome', '/better-man/challenges', '/better-man/downloads', '/better-man/journal/privacy',
  '/better-man/lookback', '/better-man/man-power/terms', '/better-man/plans', '/better-man/plans/new',
  '/better-man/plans/from-lesson', '/better-man/pros', '/better-man/tools', '/better-man/tools/is-this-normal',
  '/challenges/scoring', '/challenges/walkthrough', '/crews', '/crews/charter', '/crews/first', '/profile/man-power/how',
  '/recover/cant-get-in', '/settings/about', '/settings/language', '/settings/phone-mode', '/settings/shared-phone',
  '/settings/backup', '/welcome/access', '/welcome/age', '/welcome/install', '/welcome/no-signal', '/welcome/ready',
  '/welcome/someone-else', '/welcome/under-18'
];
const measured = [...unlighthouse.urls, ...lighthouse.ci.collect.url.map((u: string) => new URL(u).pathname)];
const pages = [...new Set([...measured, '/worried', '/for-family', '/help/numbers', '/help/someone-else', '/welcome/about', ...readable])].filter((p) => p !== '/help');
const source = (p: string) => `src/routes${p === '/' ? '' : p}/+page.svelte`;
const lines = (p: string) => [...fs.readFileSync(source(p), 'utf8').matchAll(/<meta name="description" content="([^"]*)"/g)].map((m) => m[1]);

describe('page descriptions', () => {
  it.each(pages)('%s has one, of a length a search result can show', (p) => {
    const found = lines(p);
    expect(found).toHaveLength(1);
    expect(found[0].length).toBeGreaterThanOrEqual(50);
    expect(found[0].length).toBeLessThanOrEqual(160);
    expect(found[0]).not.toMatch(/\{|⟦|\d{3}/); // fixed words only: nothing of his, no marker, no phone number
  });
  it('no two pages share one', () => {
    const all = pages.flatMap(lines);
    expect(new Set(all).size).toBe(pages.length);
  });
});
