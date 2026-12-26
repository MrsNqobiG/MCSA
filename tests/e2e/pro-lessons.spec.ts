import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticAdmin, signInAsSyntheticExpert } from './targets';

/** F245 (PR-36, N120, PR-37, AD-10) — one professional writes, another sends it back and then says yes, an admin publishes, and a man signed out reads it and starts a Plan. 320 px. */
test('a lesson goes all the way to a man, and comes off when its author takes it back', async ({ page: author, browser, baseURL }) => {
  test.setTimeout(240_000); const fresh = async () => { const c = await browser.newContext({ ignoreHTTPSErrors: true, baseURL }); return c.newPage(); }, [second, boss, man] = [await fresh(), await fresh(), await fresh()];
  for (const p of [author, second, boss, man]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  const me = await signInAsSyntheticExpert(author), him = me && (await signInAsSyntheticExpert(second)); test.skip(!me || !him || !(await signInAsSyntheticAdmin(boss)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => { expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  const name = 'Listen first ' + Math.random().toString(36).slice(2, 7).replace(/\d/g, (d) => 'ghijklmnop'[Number(d)]), told = (p: Page) => p.getByRole('status'), box = (p: Page, field: string) => p.locator(`[name="${field}"]`).first();

  await author.goto('/expert/profile'); await author.getByRole('link', { name: 'My lessons' }).click(); await box(author, 'title').fill(name); await author.getByRole('button', { name: 'Start a lesson' }).click(); await expect(author.getByRole('heading', { level: 1 })).toHaveText(name);
  await box(author, 'body').fill('Find me on WhatsApp.'); await author.getByRole('button', { name: 'Save the draft' }).click(); await expect(author.getByRole('alert')).toContainText('Leave out phone numbers'); await expect(box(author, 'body')).toHaveValue('Find me on WhatsApp.');
  await box(author, 'body').fill('Listen a little longer than feels natural.\n\nThen ask what he needs.'); await box(author, 'goal').fill('Listen for five minutes, twice this week'); await author.getByRole('button', { name: 'Save the draft' }).click(); await expect(told(author)).toContainText('Saved. Only you see it.');
  await clean(author); const sign = async () => { await author.getByRole('checkbox', { name: /I sign it with my name here/ }).check(); await author.getByRole('button', { name: 'Sign and send' }).click(); };
  await sign(); await expect(author.getByRole('alert')).toContainText('Say where this comes from'); await box(author, 'sources').fill('A made-up study for this test, 2020'); await sign(); await expect(told(author)).toContainText('Signed and sent');

  await second.goto('/expert/lessons'); await second.getByRole('link', { name }).click(); await expect(second.locator('main')).toContainText('Written by ' + me); await clean(second); const link = second.url();
  await second.getByRole('button', { name: 'Send back with the note' }).click(); await expect(second.getByRole('alert')).toContainText('Write what must change'); await box(second, 'note').fill('Say why it helps.'); await second.getByRole('button', { name: 'Send back with the note' }).click(); await expect(told(second)).toContainText('Sent back');
  await author.goto(link); await expect(author.locator('main')).toContainText('Say why it helps.'); await box(author, 'body').fill('Listening helps because he feels heard.\n\nThen ask what he needs.'); await sign(); await expect(told(author)).toContainText('Signed and sent');
  await second.goto(link); await second.getByRole('button', { name: 'Approve' }).click(); await expect(told(second)).toContainText('Your yes is saved'); expect((await man.request.get(link.replace('/expert/', '/better-man/'))).status()).toBe(404);

  await boss.goto('/admin'); await boss.getByRole('region', { name: 'Waiting for you' }).getByRole('link', { name: /^Lessons to publish/ }).click(); await clean(boss); await boss.getByRole('link', { name }).click(); await expect(boss.locator('main')).toContainText('Listening helps because he feels heard.');
  await boss.getByRole('button', { name: 'Publish' }).click(); await expect(told(boss)).toContainText('Published');
  await man.goto('/better-man/courses'); await man.getByRole('link', { name: 'Lessons by professionals and partners' }).click(); await expect(man.getByRole('heading', { level: 1 })).toHaveText('Lessons'); await clean(man); await man.getByRole('link', { name: new RegExp(name) }).click();
  await expect(man.getByRole('heading', { level: 1 })).toHaveText(name); await expect(man.locator('main')).toContainText('A made-up study for this test, 2020'); await expect(man.locator('main')).not.toContainText(him as string); await clean(man);
  await man.evaluate(() => { document.documentElement.dataset.theme = 'dark'; document.documentElement.style.setProperty('--access-text', '2'); }); await clean(man); const lesson = man.url();
  await man.getByRole('button', { name: 'Listen for five minutes, twice this week' }).click(); await expect(man.getByLabel('Your goal, in your own words')).toHaveValue('Listen for five minutes, twice this week');

  await author.goto(link); await author.getByRole('button', { name: 'Take it off, to change it' }).click(); await expect(told(author)).toContainText('Men do not see it'); expect((await man.goto(lesson))!.status()).toBe(404);
  await author.getByRole('checkbox', { name: 'Yes, delete this lesson for good.' }).check(); await author.getByRole('button', { name: 'Delete this lesson' }).click(); await expect(told(author)).toContainText('The lesson is deleted'); await expect(author.getByRole('link', { name })).toHaveCount(0);
  for (const p of [second, boss, man]) await p.context().close();
});

/** F251 (CP-04) — an admin types in a partner's lesson, a professional says yes, the admin publishes; a man sees who it is from and that it is not a health professional. 320 px. */
test("a partner's lesson goes through a professional to a man, and an admin takes it off", async ({ page: boss, browser, baseURL }) => {
  test.setTimeout(150_000); const fresh = async () => (await browser.newContext({ ignoreHTTPSErrors: true, baseURL })).newPage(), [pro, man] = [await fresh(), await fresh()];
  for (const p of [boss, pro, man]) { await p.setViewportSize({ width: 320, height: 640 }); await p.emulateMedia({ reducedMotion: 'reduce' }); }
  test.skip(!(await signInAsSyntheticAdmin(boss)) || !(await signInAsSyntheticExpert(pro)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const clean = async (p: Page) => { expect((await new AxeBuilder({ page: p }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]); expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320); };
  const name = 'Coach your son ' + Math.random().toString(36).slice(2, 7).replace(/\d/g, (d) => 'ghijklmnop'[Number(d)]), told = (p: Page) => p.getByRole('status'), box = (p: Page, field: string) => p.locator(`[name="${field}"]`).first();

  await boss.goto('/admin/lessons'); await boss.getByRole('link', { name: "Add a partner's lesson" }).click(); await clean(boss); await box(boss, 'partner').fill('Find me on WhatsApp'); await box(boss, 'title').fill(name); await boss.getByRole('button', { name: 'Start the lesson' }).click();
  await expect(boss.getByRole('alert')).toContainText('Leave out phone numbers'); await expect(box(boss, 'title')).toHaveValue(name); await box(boss, 'partner').fill('Synthetic Gym'); await boss.getByRole('button', { name: 'Start the lesson' }).click();
  await box(boss, 'body').fill('Show up on Saturday.\n\nSay one good thing.'); await box(boss, 'sources').fill('A made-up coach'); await boss.getByRole('button', { name: 'Send it to a professional' }).click(); await expect(boss.getByRole('alert')).toContainText('say the partner agreed'); await expect(box(boss, 'body')).toHaveValue('Show up on Saturday.\n\nSay one good thing.'); await clean(boss);
  await boss.getByRole('checkbox', { name: /^Synthetic Gym said we may use this/ }).check(); await boss.getByRole('button', { name: 'Send it to a professional' }).click(); await expect(told(boss)).toContainText('A professional looks at it next'); const at = boss.url();

  await pro.goto('/expert/lessons'); await pro.getByRole('link', { name }).click(); await expect(pro.locator('main')).toContainText('From Synthetic Gym, a community partner and not a health professional'); await clean(pro); await pro.getByRole('button', { name: 'Approve' }).click(); await expect(told(pro)).toContainText('Your yes is saved');
  await boss.goto('/admin/lessons'); await boss.getByRole('link', { name, exact: true }).click(); await clean(boss); await boss.getByRole('button', { name: 'Publish' }).click(); await expect(told(boss)).toContainText('Published'); await clean(boss);
  await man.goto('/better-man/lessons'); const row = man.getByRole('link', { name: new RegExp(name) }); await expect(row).toContainText('Not a health professional'); await row.click(); await expect(man.locator('main')).toContainText('From Synthetic Gym, a community partner. Not a health professional.'); await clean(man);
  await man.goto('/partners'); const gym = man.locator('.rows li', { hasText: 'Synthetic Gym' }); await expect(gym).toContainText('Not a health professional'); await clean(man); await gym.getByRole('link', { name }).click(); await expect(man.getByRole('heading', { level: 1 })).toHaveText(name); const read = man.url(); // N121, N122 (F253)
  expect((await man.request.post('/api/auth/signup', { headers: { origin: baseURL! }, data: { handle: 'pr_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
  await man.goto('/partners'); await gym.getByRole('link', { name: 'Report a concern about this partner: Synthetic Gym' }).click(); await expect(man.getByLabel('Tell us what happened')).toHaveValue('About the community partner Synthetic Gym: '); await expect(man.getByRole('radio', { name: 'A person' })).toBeChecked();
  await man.getByLabel('Tell us what happened').fill('About the community partner Synthetic Gym: a made-up concern ' + name); await man.getByRole('button', { name: 'Send', exact: true }).click(); await expect(man.getByRole('status').first()).toContainText('Sent. A person will read it'); await boss.goto('/admin/contact'); await expect(boss.locator('main')).toContainText('a made-up concern ' + name); await boss.goto('/admin/lessons'); await man.goto(read);
  await boss.getByRole('link', { name: 'Change or take off ' + name }).click(); expect(boss.url().split('?')[0]).toBe(at.split('?')[0]); await boss.getByRole('button', { name: 'Take it off, to change it' }).click(); await expect(told(boss)).toContainText('Men do not see it'); expect((await man.reload())!.status()).toBe(404);
  await boss.getByRole('checkbox', { name: 'Yes, delete this lesson for good.' }).check(); await boss.getByRole('button', { name: 'Delete this lesson' }).click(); await expect(told(boss)).toContainText('The lesson is deleted');
  for (const p of [pro, man]) await p.context().close();
});
