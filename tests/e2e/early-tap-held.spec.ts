import { test, expect, type Page } from '@playwright/test';

/** G54: buttons outside a Send that looked ready before the page's code had arrived, and did nothing. Held until they work. */
async function held(page: Page, url: string) {
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto(url, { waitUntil: 'commit' });
  return release;
}
// On PR 5 the crew card, a new win and deleting a post are real pages (F99): what they show comes from the server, so the
// names differ from the sample pages this test was written for, and two of them show no button at all until they have loaded.
const PAGES: { url: string; names: (string | RegExp)[] }[] = [
  { url: '/lock/unlock', names: ['1', '0', 'Delete'] },
  { url: '/crews/charter', names: [] },
  { url: '/wins/new', names: ['Money & hustle', 'Post'] },
  { url: '/posts/demo-1/delete', names: [] },
  { url: '/better-man/tools/grounding', names: ['1 min', /^Start/, "I've done it", 'Read the steps aloud'] }
];
for (const p of PAGES) {
  test(`${p.url}: nothing can be pressed until it works`, async ({ page }) => {
    const release = await held(page, p.url);
    const all = p.names.map((name) => page.locator('main').getByRole('button', { name, exact: typeof name === 'string' }).first());
    for (const b of all) await expect(b, 'the page has not started yet').toBeDisabled();
    await expect(page.locator('main h1').first()).toBeVisible();
    expect(await page.locator('main button:enabled').count(), 'no button in the page can be pressed yet').toBe(0);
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

// The real crew card has no tick box: pressing "I agree, join" is the yes, and that button is not there until the crew has loaded.

test('the tool still starts, and Stop ends it', async ({ page }) => {
  const release = await held(page, '/better-man/tools/grounding');
  release();
  await page.getByRole('button', { name: '1 min', exact: true }).click();
  await page.getByRole('button', { name: /^Start \(1 min\)/ }).click();
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByRole('button', { name: /^Start/ })).toBeVisible();
});

// F122: G64's test for "Edit post" is not here. On this branch the page is real: his post is fetched first and the box is only
// put on the page with his words already in it (src/routes/posts/[id]/edit/+page.svelte), so there is no box to type in early.

