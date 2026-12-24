import { test, expect, type Page } from '@playwright/test';

/** G54: buttons outside a Send that looked ready before the page's code had arrived, and did nothing. Held until they work. */
async function held(page: Page, url: string) {
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto(url, { waitUntil: 'commit' });
  return release;
}
const PAGES: { url: string; names: (string | RegExp)[] }[] = [
  { url: '/lock/unlock', names: ['1', '0', 'Delete'] },
  { url: '/crews/charter', names: ['I agree, join'] },
  { url: '/wins/new', names: ['Voice input note', 'Money & hustle', 'Wins wall', 'Respect'] },
  { url: '/posts/demo-1/delete', names: ['Delete post'] },
  { url: '/better-man/tools/grounding', names: ['1 min', /^Start/, "I've done it", 'Read the steps aloud'] }
];
for (const p of PAGES) {
  test(`${p.url}: nothing can be pressed until it works`, async ({ page }) => {
    const release = await held(page, p.url);
    const all = p.names.map((name) => page.locator('main').getByRole('button', { name, exact: typeof name === 'string' }).first());
    for (const b of all) await expect(b, 'the page has not started yet').toBeDisabled();
    await expect(page.getByRole('link', { name: 'I need help now' }), 'help is a real link and works').toHaveAttribute('href', '/help');
    release();
    if (p.url === '/lock/unlock') { await expect(page.getByRole('link', { name: 'Set a PIN' }).first()).toBeVisible(); return; } // no PIN on this phone: the keypad gives way
    for (const b of all) await expect(b).toBeEnabled();
  });
}

test('a win typed early is kept, and heavy words still bring the help card', async ({ page }) => {
  const release = await held(page, '/wins/new');
  await page.getByRole('textbox').first().fill("I'm tired of everything");
  release();
  await expect(page.getByText('Those words sound heavy.')).toBeVisible();
  await expect(page.getByRole('textbox').first()).toHaveValue("I'm tired of everything");
});

test('a crew-card tick made early is kept', async ({ page }) => {
  const release = await held(page, '/crews/charter');
  await page.getByRole('checkbox').check();
  release();
  await expect(page.getByRole('button', { name: 'I agree, join' })).toBeEnabled();
  await expect(page.getByRole('checkbox')).toBeChecked();
});

test('the tool still starts, and Stop ends it', async ({ page }) => {
  const release = await held(page, '/better-man/tools/grounding');
  release();
  await page.getByRole('button', { name: '1 min', exact: true }).click();
  await page.getByRole('button', { name: /^Start \(1 min\)/ }).click();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible();
});

test('editing a post: his post is in the box before the page starts, and what he changed early is kept', async ({ page }) => {
  const release = await held(page, '/posts/demo-1/edit');
  const box = page.locator('textarea[name="postBody"]');
  await expect(box, 'his post, not an empty box').not.toHaveValue('');
  await box.fill('Honestly I feel alone tonight');
  release();
  await expect(page.getByRole('button', { name: 'Save' })).toBeEnabled();
  await expect(box).toHaveValue('Honestly I feel alone tonight');
  await expect(page.locator('.heavy-offer')).toBeVisible();
});
