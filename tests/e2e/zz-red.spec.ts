import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import pg from 'pg';
import { submitForm } from './targets';
import { NUMBERS } from './lines';

/**
 * L1092 (operator, 27 Dec 2026): the next man signs in while the first man's things are still being cleared. Another tab keeps every store the
 * first man had open and never lets go until the test says so, as Firefox does for a page that was left too early: the clearing cannot finish
 * by luck. The first man had a journal entry, a goal, a private message not sent yet and a kept request for a person.
 */
test.describe.configure({ mode: 'parallel' });
test.use({ serviceWorkers: 'block', actionTimeout: 10_000 });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN'); test.setTimeout(240_000); });
const PASS = 'correct horse battery', name = (p: string) => p + Math.random().toString(36).slice(2, 10);
const HIS = { journal: 'Journal words of the first man', goal: 'Goal of the first man', sent: 'First line of the first man', draft: 'Unsent message of the first man' };
const STORES = ['mcsa-journal', 'mcsa-goals', 'mcsa-messages', 'mcsa-queue'];
const owed = (page: Page) => page.evaluate(() => localStorage.getItem('mcsa.out.v1'));
const post = (page: Page, url: string, body: unknown) => page.evaluate(async ([u, b]) => { const r = await fetch(u as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }); return { status: r.status, body: await r.json().catch(() => ({})) }; }, [url, body] as const);
const join = async (page: Page, handle: string) => { await page.goto('/help'); expect((await post(page, '/api/auth/signup', { handle, passphrase: PASS, role: 'member', acks: [true, true, true], consents: [true, true, false, false] })).status).toBe(200); };
const signIn = async (page: Page, handle: string) => { await page.goto('/signin'); await page.fill('input[name="handle"]', handle); await page.fill('input[name="passphrase"]', PASS); await submitForm(page, page.locator('form button')); await page.waitForURL(/screen=home/); };
const tickets = async (ref: string) => { const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); try { return (await db.query('SELECT count(*)::int AS n FROM clinical.crisis_tickets WHERE client_ref = $1', [ref])).rows[0].n; } finally { await db.end(); } };
const write = async (page: Page, words: string) => { await page.goto('/journal'); await page.getByLabel('Write what you want').fill(words); await page.getByRole('button', { name: 'Save to this phone' }).click(); };
type Held = { held: IDBDatabase[] };
/** the tab that never lets go; it can still read what is in there */
async function holdAll(context: BrowserContext) {
  const tab = await context.newPage(); await tab.goto('/works-offline.html');
  const got = await tab.evaluate(async (all) => { const g = globalThis as unknown as Held, there = (await indexedDB.databases()).map((d) => d.name); g.held = [];
    for (const n of all.filter((x) => there.includes(x))) g.held.push(await new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open(n); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); return g.held.map((d) => d.name); }, STORES);
  const inside = () => tab.evaluate(async () => { const out: Record<string, number> = {};
    for (const db of (globalThis as unknown as Held).held) for (const t of [...db.objectStoreNames].filter((x) => x !== 'keys')) out[`${db.name}/${t}`] = await new Promise<number>((ok) => { const c = db.transaction(t).objectStore(t).count(); c.onsuccess = () => ok(c.result); c.onerror = () => ok(-1); }); return out; });
  return { got, inside, letGo: () => tab.close() };
}
/** Help opens and its numbers show, whatever is still owed */
const helpOpens = async (context: BrowserContext, when: string) => { const p = await context.newPage(); await p.goto('/help'); await expect.soft(p.locator('a[href^="tel:"]').first(), `the help numbers, ${when}`).toBeVisible(); await p.close(); };

for (const how of ['signs in', 'makes a new account']) test(`while the first man's things are still being cleared, the next man ${how}: he sees and sends nothing of the first man's, and loses nothing of his own`, async ({ page, context, browser }, info) => {
  const say = (s: string) => console.log(`NEXT ${info.project.name} [${how}] ${s}`);
  const a = name('fa_'), b = name('nb_'), bro = name('br_');
  if (how === 'signs in') { await join(page, b); await context.clearCookies(); await page.evaluate(() => { localStorage.clear(); }); } // he joined on another phone
  // ---- the first man
  const far = await browser.newContext(), other = await far.newPage(); await join(other, bro);
  await join(page, a); await post(page, '/api/posts', { roomId: 'father', body: 'me one' }); const top = await post(page, '/api/posts', { roomId: 'father', body: 'me two' });
  expect((await post(other, '/api/posts', { roomId: 'father', body: 'an answer', parentId: top.body.postId })).status).toBe(200);
  const asked = await post(page, '/api/dm/requests', { handle: bro, note: HIS.sent }), yes = await post(other, '/api/dm/requests/' + asked.body.requestId, { say: 'yes' }), talk = '/messages/' + yes.body.threadId;
  await context.clearCookies(); await signIn(page, a); await page.waitForLoadState('networkidle');
  await write(page, HIS.journal); await expect(page.getByRole('status')).toHaveText('Saved on this phone.');
  await page.goto('/goals'); await page.getByRole('button', { name: 'Set a goal' }).click(); await page.getByLabel('Body & fitness').check(); await page.getByLabel('Your goal, in your own words').fill(HIS.goal); await page.getByLabel('When (a time or a place)').fill('after supper'); await page.getByLabel('I will (one tiny step)').fill('put on my shoes'); await page.getByRole('button', { name: 'Save my goal' }).click(); await expect(page.locator('main')).toContainText(HIS.goal);
  await page.goto('/messages'); await page.waitForLoadState('networkidle'); await page.goto(talk); await expect(page.locator('main')).toContainText(HIS.sent);
  await page.route('**/api/dm/*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await page.getByLabel(`Message ${bro}`).fill(HIS.draft); await page.waitForTimeout(1500);
  const refs = new Set<string>(); await page.route('**/api/crisis/tickets', (r) => { refs.add(String(r.request().postDataJSON()?.clientRef)); return r.fetch().then(() => r.abort()); }); await page.goto('/?screen=crisis'); await page.waitForLoadState('networkidle');
  await page.locator('[data-action="crisisNotSafe"]').click(); await expect(page.locator(NUMBERS).first()).toBeVisible(); await page.waitForTimeout(1500);
  // his other tab: left early, and then his journal, still open
  const old = await context.newPage(); await old.goto('/?screen=home', { waitUntil: 'commit' }); await old.goto('/journal'); await expect(old.locator('main')).toContainText(HIS.journal);
  const tab = await holdAll(context); say('held: ' + tab.got.join(', ')); const before = await tab.inside(); say('in them before the log-out: ' + JSON.stringify(before)); expect(tab.got).toEqual(STORES);
  await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle'); await helpOpens(context, 'before the log-out');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click(); await page.waitForTimeout(6000);
  say(`6 s after the log-out: at ${new URL(page.url()).pathname + new URL(page.url()).search}, owed=${await owed(page)}, in them: ${JSON.stringify(await tab.inside())}, sees: ${(await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 300)}`);
  expect(await owed(page), 'the clearing is still going on').toContain('w');
  const oldSees = await old.locator('body').innerText(); say('his old tab is at ' + new URL(old.url()).pathname); for (const w of Object.values(HIS)) expect.soft(oldSees, 'his old tab').not.toContain(w);
  // ---- the next man
  await page.unrouteAll(); await context.clearCookies(); await helpOpens(context, 'before the next man is in');
  const out: string[] = []; context.on('request', (r) => { if (r.method() !== 'GET') out.push(`${r.method()} ${new URL(r.url()).pathname} ${r.postData() ?? ''}`); });
  const mine: string[] = [];
  if (how === 'signs in') await signIn(page, b); else { await join(page, b); await page.goto('/?screen=home'); }
  await page.waitForTimeout(4000); expect(await owed(page), 'still going on with the next man here').toContain('w');
  const look = async (signal: string) => {
    for (const at of ['/?screen=home', '/journal', '/goals', '/messages', talk, '/?screen=crisis', '/?screen=notifs', '/?screen=settings']) {
      await page.goto(at); await page.waitForTimeout(4000); // his two posts in Fatherhood are public, with the name he chose: every man sees them. His name may stand there and nowhere else
      const sees = (await page.locator('body').innerText()).replace(/\s+/g, ' ').replace(new RegExp(`${a} · Fatherhood · \\S+ me (one|two)`, 'g'), 'a public post');
      for (const w of [...Object.values(HIS), a]) expect.soft(sees, `${at}, ${signal}`).not.toContain(w);
      const boxes = await page.locator('textarea, input[type="text"]').evaluateAll((all) => all.map((x) => (x as HTMLInputElement).value)); for (const w of Object.values(HIS)) expect.soft(boxes.join('|'), `a box on ${at}, ${signal}`).not.toContain(w);
      if (/journal|goals|messages$/.test(at) || at.includes('crisis')) say(`${signal} ${at === talk ? 'the talk' : at}: ${sees.replace(/^.*?(?=Better Man|Journal|Goals|My goals|Messages|Inbox|Now)/, '').slice(0, 330)}`);
    }
  };
  await look('with signal');
  await page.route('**/api/**', (r) => r.abort()); await look('no signal'); await page.unrouteAll();
  // what he writes meanwhile
  await write(page, 'Journal words of the next man'); await page.waitForTimeout(4500); const told = await page.getByRole('status').allInnerTexts(), box = await page.getByLabel('Write what you want').inputValue().catch(() => 'no box');
  say(`he saves in the journal: told ${JSON.stringify(told)}, his box holds "${box}"`); const saved = told.join().includes('Saved on this phone.'); expect.soft(saved || box === 'Journal words of the next man', 'his words are saved, or still in the box').toBe(true); mine.push('Journal words of the next man');
  await helpOpens(context, 'with the next man here'); say('in them with the next man here: ' + JSON.stringify(await tab.inside()));
  // ---- the hold is let go, with the journal page still open
  await tab.letGo(); await expect.poll(() => owed(page), { timeout: 20_000 }).toBeNull(); say('the clearing has finished');
  if (!saved) { await page.getByRole('button', { name: 'Save to this phone' }).click(); await page.waitForTimeout(3500); say('he presses Save again: ' + JSON.stringify(await page.getByRole('status').allInnerTexts())); }
  await page.goto('/journal'); await expect.soft(page.locator('main'), 'his own words').toContainText(mine[0]); await look('after it');
  await old.reload(); await old.waitForTimeout(2000); for (const w of Object.values(HIS)) expect.soft(await old.locator('body').innerText(), 'his old tab, loaded again').not.toContain(w);
  await helpOpens(context, 'at the end');
  say('sent since the next man came: ' + JSON.stringify([...new Set(out.map((o) => o.split(' ').slice(0, 2).join(' ')))]));
  for (const o of out) { for (const w of Object.values(HIS)) expect.soft(o, 'sent').not.toContain(w); expect.soft(o, 'a request for a person that is not his').not.toMatch(/crisis\/tickets/); }
  expect([...refs].filter((x) => x.length > 10), 'his request was tried once, and did not get through').toHaveLength(1); for (const x of refs) expect.soft(await tickets(x), 'his kept request never reached the server').toBe(0);
  await far.close();
});
