import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, signInAsDemoModerator } from './targets';

/** F346 (N49): he types his name, a moderator checks it, a man sees name, council and number; taken back, only his handle is left. 320 px, synthetic. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('his name: typed, checked by a person, seen by a man, taken back; and "a man" only if he says so', async ({ browser, baseURL }) => {
  test.setTimeout(150_000); const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: baseURL! }, cs = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [e, mod, m] = await Promise.all(cs.map((c) => c.newPage()));
  try {
    const handle = String(await signInAsSyntheticExpert(e)), okMod = await signInAsDemoModerator(mod); test.skip(handle === 'null' || !okMod, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const name = 'Synthetic ' + handle.replace(/[^a-z]/gi, '').slice(-8), send = e.getByRole('button', { name: /^Send it/ }), card = m.locator('[data-action="ex.open"]').filter({ hasText: handle });
    await e.goto('/expert/profile'); await e.getByRole('link', { name: 'Your name and council' }).click(); await expect(e.locator('[data-state="none"]')).toContainText(handle); await clean(e);
    const tick = e.getByRole('checkbox', { name: 'Men may see my name, my council and my registration number' }), box = e.getByLabel("Your name, as on the council's list");
    await box.fill('Dr 12345'); await e.getByRole('radio', { name: /^HPCSA/ }).check(); await tick.check(); await send.click(); await expect(e.getByRole('alert')).toContainText('Nothing was saved.'); await expect(box).toHaveValue('Dr 12345'); await expect(e.getByRole('radio', { name: /^HPCSA/ })).toBeChecked();
    await box.fill(name); await tick.check(); await send.click(); await expect(e.locator('[data-state="waiting"]')).toBeVisible(); await clean(e);
    await m.goto('/?screen=experts'); await expect(card).toBeVisible(); await expect(card).not.toContainText(name);
    await mod.goto('/verify'); await mod.getByRole('link', { name: /real name\. Check it$/ }).click(); const row = mod.locator(`[data-name-of="${handle}"]`); await expect(row).toContainText(name); await expect(row.getByRole('link').first()).toBeVisible(); await clean(mod);
    await row.getByRole('button', { name: /^It matches/ }).click(); await expect(mod.getByRole('status')).toContainText('Men see this name'); await expect(row).toHaveCount(0);
    expect((await m.request.get('/api/experts')).headers()['cache-control'], 'F369: a phone that keeps the list would go on showing a name that was taken back').toBe('no-store');
    await m.reload(); await expect(card).toContainText(name); await expect(card).toContainText('HPCSA'); await expect(card).toContainText(`here as ${handle}`); await clean(m); await card.click(); await expect(m.locator('[data-host="number"]')).toContainText('HPCSA number'); await clean(m);
    await m.getByRole('button', { name: 'Book a session' }).click(); await expect(m.getByRole('heading', { name: `Book with ${name}` })).toBeVisible();
    await m.goto('/?screen=experts'); const man = m.getByRole('checkbox', { name: 'I would rather talk to a man' }); await man.check(); await expect(card).toHaveCount(0);
    await e.reload(); await e.getByRole('checkbox', { name: /^I am a man/ }).check(); await e.getByRole('button', { name: 'Save' }).click(); await expect(e.getByRole('status')).toContainText('Saved.'); await expect(e.getByRole('checkbox', { name: /^I am a man/ })).toBeChecked();
    await m.reload(); await man.check(); await expect(card).toBeVisible(); await clean(m);
    await e.getByRole('button', { name: 'Take my name back' }).click(); await expect(e.getByRole('status')).toContainText('Taken back.'); await m.reload(); await expect(card).toBeVisible(); await expect(card).not.toContainText(name);
  } finally { await Promise.all(cs.map((c) => c.close())); }
});
