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
    expect(precached).toEqual(['/access', '/tools', '/journal', '/safety-plan', '/goals', '/better-man', '/better-man/plans', '/better-man/plans/new', '/better-man/lookback', '/better-man/challenges', '/better-man/tools', '/messages', '/welcome/story', '/welcome/about', '/welcome/someone-else', '/welcome/under-18', '/safety/block', '/safety/mute', '/settings/blocked', '/settings/blocked/unblock', '/posts/report', '/settings/contact', '/settings/waiting', '/settings/kept', '/settings/phone-mode', '/settings/phone-mode/mix', '/settings/low-battery', '/majita/week/check-ins', '/settings/download-data', '/settings/dead-zone', '/help/write']);
  });
  it('keeps the settings, the tools, the journal and goals pages (L430-L431: his records are in the phone\'s encrypted store, not the page)', () => {
    for (const p of ['/access', '/tools', '/tools/box', '/tools/sigh', '/journal', '/goals']) expect(KEPT.test(p), p).toBe(true);
  });
  it('F16: keeps the four general Better Man pages, never one tool, challenge, course or Plan', () => {
    for (const p of ['/better-man', '/better-man/lookback', '/better-man/challenges', '/better-man/tools', '/messages', '/better-man/plans', '/better-man/plans/new']) expect(KEPT.test(p), p).toBe(true); // F54: the two Plans pages that hold nothing of his
    for (const p of ['/better-man/tools/anger-cool-down', '/better-man/tools/patterns', '/better-man/challenges/ch-walk', '/better-man/plans/1', '/better-man/plans/done', '/better-man/plans/cosign/choose', '/better-man/courses', '/better-man/brothers-fund', '/messages/ask', '/messages/requests/x', '/messages/notices']) expect(KEPT.test(p), p).toBe(false);
  });
  it('F30: keeps the empty block, mute, blocked list and report pages, so they open with no signal', () => {
    for (const p of ['/safety/block', '/safety/mute', '/settings/blocked', '/settings/blocked/unblock', '/posts/report', '/settings/contact', '/settings/waiting', '/settings/kept', '/settings/phone-mode', '/settings/phone-mode/mix', '/settings/low-battery', '/majita/week/check-ins', '/settings/download-data', '/settings/dead-zone']) expect(KEPT.test(p), p).toBe(true);
    for (const p of ['/safety', '/safety/other', '/settings', '/settings/messages', '/posts', '/posts/report/x']) expect(KEPT.test(p), p).toBe(false);
  });
  it('never keeps a staff, sign-in, recovery, MFA, verify, API or help page (help has its own cache)', () => {
    for (const p of ['/expert', '/moderate', '/review', '/verify', '/mfa', '/mfa/enrol', '/signin', '/recover', '/firesides', '/api/firesides', '/api/me', '/help', '/directory', '/tools/box/x', '/accessx', '/firesides/x'])
      expect(KEPT.test(p), p).toBe(false);
  });
  it('the worker really uses both lists (install and fetch)', () => {
    expect(sw).toContain('PRECACHED_PAGES.map((page) => shell.add(page))');
    expect(sw).toContain('KEPT_PAGE.test(url.pathname)');
  });
  it('never a near-miss address', () => {
    for (const p of ['/tools/', '/access/', '/tools/Box', '/tools/box1', '/firesides/', '/journal/', '/journal/1', '/journalx', '/goals/', '/goals/1']) expect(KEPT.test(p), p).toBe(false);
  });
  it('every precached page is also a kept page', () => {
    for (const p of precached) expect(KEPT.test(p)).toBe(true);
  });
});
