import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert } from './targets';

/** F340 (N45): he opens and closes hours of his week, and a man can only ask for what is open. Real screens, the saved result checked. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
const LONG: Record<string, string> = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };

test('he closes an hour, then his whole week, and the man sees it on the real booking screen; opened again, he can ask', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin };
  const ec = await browser.newContext(VP), mc = await browser.newContext(VP);
  try {
    const e = await ec.newPage(), expert = await signInAsSyntheticExpert(e);
    test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'hr_' + Math.random().toString(36).slice(2, 10);
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    expect((await mc.request.get('/expert/hours')).status(), "not a member's page").toBe(403);
    const days = async () => (await (await mc.request.get(`/api/experts/${expert}/availability`)).json()).days as { dow: string; d: string; times: { time: string; off: boolean }[] }[];
    const d = (await days())[2], box = (t: string) => e.getByRole('checkbox', { name: `${LONG[d.dow]} ${t}` });
    expect(d.times.every((t) => !t.off)).toBe(true);

    await e.goto('/expert/bookings'); await e.getByRole('link', { name: 'Your hours: when men can ask for a session' }).click();
    await expect(e.getByRole('heading', { name: 'Your hours' })).toBeVisible(); await clean(e);
    await box('10:00').uncheck(); await e.getByRole('button', { name: 'Save' }).click();
    await expect(e.getByRole('status')).toContainText('Saved.'); await e.reload(); await expect(box('10:00')).not.toBeChecked(); await expect(box('12:00')).toBeChecked();
    expect((await days())[2].times.filter((t) => t.off).map((t) => t.time)).toEqual(['10:00']);
    const ask = (time: string) => mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: expert, mode: 'Text', day: d.dow, time } });
    expect((await (await ask('10:00')).json()).reason).toBe('not_open');

    for (const c of await e.getByRole('checkbox').all()) await c.uncheck();
    await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('no man can ask you for a session'); await clean(e);
    const m = await mc.newPage(); await m.goto('/?screen=experts'); await m.getByText(String(expert), { exact: true }).first().click();
    await m.getByRole('button', { name: /book/i }).first().click();
    await expect(m.getByRole('status').filter({ hasText: 'no open time in the next five days' })).toBeVisible(); await clean(m);

    await e.reload(); for (const c of await e.getByRole('checkbox').all()) await c.check();
    await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('New sessions follow this');
    expect((await ask('10:00')).ok()).toBe(true);
  } finally { await ec.close(); await mc.close(); }
});
