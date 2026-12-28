import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';

/** G85 (X-17): one read-aloud control. Pause, carry on, stop and speed, with the phone's own voice and his own settings. */
type Said = { text: string; rate: number; voice: string };
type W = { said: Said[]; finish: (by?: 'end' | 'cut') => void; voicesCome: () => void };
/** a phone voice the test controls: a sentence ends only when the test says so. `late`: its voices load after the page. */
const phone = (page: Page, how: 'ready' | 'late' | 'none' | 'online' = 'ready') => page.addInitScript((how) => {
  const v = (name: string) => ({ lang: 'en-ZA', localService: how !== 'online', name, voiceURI: name });
  const w = window as unknown as W;
  type U = Said & { voice: { name: string }; onend?: () => void; onerror?: (e: { error: string }) => void };
  let now: U | undefined, voices = how === 'ready' || how === 'online' ? [v('A'), v('B')] : [], tell: (() => void)[] = [];
  w.said = [];
  w.finish = () => { const u = now; now = undefined; u?.onend?.(); };
  w.voicesCome = () => { voices = [v('A'), v('B')]; tell.forEach((f) => f()); };
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: class { text: string; constructor(t: string) { this.text = t; } } });
  Object.defineProperty(window, 'speechSynthesis', { value: {
    getVoices: () => voices, addEventListener: (_: string, f: () => void) => { tell.push(f); }, removeEventListener: (_: string, f: () => void) => { tell = tell.filter((x) => x !== f); },
    // Safari says "end" for a sentence that was cut off, so the stand-in does too: the hardest case
    cancel() { const u = now; now = undefined; if (u) setTimeout(() => u.onend?.(), 0); },
    speak(u: U) { now = u; w.said.push({ text: u.text, rate: u.rate, voice: u.voice?.name }); }
  } });
}, how);
const said = (page: Page) => page.evaluate(() => (window as unknown as W).said);
const texts = async (page: Page) => (await said(page)).map((s) => s.text);
const finish = (page: Page) => page.evaluate(() => (window as unknown as W).finish());
const b = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true });

const PAGES = [
  ['/better-man/tools/grounding', 'Read the steps aloud'],
  ['/welcome/about', 'Read it aloud'], ['/welcome/install/iphone', 'Read steps aloud'], ['/welcome/story', 'Read aloud'], ['/welcome/tour', 'Read aloud'],
  ['/webinars?confirmed18=1', 'Read transcript aloud'], ['/better-man/welcome', 'Read aloud'], ['/better-man/man-power/terms', 'Read the terms aloud'], ['/profile/man-power/how', 'Read it to me'], ['/better-man/tools/grounding/evidence', 'Read aloud']
];
for (const [url, label] of PAGES) test(`${url}: read, pause, carry on, stop`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await phone(page);
  await page.goto(url);
  await b(page, label).click();
  await expect(b(page, 'Pause'), 'the same button, so a man using a screen reader keeps his place').toBeFocused();
  const [first] = await texts(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((x) => `${x.id} ${x.nodes[0]?.target}`)).toEqual([]);
  await b(page, 'Pause').click();
  await expect(b(page, 'Carry on')).toBeFocused();
  await b(page, 'Carry on').click();
  expect(await texts(page), 'he hears the sentence he paused in again, from its start').toEqual([first, first]);
  await b(page, 'Stop').click();
  await expect(b(page, label)).toBeFocused();
  await expect(b(page, 'Stop')).toHaveCount(0);
  expect(await texts(page)).toHaveLength(2);
});

test('it reads every line in order, once, then offers to start again', async ({ page }) => {
  await phone(page);
  await page.goto('/better-man/welcome');
  await b(page, 'Read aloud').click();
  for (let i = 1; i <= 3; i++) { await expect.poll(() => texts(page)).toHaveLength(i); await finish(page); }
  await expect(b(page, 'Read aloud')).toBeVisible();
  expect(new Set(await texts(page)).size).toBe(3);
});

test('speed: it changes at once, from the sentence he is in, and is his setting everywhere', async ({ page }) => {
  await phone(page);
  await page.addInitScript(() => { if (!localStorage.getItem('mcsa.access.v1')) localStorage.setItem('mcsa.access.v1', JSON.stringify({ voice: 'B', textScale: 1.15 })); });
  await page.goto('/better-man/welcome');
  await b(page, 'Read aloud').click();
  await finish(page);
  await expect.poll(() => texts(page)).toHaveLength(2);
  await page.locator('main').getByLabel('Speed').selectOption({ label: 'Faster (1.5×)' });
  await expect.poll(() => said(page)).toHaveLength(3);
  const [, before, after] = await said(page);
  expect([before.rate, after.rate, before.text === after.text]).toEqual([1, 1.5, true]);
  expect(after.voice, 'the voice he chose in Settings').toBe('B');
  await page.goto('/access');
  await expect(page.getByLabel('Speed')).toHaveValue('1.5');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mcsa.access.v1')!).textScale), 'his other settings stay').toBe(1.15);
});

test('changed while paused: it stays paused, and carries on at the new speed', async ({ page }) => {
  await phone(page);
  await page.goto('/better-man/welcome');
  await b(page, 'Read aloud').click();
  await b(page, 'Pause').click();
  await page.locator('main').getByLabel('Speed').selectOption({ label: 'Slower (0.75×)' });
  expect(await said(page)).toHaveLength(1);
  await b(page, 'Carry on').click();
  expect((await said(page)).map((s) => s.rate)).toEqual([1, 0.75]);
});

test('the next panel stops the voice, and its own words are read', async ({ page }) => {
  await phone(page);
  await page.goto('/welcome/story');
  await b(page, 'Read aloud').click();
  await page.locator('[data-action="on28.next"]').click();
  await expect(b(page, 'Read aloud')).toBeVisible();
  const heading = await page.locator('main h1').textContent();
  await b(page, 'Read aloud').click();
  await finish(page);
  await expect.poll(async () => (await texts(page))[2], 'the words of the new panel').toBe(heading as string);
});

test('voices that load late are waited for', async ({ page }) => {
  await phone(page, 'late');
  await page.goto('/better-man/welcome');
  await b(page, 'Read aloud').click();
  await page.evaluate(() => (window as unknown as W).voicesCome());
  await expect.poll(() => texts(page)).toHaveLength(1);
  await expect(b(page, 'Pause')).toBeVisible();
});

test('a phone with no voice says so, and nothing pretends to read', async ({ page }) => {
  await phone(page, 'none');
  await page.goto('/better-man/welcome');
  await b(page, 'Read aloud').click();
  await expect(page.getByText('This phone has no voice to read this aloud. The words are on the page.')).toBeVisible();
  await expect(b(page, 'Read aloud')).toBeVisible();
  expect(await said(page)).toEqual([]);
});

test('nothing can be pressed before it works, and nothing is sent', async ({ page }) => {
  await phone(page);
  let release = () => {};
  const started = new Promise<void>((r) => { release = r; });
  await page.route('**/_app/**/*.js', async (route) => { await started; await route.continue(); });
  await page.goto('/better-man/welcome', { waitUntil: 'commit' });
  await expect(b(page, 'Read aloud')).toBeDisabled();
  release();
  await expect(b(page, 'Read aloud')).toBeEnabled();
  const writes: string[] = [];
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(r.url()); });
  await b(page, 'Read aloud').click();
  await b(page, 'Pause').click();
  await b(page, 'Stop').click();
  expect(writes).toEqual([]);
});

/** BM-11 (L1130): his own words */
async function wrote(page: Page, words: string) {
  await page.goto('/journal');
  await page.locator('#entry').fill(words);
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.locator('.text')).toHaveText(words);
}
test('his journal entry is read to him a sentence at a time, and stops when he deletes it or leaves', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await phone(page);
  await wrote(page, 'Fixed the gate today. My son held the torch.');
  await page.locator('main').getByRole('button', { name: /^Read aloud, the entry of/ }).click();
  await expect(b(page, 'Pause')).toBeFocused();
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((x) => `${x.id} ${x.nodes[0]?.target}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  expect(await texts(page)).toEqual(['Fixed the gate today.']);
  await finish(page);
  await expect.poll(() => texts(page)).toEqual(['Fixed the gate today.', 'My son held the torch.']);
  await page.getByRole('button', { name: /^Delete this entry/ }).click();
  await expect(b(page, 'Pause'), 'the question to delete takes its place, and the voice is quiet').toHaveCount(0);
  await finish(page);
  expect(await texts(page)).toHaveLength(2);
});
test('a voice that works online never gets his words, and he is told why nothing is read', async ({ page }) => {
  await phone(page, 'online');
  await wrote(page, 'Fixed the gate today.');
  await page.locator('main').getByRole('button', { name: /^Read aloud, the entry of/ }).click();
  await expect(page.locator('main')).toContainText('Your words are never sent to one online.');
  expect(await said(page)).toEqual([]);
});

test('"Is this normal?": one card is read at a time, and a second takes the voice from the first', async ({ page }) => {
  await phone(page);
  await page.goto('/better-man/tools/is-this-normal');
  const aloud = page.locator('main').getByRole('button', { name: /^Read aloud:/ }), title = (n: number) => page.locator('main h2').nth(n).innerText();
  const [first, second] = [await title(0), await title(1)], all = await aloud.count();
  await expect(async () => { await aloud.first().click(); await expect(b(page, 'Pause')).toBeFocused({ timeout: 1000 }); }).toPass();
  expect(await texts(page)).toEqual([first]);
  await aloud.first().click(); // the second card's: the first one's button is Pause now
  await expect(b(page, 'Pause')).toHaveCount(1);
  await expect.poll(() => texts(page)).toEqual([first, second]);
  await expect(aloud).toHaveCount(all - 1);
});
