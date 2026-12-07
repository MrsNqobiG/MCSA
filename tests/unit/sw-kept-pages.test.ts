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
    expect(sw).toContain('PRECACHED_PAGES.map((page) => shell.add(page))');
    expect(sw).toContain('KEPT_PAGE.test(url.pathname)');
  });
  it('never a near-miss address', () => {
    for (const p of ['/tools/', '/access/', '/tools/Box', '/tools/box1', '/firesides/', '/journal/', '/journal/1', '/journalx', '/goals/', '/goals/1']) expect(KEPT.test(p), p).toBe(false);
  });
  it('L436: no kept page has a load that reads who he is (the kept copy is fetched with his cookie)', () => {
    // the defect class of L436: /goals rendered his shared words because its load read locals.session. Every kept route
    // ('/', the precached pages, and the /tools/[id] pattern) must have no server/universal load that reads the session,
    // his cookies or his parent layout data. Form actions may (they never render into a kept GET).
    const dirs = ['src/routes', ...precached.map((p) => 'src/routes' + p), 'src/routes/tools/[id]'];
    const loads: string[] = [];
    for (const d of dirs) {
      for (const f of ['+page.server.ts', '+page.ts', '+layout.server.ts', '+layout.ts']) {
        const file = `${d}/${f}`;
        if (!fs.existsSync(file)) continue;
        const src = fs.readFileSync(file, 'utf8');
        const at = src.search(/export (const|async function|function) load\b/);
        if (at < 0) continue;
        const rest = src.slice(at + 1);
        const end = rest.search(/\nexport /);
        const load = end < 0 ? rest : rest.slice(0, end);
        loads.push(file);
        expect(load, file).not.toMatch(/locals|cookies|parent\(|request\.headers/);
      }
    }
    for (const d of dirs) expect(fs.existsSync(`${d}/+layout.server.ts`), `${d}/+layout.server.ts must not exist under a kept page`).toBe(false);
    expect(loads).toContain('src/routes/goals/+page.server.ts'); // the check really reads the file that leaked
  });
  it('every precached page is also a kept page', () => {
    for (const p of precached) expect(KEPT.test(p)).toBe(true);
  });
});
