import { appSaved } from './offline';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { test as signalTest, openFresh } from './signal';
import fs from 'node:fs';
import AxeBuilder from './axe';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import { keptOnPhone } from './kept-on-phone';

const lexicon = JSON.parse(fs.readFileSync(new URL('../../config/lexicon.v2.json', import.meta.url), 'utf8'));

/**
 * L430 — Better Man → Journal (N119; Better Me Journal spec §4): private, encrypted on the phone, works offline, nothing
 * sent. Help first; prompts; save; the quiet heavy-words card on his phone only; delete one, delete all, export; the
 * journal is gone after the phone's log-out wipe.
 */
const heavyTerm = (lexicon as { categories: Record<string, { en?: string[] }> }).categories.distress.en![0];

/** every non-GET request, and every request whose address or body carries his words: the journal must make none */
function writes(page: Page, words: RegExp = /Fixed the gate with|Today \S/) { // exact phrases: a chunk name like "navigate" must not match
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET' || words.test(decodeURIComponent(r.url())) || words.test(r.postData() ?? '')) sent.push(`${r.method()} ${r.url()}`);
  });
  return sent;
}

test('help first; empty state with a way out; save with a prompt; survives a reload; nothing sent', async ({ page }) => {
  const sent = writes(page);
  await page.goto('/journal');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.getAttribute('href'))).toBe('/help');
  await expect(page.getByText(/Nothing written yet/)).toBeVisible();
  await page.getByRole('button', { name: 'One win today?' }).click();
  await expect(page.getByRole('button', { name: 'One win today?' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('One win today?').fill('Fixed the gate with my son.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  await expect(page.locator('li .text')).toHaveText('Fixed the gate with my son.');
  await page.reload();
  await expect(page.locator('li .text')).toHaveText('Fixed the gate with my son.');
  await expect(page.locator('li .meta')).toContainText('One win today?');
  expect(sent).toEqual([]);
});

test.describe('before the page\'s code runs (a slow phone)', () => {
  test('Save is disabled, so a tap cannot reload the page and lose his words', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto('/journal');
    await page.getByLabel('Write what you want').fill('typed before the code ran');
    await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeDisabled();
    expect(page.url()).not.toContain('?');
    await ctx.close();
  });
  test('words typed before the code runs are kept, and Save then saves them', async ({ page }) => {
    let open!: () => void;
    const gate = new Promise<void>((r) => { open = r; });
    // hold the app's code; the two small boot scripts in <head> (theme, hero) block the page from drawing, so they pass
    await page.route((u) => !/^\/(journal|theme-boot\.js|hero-boot\.js)/.test(u.pathname), async (r) => { if (r.request().resourceType() === 'script') await gate; await r.fallback(); });
    await page.goto('/journal', { waitUntil: 'commit' });
    await page.getByLabel('Write what you want').fill('typed before the code ran');
    await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeDisabled();
    open();
    await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
    await expect(page.getByLabel('Write what you want')).toHaveValue('typed before the code ran');
    await page.getByRole('button', { name: 'Save to this phone' }).click();
    await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
    await expect(page.locator('li .text')).toHaveText('typed before the code ran');
  });
});

test('his words are stored encrypted: the plain text is nowhere in the phone\'s storage', async ({ page }) => {
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill('ZEBRA-SECRET-LINE');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  const raw = await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((res, rej) => { const r = indexedDB.open('mcsa-journal'); r.onupgradeneeded = () => r.transaction?.abort(); /* never make an empty store ourselves (F81) */ r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const rows: { iv: Uint8Array; ct: Uint8Array }[] = await new Promise((res) => { const q = db.transaction('entries').objectStore('entries').getAll(); q.onsuccess = () => res(q.result); });
    const k: CryptoKey = await new Promise((res) => { const q = db.transaction('keys').objectStore('keys').get('k'); q.onsuccess = () => res(q.result); });
    db.close();
    // the whole stored row, every field, bytes as characters: his words must be in none of it
    const asText = (v: unknown): string => v instanceof Uint8Array ? Array.from(v, (b) => String.fromCharCode(b)).join('') : typeof v === 'object' && v ? Object.values(v).map(asText).join('|') : String(v);
    const all = rows.map(asText).join('||');
    return { n: rows.length, plainFound: all.includes('ZEBRA'), extractable: k.extractable, local: JSON.stringify(localStorage) };
  });
  expect(raw.n).toBe(1);
  expect(raw.plainFound).toBe(false);
  expect(raw.extractable).toBe(false);
  expect(raw.local).not.toContain('ZEBRA');
});

test('a heavy word: the help card shows on his phone only, and nothing is sent', async ({ page }) => {
  const sent = writes(page);
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill(`Today ${heavyTerm}.`);
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByText('Heavy day? Help is here.')).toBeVisible();
  await expect(page.locator('aside.card').getByText('Nothing is sent, flagged or read by anyone.')).toBeVisible(); // the card, not the page's own note
  await expect(page.getByRole('link', { name: 'Open the help card' })).toHaveAttribute('href', '/help');
  expect(sent).toEqual([]);
  // F98 (BM-12): the numbers are on the card itself, one tap to call, and they are the app's own list
  const card = page.locator('aside.card');
  const onCard = await card.locator('a[href^="tel:"], a[href^="https://wa.me/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
  expect(onCard).toEqual([...new Set(crisisLines.map((l) => l.href))]); // every line the app's own list holds, the approved GBV row included, in its order
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  // with no signal the card and its numbers still show: nothing on it is fetched
  await page.context().setOffline(true);
  await page.getByLabel('Write what you want').fill(`Again ${heavyTerm}.`);
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(card.locator('a[href^="tel:"]').first()).toBeVisible();
  await page.context().setOffline(false);
  // Not now: the card goes, focus lands on his list, and both entries are still there
  await card.getByRole('button', { name: 'Not now' }).click();
  await expect(card).toHaveCount(0);
  await expect(page.locator('#past')).toBeFocused();
  await expect(page.locator('main')).toContainText(`Again ${heavyTerm}.`);
  expect(sent).toEqual([]);
});

test('an empty entry is refused with a plain line; delete one asks first; delete all empties it', async ({ page }) => {
  await page.goto('/journal');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByRole('status')).toHaveText(/Write something first/);
  for (const t of ['first line', 'second line']) {
    await page.getByLabel('Write what you want').fill(t);
    await page.getByRole('button', { name: 'Save to this phone' }).click();
    await expect(page.locator('li .text', { hasText: t })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Delete this entry' }).first().click();
  await page.getByRole('button', { name: 'Keep it' }).click();
  await expect(page.locator('li')).toHaveCount(2);
  await page.getByRole('button', { name: 'Delete this entry' }).first().click(); // newest first: "second line"
  await page.getByRole('button', { name: 'Yes, delete this entry' }).click();
  await expect(page.getByRole('status')).toHaveText('Entry deleted from this phone.');
  await expect(page.locator('li .text')).toHaveText(['first line']);
  await page.getByRole('button', { name: 'Delete my whole journal' }).click();
  await page.getByRole('button', { name: 'Yes, delete my journal' }).click();
  await expect(page.getByText(/Nothing written yet/)).toBeVisible();
});

test('export gives him a plain text file of his entries', async ({ page }) => {
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill('Line for the file.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await page.getByRole('button', { name: 'Export to a file' }).click();
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByRole('button', { name: 'Export to a file' })).toBeFocused();
  await page.getByRole('button', { name: 'Export to a file' }).click();
  await expect(page.locator('#confirm-q')).toBeFocused();
  await expect(page.locator('#confirm-q')).toContainText('The file is not locked.');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Yes, make the file' }).click()]);
  expect(dl.suggestedFilename()).toBe('my-journal.txt');
  const body = await fs.promises.readFile((await dl.path())!, 'utf8');
  expect(body).toMatch(/^My journal \(Men's Conference SA\), exported/);
  expect(body).toContain('Line for the file.');
});

test('after the phone\'s log-out wipe (localStorage cleared), the journal is gone before anything is shown', async ({ page }) => {
  await page.goto('/journal');
  await page.getByLabel('Write what you want').fill('belongs to the first man');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.locator('li .text')).toHaveText('belongs to the first man');
  await page.evaluate(() => localStorage.clear()); // what MockupApp's wipeDevice does at log-out
  await page.reload();
  await expect(page.getByText(/Nothing written yet/)).toBeVisible();
  await expect(page.getByText('belongs to the first man')).toHaveCount(0);
});

test.describe('with no signal', () => {
  signalTest.use({ serviceWorkers: 'allow' });
  async function installWorker(context: BrowserContext): Promise<Page | null> {
    const page = await context.newPage();
    await page.goto('/');
    const ready = await page.evaluate(async () => {
      try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; }
    });
    if (!ready) return null;
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await appSaved(page); // G63
    return page;
  }
  signalTest('the journal opens, saves and lists with no signal (kept at install)', async ({ context, signal }) => {
    const page = await installWorker(context);
    test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
    await expect.poll(() => page!.evaluate(async () => {
      for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match('/journal'))) return true;
      return false;
    })).toBe(true);
    await signal.cut(page!);
    await openFresh(page!, '/journal');
    await expect(page!.getByRole('heading', { name: 'Journal' })).toBeVisible();
    await page!.getByLabel('Write what you want').fill('written with no signal');
    await page!.getByRole('button', { name: 'Save to this phone' }).click();
    await expect(page!.getByRole('status')).toHaveText('Saved on this phone.');
    await expect(page!.locator('li .text')).toHaveText('written with no signal');
  });
});

test('F13: words he has not saved are kept, encrypted, until he saves or clears them; they are never an entry or in the file', async ({ page }) => {
  await page.goto('/journal');
  await page.getByRole('button', { name: 'One win today?' }).click();
  await page.getByLabel('One win today?').fill('QUOLL half a line');
  await page.getByRole('link', { name: 'Tools', exact: true }).click();
  await expect(page).toHaveURL(/\/tools$/);
  await page.waitForTimeout(500); // he left at once; keeping the words takes a moment on the phone
  await page.goto('/journal');
  await expect(page.getByLabel('One win today?')).toHaveValue('QUOLL half a line');
  await expect(page.getByText(/Nothing written yet/)).toBeVisible(); // a draft is not an entry
  const raw = await page.evaluate(async () => {
    const db: IDBDatabase = await new Promise((ok, no) => { const r = indexedDB.open('mcsa-journal'); r.onupgradeneeded = () => r.transaction?.abort(); /* never make an empty store ourselves (F81) */ r.onerror = () => no(new Error('the app has not made this store')); r.onsuccess = () => ok(r.result); });
    const rows: { ct: Uint8Array }[] = await new Promise((ok) => { const r = db.transaction('entries').objectStore('entries').getAll(); r.onsuccess = () => ok(r.result); });
    db.close();
    return { n: rows.length, text: rows.map((r) => new TextDecoder().decode(r.ct)).join() };
  });
  expect(raw.n).toBe(1);
  expect(raw.text).not.toContain('QUOLL');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.locator('li .text')).toHaveText(['QUOLL half a line']);
  await page.reload();
  await expect(page.locator('main')).toHaveAttribute('data-state', 'ready');
  await expect(page.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
  await expect(page.getByLabel('Write what you want')).toHaveValue('');
  await expect(page.locator('li')).toHaveCount(1);
});

test('F13: clearing the box forgets the draft; "Leave now" keeps it; saving in one tab leaves another tab\'s words alone', async ({ page, context }) => {
  const drafts = async (p: Page) => (await keptOnPhone(p, 'mcsa-journal')).filter((v) => v.draft).map((v) => v.text);
  const box = (p: Page) => p.getByLabel('Write what you want');
  const ready = (p: Page) => expect(p.getByRole('button', { name: 'Save to this phone' })).toBeEnabled();
  await page.goto('/journal'); await ready(page);
  await box(page).fill('first try');
  // typed and pressed in the same instant: F150 waits for the phone, so nothing is let through first here
  await page.getByRole('button', { name: 'Leave now' }).click();
  await expect(page).not.toHaveURL(/journal/);
  await page.waitForLoadState(); // F86: Firefox refuses a goto sent while the page it was just sent to is still arriving
  await page.goto('/journal'); await ready(page);
  await expect(box(page)).toHaveValue('first try');
  await box(page).fill('');
  await expect.poll(() => drafts(page), { timeout: 15_000 }).toEqual([]); // L850: the phone has let go of it
  await page.reload(); await ready(page);
  await expect(box(page)).toHaveValue('');

  const other = await context.newPage();
  await other.goto('/journal'); await ready(other);
  await box(page).fill('half a line in the first tab');
  await expect.poll(() => drafts(page), { timeout: 15_000 }).toEqual(['half a line in the first tab']);
  await box(other).fill('saved in the second');
  await other.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(other.locator('li .text')).toHaveText(['saved in the second']);
  await page.close();
  await other.reload(); await ready(other);
  await expect(box(other)).toHaveValue('half a line in the first tab');
  await other.getByRole('button', { name: 'Delete my whole journal' }).click();
  await other.getByRole('button', { name: 'Yes, delete my journal' }).click();
  await expect(box(other)).toHaveValue('');
  await other.goto('/tools'); await other.goto('/journal'); await ready(other);
  await expect(box(other)).toHaveValue('');
});

/** A phone voice for the test: records what it is asked to say, and ends only when the test says so. */
async function fakeVoice(page: Page, voices: { lang: string; localService: boolean }[]) {
  await page.addInitScript((vs) => {
    const w = window as unknown as { __said: string[]; __cancels: number; __last: { onend?: () => void } | null };
    w.__said = []; w.__cancels = 0; w.__last = null;
    class U { voice: unknown; lang = ''; rate = 1; onend?: () => void; onerror?: (e: unknown) => void; constructor(public text: string) {} }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true });
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
      getVoices: () => vs.map((v, i) => ({ ...v, voiceURI: 'voice-' + i, name: 'Voice ' + i })),
      speak: (u: U) => { w.__said.push(u.text); w.__last = u; },
      cancel: () => { w.__cancels++; }, addEventListener() {}, removeEventListener() {}
    } });
  }, voices);
}

test('F100: "Read it to me" reads one entry with the phone\'s own voice, Stop ends it, and nothing is sent', async ({ page }) => {
  await fakeVoice(page, [{ lang: 'en-ZA', localService: true }]);
  const sent = writes(page, /Fixed the gate with|Felt steady after/);
  await page.goto('/journal');
  await page.locator('main textarea').fill('Fixed the gate with my boy. Felt steady after!\nSlept well');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await expect(page.getByText('Saved on this phone.')).toBeVisible();
  await expect(page.getByText('People near you can hear it.')).toBeVisible();

  const read = page.locator('.aloud button').first(), said = () => page.evaluate(() => (window as unknown as { __said: string[] }).__said), next = () => page.evaluate(() => (window as unknown as { __last: { onend?: () => void } }).__last.onend?.());
  await expect(read).toHaveText('Read it to me');
  await read.click();
  await expect(read).toHaveText('Pause');
  await expect(read).toBeFocused(); // the same button: focus never falls to the page
  await next();
  expect(await said()).toEqual(['Fixed the gate with my boy.', 'Felt steady after!']);

  // F432: he pauses, and it carries on from the same sentence
  await read.click(); await expect(read).toHaveText('Carry on');
  await read.click(); await next();
  expect(await said()).toEqual(['Fixed the gate with my boy.', 'Felt steady after!', 'Felt steady after!', 'Slept well']);

  // the voice finishes by itself: the button goes back
  await next();
  await expect(read).toHaveText('Read it to me');

  // Stop cuts it off
  await read.click();
  const before = await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels);
  await page.getByRole('button', { name: 'Stop reading' }).click();
  await expect(read).toHaveText('Read it to me'); await expect(read).toBeFocused();
  expect(await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(before);

  // deleting the entry he is hearing stops the voice
  await read.click();
  const c2 = await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels);
  await page.getByRole('button', { name: /^Delete this entry/ }).first().click();
  await page.getByRole('button', { name: 'Yes, delete this entry' }).click();
  await expect(page.getByText('Entry deleted from this phone.')).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __cancels: number }).__cancels)).toBeGreaterThan(c2);
  expect(sent, 'nothing he wrote left the phone').toEqual([]);
});

test('F100: with only a voice that lives on a company\'s servers, the journal says so and reads nothing; 320 px, large text, axe', async ({ page }) => {
  await fakeVoice(page, [{ lang: 'en-US', localService: false }]);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/journal');
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
  await page.locator('main textarea').fill('A line for the voice test');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  const read = page.locator('.aloud button').first();
  await read.click();
  await expect(page.locator('.aloud .said').first()).toContainText('Nothing is sent away to be read.');
  await expect(read).toHaveText('Read it to me');
  expect(await page.evaluate(() => (window as unknown as { __said: string[] }).__said)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no sideways scroll').toBe(true);
  const box = await read.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(48);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations.map((v) => v.id)).toEqual([]);
});

// F150: "Leave now" hides the page the moment he presses, and only then waits for his words to reach the phone.
const slowSave = (page: Page) => page.addInitScript(() => {
  const real = crypto.subtle.encrypt.bind(crypto.subtle);
  crypto.subtle.encrypt = async (...a: Parameters<typeof real>) => { await new Promise((r) => setTimeout(r, (window as unknown as { slow?: number }).slow ?? 0)); return real(...a); };
});
test('F154: he opens the help page while his entry is being read: the voice stops at once, and Back does not say it is still reading', async ({ page }) => {
  await fakeVoice(page, [{ lang: 'en-ZA', localService: true }]);
  await page.addInitScript(() => { const s = window.speechSynthesis as unknown as { cancel: () => void }, real = s.cancel; s.cancel = () => { real(); sessionStorage.setItem('cancelled', String(Number(sessionStorage.getItem('cancelled') ?? 0) + 1)); }; });
  await page.goto('/journal');
  await page.locator('main textarea').fill('A synthetic entry.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  const read = page.locator('.aloud button').first(), cancels = () => page.evaluate(() => Number(sessionStorage.getItem('cancelled') ?? 0));
  await read.click();
  await expect(read).toHaveText('Pause');
  const before = await cancels();
  await page.evaluate(() => window.dispatchEvent(new Event('pagehide'))); // the page is put away but not yet gone
  expect(await cancels()).toBeGreaterThan(before);
  await expect(read).toHaveText('Read it to me');
  await read.click();
  const again = await cancels();
  await page.evaluate(() => { location.href = '/help'; }); // the way the help link goes: a full page load
  await expect(page).toHaveURL(/\/help$/);
  expect(await cancels()).toBeGreaterThan(again);
});

test('F432: "Leave now" while an entry is read: the voice stops and says nothing more', async ({ page }) => {
  await fakeVoice(page, [{ lang: 'en-ZA', localService: true }]);
  await page.goto('/journal');
  await page.locator('main textarea').fill('One line. Another line.');
  await page.getByRole('button', { name: 'Save to this phone' }).click();
  await page.locator('.aloud button').first().click(); await expect(page.locator('.aloud button').first()).toHaveText('Pause');
  // read in the page itself, in one go: Leave now takes him to another page a moment later
  const after = await page.evaluate(async () => {
    const w = window as unknown as { __said: string[]; __cancels: number; __last: { onend?: () => void } }, before = w.__cancels;
    [...document.querySelectorAll('button')].find((b) => /Leave now/.test(b.textContent ?? ''))!.click();
    await Promise.resolve(); await Promise.resolve(); w.__last.onend?.(); await Promise.resolve();
    return { said: w.__said, stopped: w.__cancels > before, words: document.body.innerText.includes('Another line') };
  });
  expect(after).toEqual({ said: ['One line.'], stopped: true, words: false });
});

for (const [when, ms, wait] of [['typed and pressed in one go', 700, 0], ['with the save already running', 1000, 450]] as const) {
  test(`F150: "Leave now" on a slow phone, ${when}: the page is hidden at once, and his words are there when he is back`, async ({ page }) => {
    await slowSave(page);
    const box = page.getByLabel('Write what you want'), save = page.getByRole('button', { name: 'Save to this phone' });
    await page.goto('/journal'); await expect(save).toBeEnabled();
    await page.evaluate((n) => { (window as unknown as { slow: number }).slow = n; }, ms);
    await box.fill('the last line before I had to go');
    if (wait) await page.waitForTimeout(wait);
    // in one go with the press: what the page shows in the next frame, while the save still runs
    const seen = await page.evaluate(async () => {
      ([...document.querySelectorAll('button')].find((b) => b.textContent === 'Leave now') as HTMLElement).click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return { at: location.pathname, boxes: document.querySelectorAll('textarea, input').length, words: document.querySelector('main')!.textContent!.trim(), title: document.title, help: !!document.querySelector('a[href="/help"]')?.checkVisibility({ visibilityProperty: true }) };
    });
    expect(seen).toEqual({ at: '/journal', boxes: 0, words: 'One moment…', title: "Men's Conference SA", help: true });
    await expect(page).not.toHaveURL(/journal/);
    await page.waitForLoadState();
    await page.goto('/journal'); await expect(save).toBeEnabled();
    await expect(box).toHaveValue('the last line before I had to go');
  });
}

test('F150: "Leave now" right after Save waits for the entry; a save that never ends holds him 2 seconds at most', async ({ page }) => {
  await slowSave(page);
  const box = page.getByLabel('Write what you want'), save = page.getByRole('button', { name: 'Save to this phone' }), leave = page.getByRole('button', { name: 'Leave now' });
  const slow = (n: number) => page.evaluate((x) => { (window as unknown as { slow: number }).slow = x; }, n);
  await page.goto('/journal'); await expect(save).toBeEnabled();
  await box.fill('an entry on its way');
  await expect(page.locator('main')).toHaveAttribute('data-draft', 'kept');
  await slow(700);
  await save.click(); await leave.click();
  await expect(page).not.toHaveURL(/journal/);
  await page.waitForLoadState();
  await page.goto('/journal'); await expect(save).toBeEnabled();
  await expect(page.locator('li', { hasText: 'an entry on its way' })).toHaveCount(1);
  await slow(600_000);
  await box.fill('this one never lands');
  const t = Date.now();
  await leave.click();
  await expect(page).not.toHaveURL(/journal/, { timeout: 10_000 });
  expect(Date.now() - t).toBeGreaterThan(1500);
});

/** G80: keeping his words takes a moment on a slow phone. `ms`: how much longer the encryption takes. */
const slowKeep = (page: Page, ms: number) => page.addInitScript((wait) => {
  const real = crypto.subtle.encrypt.bind(crypto.subtle);
  crypto.subtle.encrypt = async (...a: Parameters<typeof real>) => { await new Promise((ok) => setTimeout(ok, wait)); return real(...a); };
}, ms);

for (const [how, wait] of [['at once', 0], ['while the app is already keeping them', 450]] as const) test(`G80: on a slow phone, "Leave now" hides the page ${how} and still keeps his words`, async ({ page }) => {
  await slowKeep(page, 900);
  const box = page.getByLabel('Write what you want'), save = page.getByRole('button', { name: 'Save to this phone' });
  await page.goto('/journal'); await expect(save).toBeEnabled();
  await box.fill('QUOLL on a slow phone');
  await page.waitForTimeout(wait);
  // read in the page itself, right after the press: nobody near him sees his words while the phone finishes
  const seen = await page.evaluate(async () => {
    [...document.querySelectorAll('button')].find((b) => b.textContent === 'Leave now')!.click();
    await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)));
    return { boxes: document.querySelectorAll('textarea').length, text: document.body.innerText, title: document.title, help: !!document.querySelector('a[href="/help"]') };
  });
  expect(seen.boxes).toBe(0);
  expect(seen.text + seen.title).not.toMatch(/QUOLL|journal/i);
  expect(seen.help).toBe(true);
  await expect(page).not.toHaveURL(/journal/);
  await page.goto('/journal'); await expect(save).toBeEnabled();
  await expect(box).toHaveValue('QUOLL on a slow phone');
});

test('G80: Save and then "Leave now" on a slow phone: the entry is there; a phone that never finishes holds him two seconds, no more', async ({ page }) => {
  await slowKeep(page, 900);
  const box = page.getByLabel('Write what you want'), save = page.getByRole('button', { name: 'Save to this phone' });
  await page.goto('/journal'); await expect(save).toBeEnabled();
  await box.fill('kept as an entry');
  await save.click();
  await page.getByRole('button', { name: 'Leave now' }).click();
  await expect(page).not.toHaveURL(/journal/);
  await page.goto('/journal'); await expect(save).toBeEnabled();
  await expect(page.locator('li .text')).toHaveText(['kept as an entry']);
  await slowKeep(page, 60_000);
  await page.reload(); await expect(save).toBeEnabled();
  await box.fill('the phone hangs');
  const from = Date.now();
  await page.getByRole('button', { name: 'Leave now' }).click();
  await expect(page).not.toHaveURL(/journal/, { timeout: 4000 });
  expect(Date.now() - from).toBeLessThan(4000);
});
