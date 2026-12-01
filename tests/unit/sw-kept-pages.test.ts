// L414 — the pages the service worker keeps for a cold open with no signal hold no personal data, and never include a
// staff, sign-in, recovery, MFA, verification or API page (L164; the operator's 10 Nov answer on sign-in and recovery).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const sw = fs.readFileSync('src/service-worker.ts', 'utf8');
const src = sw.match(/const KEPT_PAGE = \/(.+)\/;/)?.[1];
const KEPT = new RegExp(src ?? 'x^');
const precached = JSON.parse((sw.match(/const PRECACHED_PAGES = (\[[^\]]*\]);/)?.[1] ?? '[]').replace(/'/g, '"')) as string[];

describe('kept pages', () => {
  it('the list exists in the worker', () => {
    expect(src).toBeTruthy();
    expect(precached).toEqual(['/access', '/tools', '/journal', '/goals']);
  });
  it('keeps the settings, the tools, the journal and goals pages (L430-L431: his records are in the phone\'s encrypted store, not the page)', () => {
    for (const p of ['/access', '/tools', '/tools/box', '/tools/sigh', '/journal', '/goals']) expect(KEPT.test(p), p).toBe(true);
  });
  it('never keeps a staff, sign-in, recovery, MFA, verify, API or help page (help has its own cache)', () => {
    for (const p of ['/expert', '/moderate', '/review', '/verify', '/mfa', '/mfa/enrol', '/signin', '/recover', '/firesides', '/api/firesides', '/api/me', '/help', '/directory', '/tools/box/x', '/accessx', '/firesides/x'])
      expect(KEPT.test(p), p).toBe(false);
  });
  it('the worker really uses both lists (install and fetch)', () => {
    expect(sw).toContain('PRECACHED_PAGES.map((page) => keep(shell, page))'); // L909m: keep() = timed fetch + put
    expect(sw).toContain('KEPT_PAGE.test(url.pathname)');
  });
  it('never a near-miss address', () => {
    for (const p of ['/tools/', '/access/', '/tools/Box', '/tools/box1', '/firesides/', '/journal/', '/journal/1', '/journalx', '/goals/', '/goals/1']) expect(KEPT.test(p), p).toBe(false);
  });
  it('every precached page is also a kept page', () => {
    for (const p of precached) expect(KEPT.test(p)).toBe(true);
  });
});
