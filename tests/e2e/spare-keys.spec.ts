import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/**
 * N3 Your spare keys (F115): Copy all and Read them aloud. The phone's clipboard and voice are stood in for, so the test
 * can see exactly what was handed to them; one Chromium test also reads the real clipboard back.
 */
const stubs = async (page: Page, { voice = true, clipboard = true } = {}) => page.addInitScript(({ voice, clipboard }) => {
  const w = window as unknown as { __copied: string[]; __said: string[]; __cancels: number };
  w.__copied = []; w.__said = []; w.__cancels = 0;
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t: string) => clipboard ? (w.__copied.push(t), Promise.resolve()) : Promise.reject(new Error('denied')) } });
  class U { text: string; voice: unknown; lang = ''; rate = 1; onend: null | (() => void) = null; onerror: null | (() => void) = null; constructor(t: string) { this.text = t; }
    addEventListener(k: string, f: () => void) { if (k === 'end') this.onend = f; if (k === 'error') this.onerror = f; } }
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: U });
  Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
    getVoices: () => voice ? [{ lang: 'en-ZA', localService: true, name: 'Test voice', voiceURI: 'test' }] : [],
    speak: (u: U) => { w.__said.push(u.text); }, cancel: () => { w.__cancels++; }, addEventListener: () => {}, removeEventListener: () => {} } });
}, { voice, clipboard });

async function toCodes(page: Page) {
  await page.goto('/?screen=popia');
  for (const c of await page.locator('[data-action="pc.toggle"]').all()) await c.click();
  await page.locator('[data-action="popiaContinue"]').click(); await page.locator('[data-action="goAvatar"]').click();
  await page.fill('input[name="handle"]', 'keys_' + Math.random().toString(36).slice(2, 9)); await page.fill('input[name="passphrase"]', 'correct horse battery');
  await page.locator('[data-host-screen="join"] button.primary').click();
  await expect(page.locator('.codes li')).toHaveCount(5);
  return page.locator('.codes li').allInnerTexts();
}

test('N3: Copy all hands the phone all five codes, one a line, and says so', async ({ page }) => {
  await stubs(page);
  const codes = await toCodes(page);
  await page.locator('[data-action="n3.copy"]').click();
  await expect(page.locator('[data-keys-said]')).toHaveText('Copied. Paste them somewhere only you can open, then clear the copy: until then anybody using this phone can paste them.');
  expect(await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).toEqual([codes.join('\n')]);
  // F154: the copy does not stay behind for the next person
  await page.locator('[data-action="n3.clear"]').click();
  await expect(page.locator('[data-keys-said]')).toHaveText("The copy is cleared. Some phones also keep a list of what you copied: clear that in your keyboard's clipboard.");
  await expect(page.locator('[data-keys-said]')).toBeFocused();
  expect((await page.evaluate(() => (window as unknown as { __copied: string[] }).__copied)).at(-1)?.trim()).toBe('');
  await expect(page.locator('[data-action="n3.clear"]')).toHaveCount(0);
  // the codes are still on the screen and he still has to say he saved them
  await expect(page.locator('.codes li')).toHaveCount(5);
  await expect(page.locator('[data-host-screen="codes"] button.primary')).toBeDisabled();
});

test('N3: when the phone will not copy, he is told to write them down', async ({ page }) => {
  await stubs(page, { clipboard: false });
  await toCodes(page);
  await page.locator('[data-action="n3.copy"]').click();
  await expect(page.locator('[data-keys-said]')).toHaveText("This phone wouldn't copy them. Write them down or take a screenshot.");
});

test('N3: Read them aloud says every code a character at a time; Stop stops; moving on stops', async ({ page }) => {
  await stubs(page);
  const codes = await toCodes(page);
  const read = page.locator('[data-action="n3.read"]');
  await expect(read).toHaveText('Read them aloud'); await expect(read).toHaveAttribute('aria-pressed', 'false');
  await read.click();
  await expect(read).toHaveText('Stop reading'); await expect(read).toHaveAttribute('aria-pressed', 'true');
  const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said);
  expect(said[0]).toBe('Code 1 of 5.');
  expect(said.filter((l) => /^Code \d of 5\.$/.test(l))).toHaveLength(5);
  expect(said.filter((l) => /^[A-Z0-9](, [A-Z0-9])*\.$/.test(l)).join('').replace(/[^A-Z0-9]/g, '')).toBe(codes.join('').replace(/[^A-Z0-9]/g, ''));
  const before = await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels);
  await read.click();
  await expect(read).toHaveText('Read them aloud');
  expect(await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(before);
  // reading again, then moving on: the voice is stopped as he leaves the codes
  await read.click(); await expect(read).toHaveText('Stop reading');
  const mid = await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels);
  await page.locator('[data-host-screen="codes"] input[type="checkbox"]').check();
  await page.locator('[data-host-screen="codes"] button.primary').click();
  await expect(page.locator('[data-host-screen="codes"]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(mid);
});

test('N3: a phone with no voice of its own says so and sends the codes nowhere', async ({ page }) => {
  await stubs(page, { voice: false });
  await toCodes(page);
  const asked: string[] = []; page.on('request', (r) => { if (!['GET', 'HEAD'].includes(r.method())) asked.push(r.url()); });
  await page.locator('[data-action="n3.read"]').click();
  await expect(page.locator('[data-keys-said]')).toHaveText("This phone has no voice of its own for English, so it can't read them aloud. We don't send your codes away to be read.");
  await expect(page.locator('[data-action="n3.read"]')).toHaveText('Read them aloud');
  expect(await page.evaluate(() => (window as unknown as { __said: string[] }).__said)).toEqual([]);
  expect(asked).toEqual([]);
});

test('N3: the panel fits 320 px at double text, 48 px targets, axe clean, in light and dark', async ({ page }) => {
  await stubs(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await toCodes(page);
  for (const scheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `overflow (${scheme})`).toBe(false);
    for (const a of ['n3.copy', 'n3.read']) {
      const box = await page.locator(`[data-action="${a}"]`).boundingBox();
      expect(box!.height, `${a} height`).toBeGreaterThanOrEqual(48);
    }
    const axe = await new AxeBuilder({ page }).include('[data-host-screen="codes"]').options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`), scheme).toEqual([]);
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
  }
});

// The real clipboard read-back is in spare-keys-clipboard.spec.ts: only Chromium lets a test read it, so it is listed for Chromium alone (never a skip).
