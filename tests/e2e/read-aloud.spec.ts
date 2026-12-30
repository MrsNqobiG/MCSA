import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/**
 * X-17 (F146) — Read aloud on every page that has it: one control, only a voice that lives on the phone, Pause,
 * Carry on, Stop and the speed. The phone's voice is stood in for: it records what it is asked to say.
 */
test.use({ viewport: { width: 320, height: 640 }, serviceWorkers: 'block' });
const PAGES: [string, string | RegExp][] = [
  ['/better-man/welcome', 'Read aloud'],
  ['/better-man/courses/fatherhood-steady', 'Read the course outline aloud'],
  ['/better-man/courses/fatherhood-steady/lesson/l1', /^Listen/],
  ['/better-man/tools/grounding', 'Read the steps aloud'],
  ['/better-man/tools/grounding/evidence', 'Read aloud'],
  ['/better-man/tools/is-this-normal', /^Read aloud: /],
  ['/better-man/man-power/terms', 'Read the terms aloud'],
  ['/profile/man-power/how', 'Read it to me'],
  // F432: these five had their own code, with no Pause or speed, and took any voice, also one that sends the words to a company
  ['/welcome/story', 'Read aloud'],
  ['/welcome/about', 'Read it aloud'],
  ['/welcome/tour?at=2', 'Read aloud'],
  ['/welcome/install/iphone', 'Read steps aloud'],
  ['/webinars?confirmed18=1', 'Read transcript aloud']
];
type W = { __said: { text: string; rate: number; voice: { voiceURI: string }; onend?: () => void }[] };
const phoneVoice = (page: Page, local: boolean) => page.addInitScript((local) => {
  const w = window as unknown as W;
  w.__said = [];
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: class { constructor(public text: string) {} } });
  const all = [{ voiceURI: 'away', name: 'Away', lang: 'en-GB', localService: false }, ...(local ? [{ voiceURI: 'here', name: 'Here', lang: 'en-ZA', localService: true }] : [])];
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => all, speak: (u: never) => { w.__said.push(u); }, cancel() {}, addEventListener() {}, removeEventListener() {} } });
}, local);
const said = (page: Page) => page.evaluate(() => (window as unknown as W).__said.map((u) => `${u.text}|${u.rate}|${u.voice.voiceURI}`));
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};

for (const [url, name] of PAGES) {
  test(`${url}: it reads, pauses, carries on from the same place, changes speed and stops`, async ({ page }) => {
    await phoneVoice(page, true);
    await page.goto(url);
    const box = page.locator('.aloud').first(), main = box.getByRole('button').first();
    await expect(main).toHaveAccessibleName(name);
    await main.click();
    await expect(box).toHaveAttribute('data-reading', 'reading');
    await expect(main).toHaveText(/^Pause/);
    await expect(main).toBeFocused();
    const first = (await said(page))[0];
    expect(first).toMatch(/\|1\|here$/); // never the voice that lives on a company's servers
    await page.evaluate(() => (window as unknown as W).__said.at(-1)!.onend!());
    const second = (await said(page))[1];
    await main.click();
    await expect(main).toHaveText(/^Carry on/);
    await clean(page);
    const [slower, faster] = await Promise.all(['Slower', 'Faster'].map((n) => box.getByRole('button', { name: n }).boundingBox()));
    expect(Math.abs(slower!.y - faster!.y), 'the speed stands on one row').toBeLessThan(2);
    await main.click();
    await expect(main).toHaveText(/^Pause/);
    expect((await said(page)).at(-1)).toBe(second);
    await box.getByRole('button', { name: 'Faster' }).click();
    await expect(box.locator('.rate')).toHaveText('Speed 1.25×');
    expect((await said(page)).at(-1)).toBe(second.replace('|1|', '|1.25|'));
    await box.getByRole('button', { name: 'Stop reading' }).click();
    await expect(box).toHaveAttribute('data-reading', 'idle');
    await expect(main).toBeFocused(); // Stop is gone, and focus is not lost with it
    await expect(main).toHaveAccessibleName(name);
  });
}

test('a phone with no voice of its own: every page says so, and nothing is said by a voice from somewhere else', async ({ page }) => {
  await phoneVoice(page, false);
  for (const [url] of PAGES) {
    await page.goto(url);
    const box = page.locator('.aloud').first();
    await box.getByRole('button').first().click();
    await expect(box.locator('.said'), url).toHaveText("This phone has no English voice of its own, so it can't read this aloud. Nothing is sent away to be read. The words are on this page.");
    expect(await said(page), url).toEqual([]);
  }
  await clean(page);
});

test('a second card takes the voice from the first; leaving the page ends the reading', async ({ page }) => {
  await phoneVoice(page, true);
  await page.goto('/better-man/tools/is-this-normal');
  const a = page.locator('.aloud').nth(0), b = page.locator('.aloud').nth(1);
  await a.getByRole('button').first().click();
  await b.getByRole('button').first().click();
  await expect(a).toHaveAttribute('data-reading', 'idle');
  await expect(b).toHaveAttribute('data-reading', 'reading');
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); // F154: a full page load, as the help link does
  await expect(b).toHaveAttribute('data-reading', 'idle');
  await b.getByRole('button').first().click();
  await expect(b).toHaveAttribute('data-reading', 'reading');
  await page.getByRole('link', { name: 'All tools' }).click();
  await expect(page).toHaveURL(/\/better-man\/tools$/);
  const n = (await said(page)).length;
  await page.evaluate(() => (window as unknown as W).__said.at(-1)!.onend!());
  expect((await said(page)).length).toBe(n);
});
