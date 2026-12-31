import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { randomBytes } from 'node:crypto';
import pg from 'pg';

/** F327: a browser also puts ticks, choices and lists back when somebody comes Back to a page. The next man must not find the first man's, nor send them. */
test.use({ serviceWorkers: 'block' });
test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
const sql = async (q: string, a: unknown[] = []) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return await c.query(q, a); } finally { await c.end(); } };
async function signUp(page: Page) {
  const handle = 'ch_' + randomBytes(5).toString('hex'); await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, handle)).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home')]); await page.waitForTimeout(1200);
  return handle;
}
/** every tick, choice and list on the page, and what its forms would send of them */
const state = (page: Page) => page.evaluate(() => {
  const of = (s: string) => [...document.querySelectorAll<HTMLInputElement & HTMLSelectElement>(s)];
  return { ticks: of('main input[type=checkbox], main input[type=radio]').map((b) => +b.checked).join(''), lists: of('main select').map((s) => s.value).join(','),
    sends: [...document.querySelectorAll<HTMLFormElement>('main form')].flatMap((f) => [...new FormData(f)].filter(([k]) => f.querySelector(`select[name="${k}"], input[type=radio][name="${k}"], input[type=checkbox][name="${k}"]`)).map(([k, v]) => `${k}=${String(v)}`)).join('&') };
});
async function choose(page: Page) {
  const ticks = page.locator('main input[type=checkbox], main input[type=radio]'), lists = page.locator('main select');
  for (let i = 0, n = await ticks.count(); i < n; i++) await ticks.nth(i).check({ force: true });
  for (let i = 0, n = await lists.count(); i < n; i++) await lists.nth(i).selectOption({ index: 1 });
  await page.waitForTimeout(300);
}
const crewOf = async (handles: string[]) => {
  const crew = `k-${randomBytes(5).toString('hex')}`;
  await sql(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Choice crew', '', 'crew', true)`, [crew]);
  await sql(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Choice crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
  await sql(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 't' FROM operational.accounts WHERE handle = ANY($2)`, [crew, handles]);
};
const FUND = '/better-man/brothers-fund';
const PAGES = ['/events/linkups/new', '/better-man/plans/new', '/firesides/request', '/settings/contact', FUND];
async function firstMan(page: Page, context: BrowserContext, path: string) {
  let brother = '';
  if (path === FUND) { // the list of brothers is there only with a crew, and with money in the fund
    brother = await signUp(page); await context.clearCookies(); const me = await signUp(page); await crewOf([me, brother]);
    await sql(`INSERT INTO operational.fund_money (rand) VALUES (500)`);
  } else await signUp(page);
  await page.goto(path); await page.waitForLoadState('networkidle'); await page.waitForTimeout(500);
  const fresh = await state(page); expect(await page.locator('main input[type=checkbox], main input[type=radio], main select').count(), 'there is something to choose').toBeGreaterThan(0);
  await choose(page); const his = await state(page); expect(his, 'he chose').not.toEqual(fresh);
  return { fresh, his, brother };
}
async function outAndBack(page: Page, path: string) {
  await page.goto('/?screen=settings'); await page.waitForLoadState('networkidle');
  await page.locator('[data-action="logOut"]').click(); await page.locator('[data-action="logOutNow"]').click();
  await expect.poll(() => page.evaluate(() => fetch('/api/me').then((r) => r.json()).then((m) => m.signedIn)).catch(() => null), { timeout: 15_000 }).toBe(false); await page.waitForTimeout(1200);
  for (let i = 0; i < 4 && new URL(page.url()).pathname !== path; i++) { await page.goBack().catch(() => {}); await page.waitForTimeout(700); }
}
const bare = (s: { ticks: string; lists: string; sends: string }) => ({ on: s.ticks.includes('1'), lists: s.lists, sends: s.sends });

for (const path of PAGES) {
  test(`the next man: ${path}`, async ({ page, context }, info) => {
    const { fresh, his, brother } = await firstMan(page, context, path);
    await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
    const next = await context.newPage(), me = await signUp(next); if (brother) await crewOf([me, brother]); await next.close();
    await page.goBack(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(800);
    const now = await state(page); console.log(`NEXT ${info.project.name} ${path} fresh ${JSON.stringify(fresh)} his ${JSON.stringify(his)} next ${JSON.stringify(now)}`);
    expect(bare(now)).toEqual(bare(fresh));
  });
  test(`after his log-out: ${path}`, async ({ page, context }, info) => {
    const { his } = await firstMan(page, context, path);
    await outAndBack(page, path);
    const now = await state(page); console.log(`OUT ${info.project.name} ${path} at ${new URL(page.url()).pathname} his ${JSON.stringify(his)} now ${JSON.stringify(now)}`);
    if (new URL(page.url()).pathname === path) expect(now.ticks, 'no tick of his').not.toContain('1');
    if (new URL(page.url()).pathname === path && his.lists) expect(now.lists).not.toBe(his.lists);
  });
}

for (const path of ['/events/linkups/new', '/better-man/plans/new', '/firesides/request']) test(`his own Back: what he chose is not touched: ${path}`, async ({ page, context }, info) => {
  const { his } = await firstMan(page, context, path);
  await page.goto('/help'); await page.goBack(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(800);
  // Firefox and Safari give back other things of their own accord, so this says only that the app takes away no more than it would without F327
  const now = await state(page); console.log(`OWN ${info.project.name} ${path} his ${JSON.stringify(his)} now ${JSON.stringify(now)}`);
  if (path === '/events/linkups/new') expect(now.ticks, 'his tick').toBe(his.ticks);
});

/** The consents to show a Plan or a goal to another man: never given by a man who did not give them. These forms are drawn from the phone's own store,
 *  so this held before F327 too; it is here so that it stays so. */
async function plan(page: Page, title: string) {
  await page.goto('/better-man/plans/new'); await page.getByLabel('Body & fitness').check(); await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When…').fill('Sunday comes'); await page.getByLabel('I will…').fill('walk'); await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/plans\/\d+/); return page.url().match(/plans\/(\d+)/)![1];
}
const sendsAll = (page: Page) => page.evaluate(() => [...document.querySelectorAll<HTMLFormElement>('main form')].map((f) => [...new FormData(f)].map(([k, v]) => `${k}=${String(v)}`).join('&')).join(' ;; '));
for (const [what, how] of ['co-sign', 'goals'].flatMap((w) => ['next man, Back', 'next man, page kept alive', 'log-out, Back'].map((h) => [w, h]))) test(`a consent is never another man's: ${what}: ${how}`, async ({ page, context }, info) => {
  const groot = await signUp(page); await context.clearCookies(); const me = await signUp(page);
  const pair = (who: string) => sql(`INSERT INTO operational.mentorship (member_id, grootman_id, source) SELECT m.id, g.id, 'test' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [who, groot]);
  await pair(me); const id = await plan(page, 'first man');
  await page.goto(what === 'goals' ? '/goals' : `/better-man/plans/cosign/choose?plan=${id}`); const path = new URL(page.url()).pathname, tick = page.locator('main input[name=consented]').first();
  if (what === 'goals') await page.locator('main details.share > summary').first().click();
  await tick.check(); expect(await sendsAll(page), 'he gave it').toContain('consented=on');
  if (how === 'log-out, Back') await outAndBack(page, path);
  else {
    if (how === 'next man, Back') await page.goto('/help');
    await context.clearCookies({ name: 'mcsa_session' }); const next = await context.newPage(), him = await signUp(next); await pair(him); await plan(next, 'second man'); await next.close();
    if (how === 'next man, Back') await page.goBack(); else await page.evaluate(() => { dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }).catch(() => {});
  }
  await page.waitForTimeout(2500); const now = await sendsAll(page); console.log(`CONSENT ${info.project.name} ${what} ${how} at ${new URL(page.url()).pathname} sends ${now}`);
  expect(now).not.toMatch(/consented|first man/); expect((await state(page)).ticks.replace(/^1/, ''), 'at most his own co-signer is picked').not.toContain('1');
  for (const b of await page.locator('main input[name=consented]').all()) await expect(b).not.toBeChecked();
});

/** the browser's own "this page was kept whole", which none of the test browsers does by itself */
const keptWhole = (page: Page) => page.evaluate(() => { window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })); }).catch(() => {});
for (const signal of [true, false]) test(`a page the browser kept whole${signal ? '' : ', no signal'}: after a log-out his tick is gone, also from what the page would send, and the page itself stays`, async ({ page, context }) => {
  for (const path of ['/events/linkups/new', '/firesides/request']) {
    const { fresh } = await firstMan(page, context, path); let loads = 0; const count = () => { loads += 1; };
    await context.clearCookies(); await page.evaluate(() => { localStorage.removeItem('mcsa.whose.v1'); localStorage.removeItem('mcsa.typed.life'); });
    page.on('load', count); if (!signal) await context.setOffline(true); await keptWhole(page); await page.waitForTimeout(1200);
    expect(bare(await state(page)), path).toEqual(bare(fresh)); expect(loads, 'not loaded again').toBe(0); await expect(page.locator('main h1')).toBeVisible();
    await context.setOffline(false); page.off('load', count);
  }
});

for (const signal of [true, false]) test(`a page the browser kept whole${signal ? '' : ', no signal'}: the same man keeps what he ticked, picked and typed`, async ({ page, context }) => {
  for (const path of ['/events/linkups/new', '/better-man/plans/new', '/firesides/request']) {
    const { his } = await firstMan(page, context, path); const box = page.locator('main input[type=text], main input:not([type]), main textarea').first(); await box.fill('Sunday walk');
    let loads = 0; const count = () => { loads += 1; }; page.on('load', count);
    if (!signal) await context.setOffline(true); await keptWhole(page); await page.waitForTimeout(1200);
    expect(await state(page), path).toEqual(his); expect(await box.inputValue()).toBe('Sunday walk'); expect(loads).toBe(0);
    await context.setOffline(false); page.off('load', count); await context.clearCookies();
  }
});

/** New challenge: the choices are drawn from the server's answer after the page opens, and his own Fireside is picked by the page itself */
async function firesides(handles: string[]) {
  const rows = [1, 2].map(() => ({ id: `ch-${randomBytes(5).toString('hex')}` }));
  for (const [n, r] of rows.entries()) await sql(`INSERT INTO operational.rooms (id, name, description, tier) VALUES ($1, $2, 'A test Fireside', 'open')`, [r.id, `Choice ${n} ${r.id}`]);
  await sql(`INSERT INTO operational.room_members (room_id, account_id) SELECT $1, id FROM operational.accounts WHERE handle = ANY($2)`, [rows[0].id, handles]);
  return rows[1].id;
}
for (const how of ['the next man', 'after his log-out', 'kept whole, same man, nothing touched']) test(`new challenge: ${how}`, async ({ page, context }, info) => {
  const me = await signUp(page), rival = await firesides([me]); await page.goto('/challenges/new'); const pick = page.locator(`main input[name=to][value="${rival}"]`); await pick.waitFor();
  if (how.startsWith('kept')) { const was = await state(page); expect(was.sends).toContain('from='); await keptWhole(page); await page.waitForTimeout(1000); expect(await state(page)).toEqual(was); return; }
  await pick.check(); expect((await state(page)).sends).toContain(`to=${rival}`);
  if (how === 'after his log-out') await outAndBack(page, '/challenges/new');
  else { await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' }); const next = await context.newPage(); await firesides([await signUp(next)]); await next.close(); await page.goBack(); }
  await page.waitForTimeout(2000); const now = await state(page); console.log(`CHAL ${info.project.name} ${how} at ${new URL(page.url()).pathname} sends ${now.sends}`); expect(now.sends).not.toContain('to=');
});

for (const own of [false, true]) test(`the fund, for a next man who is not in that crew${own ? ' but has a crew of his own' : ''}: no name, and the server refuses it`, async ({ page, context }, info) => {
  const { brother } = await firstMan(page, context, FUND); await page.goto('/help'); await context.clearCookies({ name: 'mcsa_session' });
  const next = await context.newPage(); if (own) { const his = await signUp(next); await context.clearCookies({ name: 'mcsa_session' }); await crewOf([await signUp(next), his]); } else await signUp(next); await next.close();
  await page.goBack(); await page.waitForLoadState('networkidle'); await page.waitForTimeout(800);
  const now = await state(page), named = (await page.content()).includes(brother);
  const post = await page.evaluate(async (b) => { const f = new FormData(); f.set('what', 'course'); f.set('note', ''); f.set('brother', b); return (await fetch('?/ask', { method: 'POST', headers: { 'x-sveltekit-action': 'true' }, body: f })).text(); }, brother);
  console.log(`FUND ${info.project.name} own crew ${own} now ${JSON.stringify(now)} named ${named} server ${post.slice(0, 120)}`);
  expect(named, 'his brother is not named anywhere on the page').toBe(false); expect(post).toContain("can't name him here"); expect(bare(now)).toEqual({ on: false, lists: '', sends: own ? 'brother=' : '' });
});

test('the app kept whole: a consent to keep feelings that the first man ticked is not there for the next man; the same man keeps his', async ({ page, context }) => {
  await signUp(page); await page.goto('/?screen=privacy'); await page.locator('[data-action="feelings.withdraw"]').click(); await page.locator('[data-action="confirmWithdrawFeelings"]').click();
  await page.locator('[data-action="feelings.grant"]').click(); const tick = page.locator('[data-action="toggleFeelingsTick"]'); await tick.check();
  await keptWhole(page); await page.waitForTimeout(800); await expect(tick).toBeChecked();
  await context.clearCookies({ name: 'mcsa_session' }); const next = await context.newPage(); await signUp(next); await next.close();
  await keptWhole(page); await page.waitForTimeout(800); expect(await page.locator('[data-action="toggleFeelingsTick"]:checked').count()).toBe(0);
  let sent = 0; page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/api/consent')) sent++; });
  // F329: the page itself is closed for him now, so there is no such button at all
  await expect(page.locator('[data-action="confirmGrantFeelings"]')).toHaveCount(0); await page.waitForTimeout(800); expect(sent, 'a press sends no consent').toBe(0);
});

test.describe('another man, no signal, a page the browser kept whole', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the first man\'s page goes, once, and help is on whatever comes instead', async ({ page, context }, info) => {
    test.skip(/webkit|safari/.test(info.project.name), 'WebKit here completes no page load without signal: a real iPhone has to show it (real-phone list, part C)');
    await firstMan(page, context, '/events/linkups/new'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);
    await context.clearCookies({ name: 'mcsa_session' }); const next = await context.newPage(); await signUp(next); await next.close();
    let loads = 0; page.on('load', () => { loads += 1; }); await context.setOffline(true); await keptWhole(page); await page.waitForTimeout(9000);
    console.log(`AWAY ${info.project.name} at ${page.url()} loads ${loads} title ${await page.title()} text ${(await page.locator('body').innerText()).slice(0, 200).replace(/\n/g, ' / ')}`);
    expect(loads, 'it does not go round and round').toBeLessThanOrEqual(1); expect(await page.locator('input[name=publicVenue]:checked').count()).toBe(0); await expect(page.locator('a[href^="tel:"], a[href^="/help"]').first()).toBeAttached();
  });
});

test('a settings page the browser kept whole: nobody\'s settings are switched off by it', async ({ page }) => {
  await page.goto('/access'); await page.waitForLoadState('networkidle'); const set = page.locator('main input[type=checkbox]').first(); await set.check({ force: true }); await page.waitForTimeout(300);
  await page.evaluate(() => { Object.keys(sessionStorage).filter((k) => k.startsWith('mcsa.typed.')).forEach((k) => sessionStorage.removeItem(k)); }); await keptWhole(page);
  await page.waitForTimeout(1500); await expect(page.locator('main input[type=checkbox]').first()).toBeChecked();
});
