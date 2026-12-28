import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';

/**
 * F237: nine more places where a man writes in his own words and was shown no help when they sounded heavy. The plan journal does what
 * the ordinary journal does: the card once it is saved, on his phone only. Everywhere else (the brother's fund is in
 * brothers-fund.spec.ts): the usual offer beside the box, which never stops him sending and stays once his words are gone.
 * Synthetic words only.
 */
test.use({ viewport: { width: 320, height: 640 } });
const HEAVY = 'Synthetic. I want to kill myself.', HOME = 'Synthetic. She hits me.';
const offer = (page: Page) => page.getByRole('complementary', { name: 'Help is available' });
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function signup(page: Page) {
  test.skip(!(await (await page.request.get('/api/health')).json()).accounts || !process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/help');
  const handle = 'mo_' + randomBytes(4).toString('hex');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).status, handle)).toBe(200);
  return handle;
}
/** while he writes: nothing for ordinary words, the offer for heavy ones, and the button still works */
async function whileWriting(page: Page, label: string, send: string) {
  const box = page.getByLabel(label);
  await expect(async () => { await box.fill('For the braai.'); await expect(box).toHaveValue('For the braai.', { timeout: 500 }); }).toPass();
  await expect(offer(page)).toHaveCount(0);
  await box.fill(HEAVY);
  await expect(offer(page)).toContainText('You can still send them');
  await expect(offer(page).getByRole('link')).toHaveAttribute('href', '/help');
  await expect(page.getByRole('button', { name: send, exact: true })).toBeEnabled();
  await clean(page);
}
async function staysAfter(page: Page) {
  await expect(offer(page), 'it stays after his words went').toContainText('A real person is one tap away');
  await expect(offer(page)).not.toContainText('You can still');
  await clean(page);
  await offer(page).getByRole('link').click();
  await page.waitForURL((u) => u.pathname === '/help');
}

test('the plan journal: the help card after he saves, as in the journal; nothing leaves the phone', async ({ page }) => {
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`); });
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+\?started=1$/);
  await page.getByRole('link', { name: 'Open the guided journal' }).click();
  const save = page.getByRole('button', { name: 'Save', exact: true }), card = page.locator('aside[aria-labelledby="heavy-title"]');
  const write = async (box: string, words: string) => { await page.locator(box).fill(words); await save.click(); await expect(page.locator('ul.past')).toContainText(words); };
  await write('#gj-wish', 'feel fitter');
  await expect(card).toHaveCount(0);
  await write('#gj-gr', HEAVY); // any of the ten boxes counts, the last one too
  await expect(card).toContainText('Heavy day? Help is here.');
  await expect(card).toContainText('Nothing is sent, flagged or read by anyone.');
  await expect(card.getByRole('link', { name: 'Open the help card' })).toHaveAttribute('href', '/help');
  await expect(page.getByRole('status')).toHaveText('Saved on this phone. A help card is below.');
  await clean(page);
  await write('#gj-obstacle', HOME);
  await expect(card).toContainText('If things are hard at home');
  await write('#gj-next', 'add Saturday');
  await expect(card).toHaveCount(0); // it belongs to the entry he just saved
  await write('#gj-then', HEAVY);
  await card.getByRole('link').click();
  await page.waitForURL((u) => u.pathname === '/help');
  expect(sent.filter((s) => s.includes('Synthetic'))).toEqual([]);
});

test('asking for a Fireside', async ({ page }) => {
  await signup(page);
  await page.goto('/firesides/request');
  await whileWriting(page, 'What is this Fireside for?', 'Send request');
  await page.getByLabel('Fireside name').fill('Early risers ' + randomBytes(2).toString('hex'));
  await page.getByLabel(/language/i).selectOption('English');
  await page.getByRole('button', { name: 'Send request' }).click();
  await expect(page.locator('[data-request-status="pending"]')).toBeVisible();
  await staysAfter(page);
});

test('starting a crew', async ({ page }) => {
  await signup(page);
  await page.goto('/crews/start');
  await whileWriting(page, 'One more line for the charter (optional)', 'Send');
  await page.getByLabel('Crew name').fill('Crew ' + randomBytes(3).toString('hex'));
  for (const l of ['Money & hustle', 'Setswana', 'Sunday afternoons (16:00)']) await page.getByRole('button', { name: l, exact: true }).click();
  await page.getByRole('switch', { name: 'I agree to the charter' }).click();
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-sent', 'true');
  await staysAfter(page);
});

test('the note after a tool: not kept, and the offer goes with him to the next question', async ({ page }) => {
  await page.goto('/better-man/tools/box-breathing/after');
  const note = async (words: string) => {
    await expect(async () => { const yes = page.getByRole('button', { name: 'Yes', exact: true }); if (await yes.isVisible()) await yes.click({ timeout: 1000 }); /* the press may have worked while the next question was still coming */ await expect(page.locator('#q2')).toBeVisible({ timeout: 1000 }); }).toPass();
    await page.getByRole('button', { name: '3', exact: true }).click();
    await page.getByLabel('Your note').fill(words);
  };
  await note('Slower now.');
  await expect(offer(page)).toHaveCount(0);
  await page.getByLabel('Your note').fill(HEAVY);
  await expect(offer(page)).toContainText('A real person is one tap away');
  await clean(page);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('#q4')).toBeVisible();
  await staysAfter(page);
});

test('sharing how it went', async ({ page }) => {
  await signup(page);
  expect(await page.evaluate(async () => (await fetch('/api/rooms/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roomId: 'father' }) })).status)).toBe(200); // somewhere to share it
  await page.goto('/bookings/share');
  const box = page.getByLabel('Your words');
  await expect(box).not.toHaveValue('');
  await expect(offer(page)).toHaveCount(0);
  await box.fill(HEAVY);
  await expect(offer(page)).toContainText('You can still share them');
  await clean(page);
  await page.getByRole('radio', { name: /Fireside/ }).check();
  await page.locator('#share-to').selectOption('father');
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.locator('#share-done')).toBeVisible();
  await staysAfter(page);
});

test('a new Plan, and changing its step: kept on his phone, the offer beside the boxes and after', async ({ page }) => {
  await page.goto('/better-man/plans/new');
  await expect(page.getByRole('button', { name: 'Start' })).toBeEnabled();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When…').fill('before work');
  await page.getByLabel('I will…').fill('walk to the taxi rank');
  await expect(offer(page)).toHaveCount(0);
  await page.getByLabel('Your goal, in your own words').fill(HEAVY);
  await expect(offer(page)).toContainText('A real person is one tap away');
  await clean(page);
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Your Plan has started.')).toBeVisible();
  await expect(offer(page), 'it goes with him to the Plan').toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: HEAVY })).toBeVisible();
  await expect(offer(page), 'nothing about it is kept').toHaveCount(0);
  await page.getByRole('button', { name: 'Change the step' }).click();
  await page.getByLabel('I will…').fill(HEAVY);
  await expect(offer(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Save the step' }).click();
  await expect(page.getByRole('button', { name: 'Change the step' })).toBeVisible();
  await staysAfter(page);
});

test('my goals: a new goal, and changing its step', async ({ page }) => {
  await page.goto('/goals');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill('Walk every morning');
  await page.getByLabel('When (a time or a place)').fill('before work');
  await page.getByLabel('I will (one tiny step)').fill('walk to the rank');
  await expect(offer(page)).toHaveCount(0);
  await page.getByLabel('I will (one tiny step)').fill(HEAVY);
  await expect(offer(page)).toHaveCount(1);
  await clean(page);
  await page.getByRole('button', { name: 'Save my goal' }).click();
  await expect(page.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
  await expect(offer(page), 'it stays after the form went').toHaveCount(1);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Walk every morning' })).toBeVisible();
  await expect(offer(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Change the step' }).click();
  await page.getByLabel('When (a time or a place)').fill(HEAVY);
  await expect(offer(page)).toHaveCount(1);
  await page.getByRole('button', { name: 'Save the new step' }).click();
  await expect(page.getByRole('button', { name: 'Change the step' })).toBeVisible();
  await staysAfter(page);
});
