import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { OUT, ORIGIN, caption, creds, keep, recorder, startServer, stopServer, tour } from './rec';
import { MEN } from '../../tools/demo-start.mjs';

const index = JSON.parse(fs.readFileSync(new URL('../../docs/extracted/screen-index.json', import.meta.url), 'utf8')) as {
  panelIndex: [string, string, string][];
};

/**
 * L430 (b) — every one of the 40 screens in docs/plan/screen-inventory-2026-11-09.md, one video each, phone-sized, opened
 * by its deep link while signed in as a seeded synthetic man (so real rows show where the screen is real). The real/demo
 * label is the app's own: the DEMO DATA chip is read from the page and written to screens.json beside the videos; the
 * recording adds no label of its own. A21 (DM locked) is opened by a NEW man, for whom the server keeps DMs locked.
 */
const ROWS = (index.panelIndex as [string, string, string][]).map(([code, id, title]) => ({ code, id, title }));
const ALL = [...ROWS, { code: 'A21', id: 'dms', title: 'DM locked' }]; // the 40th: markup-only, the dmUnlocked=false variant of A19
const query = (s: { code: string; id: string }) =>
  s.code === 'A9' ? '?screen=home&overlay=checkin' : s.code === 'A6' ? '?screen=home&overlay=sticker' : `?screen=${s.id}`;

const manifest: Array<Record<string, unknown>> = [];
let manState = '', newState = '';

test.describe.configure({ mode: 'serial' });
test.beforeAll(async ({ browser }) => {
  await startServer();
  const make = async (fn: (p: import('@playwright/test').Page) => Promise<void>) => {
    const c = await browser.newContext({ baseURL: ORIGIN });
    const p = await c.newPage();
    await fn(p);
    const s = await c.storageState();
    await c.close();
    return JSON.stringify(s);
  };
  manState = await make(async (p) => {
    await p.goto('/signin');
    await p.fill('input[name="handle"]', MEN.A);
    await p.fill('input[name="passphrase"]', creds()[MEN.A]);
    await Promise.all([p.waitForEvent('load'), p.locator('form button').first().click()]);
    expect((await (await p.request.get('/api/me')).json()).signedIn).toBe(true);
  });
  newState = await make(async (p) => {
    await p.goto('/help');
    const h = 'ev_new_' + Math.random().toString(36).slice(2, 8);
    const st = await p.evaluate(async (handle) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, h);
    expect(st).toBe(200);
  });
});
test.afterAll(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, 'screens.json'), JSON.stringify(manifest, null, 2));
  await stopServer();
});

for (const s of ALL) {
  test(`screen ${s.code} ${s.title}`, async ({ browser }) => {
    const name = `screen-${s.code}-${s.id}${s.code === 'A21' ? '-locked' : ''}`;
    const rec = await recorder(browser, name, 'phone', `MCSA evidence · ${s.code} ${s.title} · test server, synthetic data · the DEMO DATA chip is the app's own label`);
    await rec.ctx.addCookies(JSON.parse(s.code === 'A21' ? newState : manState).cookies);
    const page = rec.page;
    await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/' + query(s))]);
    const label = s.code === 'A21' ? 'A21 DM locked' : null;
    const block = label ? page.locator(`[data-screen-label="${label}"]`) : page.locator(`[data-screen-label^="${s.code} "]`);
    await expect(block.first()).toBeVisible({ timeout: 15_000 });
    await tour(page);
    const chip = await page.locator('.demo-chip').isVisible();
    const shownLabel = await block.first().getAttribute('data-screen-label');
    manifest.push({ code: s.code, screen: s.id, title: s.title, label: shownLabel, url: '/' + query(s), signedInAs: s.code === 'A21' ? 'a new synthetic member' : MEN.A, appShowsDemoDataChip: chip, video: `videos/${name}.webm` });
    await caption(page, `MCSA evidence · ${s.code} · the app ${chip ? 'shows its DEMO DATA chip on this screen' : 'shows no DEMO DATA chip on this screen'}`);
    await page.waitForTimeout(1200);
    await keep(rec);
  });
}
