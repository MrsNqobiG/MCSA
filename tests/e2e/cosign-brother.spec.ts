import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';

/** F12 through the real screens (N116, BM-07, N117, BM-08): ask a crew brother, he suggests a line, it is used, he co-signs; another passes. */
test.use({ viewport: { width: 320, height: 640 } });
const VP = { viewport: { width: 320, height: 640 } };
async function signUp(ctx: BrowserContext, origin: string, handle: string) {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
}
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
};
async function startPlan(page: Page, origin: string, title: string, will = 'walk with my son'): Promise<string> {
  await page.goto(`${origin}/better-man/plans/new`);
  await page.getByLabel('Body & fitness').check();
  await page.getByLabel('Your goal, in your own words').fill(title);
  await page.getByLabel('When…').fill(will.length > 100 ? 'y'.repeat(200) : 'Sunday comes');
  await page.getByLabel('I will…').fill(will);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
  await expect(page).toHaveURL(/\/better-man\/plans\/\d+/);
  return page.url().match(/plans\/(\d+)/)![1];
}

test('a crew brother backs a Plan: ask, seen, a line he uses, co-signed; then one who passes', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [ha, hb, hc] = [`ka_${tag}`, `kb_${tag}`, `kc_${tag}`];
  const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const crew = `k-${randomBytes(5).toString('hex')}`;
  try {
    // the worker is off here: it sometimes carried the request past the pretend outage below (F21, 1 run in 8)
    const [ca, cb, cc] = await Promise.all([0, 1, 2].map(() => browser.newContext({ ...VP, ignoreHTTPSErrors: true, serviceWorkers: 'block' })));
    await signUp(ca, origin, ha); await signUp(cb, origin, hb); await signUp(cc, origin, hc);
    const [a, b, c] = await Promise.all([ca, cb, cc].map((x) => x.newPage()));

    // no crew yet: he is told why, and where to find one
    const id = await startPlan(a, origin, 'Be a better father');
    await a.goto(`${origin}/better-man/plans/cosign/choose?plan=${id}`);
    await expect(a.locator('main')).toContainText('To ask a brother, you need to be in a crew with him.');
    await clean(a);
    await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Cosign crew', '', 'crew', true)`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Cosign crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1::text, 3, 8), '01', 'GH')), 't', 0, 960)`, [crew]);
    await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) SELECT $1, id, 't' FROM operational.accounts WHERE handle = ANY($2)`, [crew, [ha, hb, hc]]);

    await a.reload();
    await a.getByRole('radio', { name: hb }).check();
    await a.getByRole('checkbox', { name: 'Yes, show him these three things.' }).check();
    await clean(a);
    // the answer is lost: he keeps the page and his pick, and is told
    await a.route('**/cosign/choose?/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await a.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(a.getByRole('alert')).toHaveText("We can't tell if that was saved. Check before you press it again."); await expect(a.getByRole('alert'), 'the button he pressed is far below it').toBeInViewport(); await expect(a.getByRole('alert')).toBeFocused(); await expect(a.getByRole('radio', { name: hb })).toBeChecked(); await clean(a);
    // refused in words: said at the top, and he is taken there too, the second time as well
    await a.unroute('**/cosign/choose?/**'); await a.route('**/cosign/choose?/**', (r) => (r.request().method() === 'POST' ? r.fulfill({ json: { type: 'failure', status: 400, data: '[{"message":1},"Refused, for this test."]' } }) : r.continue()));
    for (let i = 0; i < 2; i++) { await a.getByRole('button', { name: 'Send', exact: true }).click(); await expect(a.getByRole('alert')).toHaveText('Refused, for this test.'); await expect(a.getByRole('alert')).toBeFocused(); await expect(a.getByRole('alert')).toBeInViewport(); }
    await a.route('**/cosign/choose?/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue())); await a.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(a.getByRole('alert')).toHaveText("We can't tell if that was saved. Check before you press it again."); // before the signal is back, or that same press could still go
    await a.unroute('**/cosign/choose?/**'); await a.getByRole('button', { name: 'Check now' }).click(); await expect(a.getByRole('alert')).toHaveText('Checked. What you see here is up to date.');
    // gate 19, 15: while this press is on its way, the answer to an earlier one is not shown as if it were the answer to this one
    let go = () => {}; const waits = new Promise<void>((ok) => { go = ok; }); await a.route('**/cosign/choose?/**', async (r) => { await waits; await r.continue(); });
    await a.getByRole('button', { name: 'Send', exact: true }).click(); await expect(a.getByText('Checked. What you see here')).toHaveCount(0); await expect(a.getByText('Refused, for this test.')).toHaveCount(0); go();
    await expect(a.locator('main[data-screen-code="BM-07"]')).toContainText(`Sent to ${hb}.`);
    await expect(a.getByText('Status: waiting')).toBeVisible();
    await clean(a);

    await a.goto(`${origin}/cosign`); await expect(a.locator('html[data-ready]')).toBeAttached(); await a.route('**/cosign?/takeBack', (r) => r.abort()); await a.getByRole('button', { name: /Take it back/ }).click();
    await expect(a.getByRole('alert')).toBeFocused(); await expect(a.getByRole('alert')).toHaveText("We can't tell if that was saved. Check before you press it again."); await clean(a);
    const two = await ca.newPage(); await two.goto(`${origin}/cosign?left=1`); await expect(two.locator('html[data-ready]')).toBeAttached(); await two.route('**/cosign?/takeBack', (r) => r.fulfill({ json: { type: 'failure', status: 503, data: '[{"message":1},"Refused, for this test."]' } }));
    await two.getByRole('button', { name: /Take it back/ }).click(); await expect(two.locator('#asks-said')).toHaveText('Refused, for this test.'); await two.unroute('**/cosign?/takeBack'); await two.route('**/cosign?/takeBack', () => {});
    await two.getByRole('button', { name: /Take it back/ }).click(); await expect(two.getByRole('button', { name: /^Sending/ })).toBeVisible(); await expect(two.getByText('Refused, for this test.')).toHaveCount(0); await expect(two.getByText('The Plan is deleted from this phone')).toHaveCount(0); await two.close();
    // no answer at all: after 15 seconds he is taken to the same line, not left on a button far below it
    const slow = await ca.newPage(); await slow.clock.install(); await slow.route('**/cosign?/takeBack', () => {}); await slow.goto(`${origin}/cosign`); await expect(slow.locator('html[data-ready]')).toBeAttached(); await slow.getByRole('button', { name: /Take it back/ }).click(); await expect(slow.getByRole('button', { name: /^Sending/ })).toBeVisible(); await slow.clock.runFor(15_100); await expect(slow.getByRole('alert')).toBeFocused(); await slow.close();
    await a.unroute('**/cosign?/takeBack'); await a.goto(`${origin}/better-man/plans/cosign/sent?plan=${id}`);

    await b.goto(`${origin}/cosign`);
    await clean(b);
    await b.getByRole('link', { name: /Be a better father/ }).click();
    await expect(b.getByRole('heading', { name: `${ha} asked you to back a Plan` })).toBeVisible();
    await clean(b);
    // it is his alone: another man in the same crew gets nothing
    const url = b.url();
    expect((await c.goto(url))?.status()).toBe(404);
    // the share's own number from another man, the backer, a stranger or nobody deletes nothing
    const share = new URL(url).pathname.split('/').pop();
    for (const who of [cb, cc]) expect((await who.request.delete(`${origin}/api/cosign/${share}`, { headers: { origin } })).status()).toBe(404);
    expect((await ca.request.delete(`${origin}/api/cosign/not-a-number`, { headers: { origin } })).status()).toBe(404);
    const out = await browser.newContext({ ignoreHTTPSErrors: true });
    expect((await out.request.delete(`${origin}/api/cosign/${share}`, { headers: { origin } })).status()).toBe(401);
    await out.close();
    await a.reload();
    await expect(a.getByText('Status: he has seen it')).toBeVisible();
    await b.getByLabel('Suggest a tweak (one line)').fill('walk with my son and leave the phone');
    await b.getByRole('button', { name: 'Send the suggestion' }).click();
    await expect(b.locator('#n117-said')).toBeFocused();

    await a.goto(`${origin}/better-man/plans/cosign/answer?plan=${id}`);
    await expect(a.locator('main')).toContainText(`${hb} suggests:`);
    await clean(a);
    await a.getByRole('button', { name: 'Use it' }).click();
    await expect(a.getByText('When Sunday comes, I will walk with my son and leave the phone.')).toBeVisible();
    await b.reload();
    await b.getByRole('button', { name: 'Co-sign', exact: true }).click();
    await expect(b.locator('main')).toHaveAttribute('data-answer', 'cosigned');
    await a.goto(`${origin}/better-man/plans/cosign/answer?plan=${id}`);
    await expect(a.getByText(`Co-signed by ${hb}. Respect.`)).toBeVisible();

    // a second Plan: he changes his mind about whom to ask, and the second man passes
    const id2 = await startPlan(a, origin, 'Save a little');
    await a.goto(`${origin}/better-man/plans/cosign/choose?plan=${id2}`);
    await a.getByRole('radio', { name: hb }).check();
    await a.getByRole('checkbox').check();
    await a.getByRole('button', { name: 'Send', exact: true }).click();
    await a.getByRole('button', { name: 'Change co-signer' }).click();
    await a.getByRole('radio', { name: hc }).check();
    await a.getByRole('checkbox').check();
    await a.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(a.locator('main')).toContainText(`Sent to ${hc}.`);
    await b.goto(`${origin}/cosign`);
    await expect(b.locator('main')).not.toContainText('Save a little');
    await c.goto(`${origin}/cosign`);
    await c.getByRole('link', { name: /Save a little/ }).click();
    await c.getByRole('button', { name: 'Not me this time' }).click();
    await expect(c.locator('main')).toHaveAttribute('data-answer', 'declined');
    await a.goto(`${origin}/better-man/plans/cosign/answer?plan=${id2}`);
    await expect(a.locator('main')).toContainText(`${hc} can't co-sign this one. Your Plan carries on.`);
    await a.getByRole('link', { name: 'Pick someone else' }).click();
    await expect(a.getByRole('radio', { name: hb })).toBeVisible();

    // a long step can be sent; a failed answer keeps the brother's words; deleting the Plan takes the copy back
    const id3 = await startPlan(a, origin, 'Read more', 'x'.repeat(200));
    await a.goto(`${origin}/better-man/plans/cosign/choose?plan=${id3}`);
    await a.getByRole('radio', { name: hb }).check();
    await a.getByRole('checkbox').check();
    await a.getByRole('button', { name: 'Send', exact: true }).click();
    await expect(a.locator('main')).toContainText(`Sent to ${hb}.`);
    await b.goto(`${origin}/cosign`);
    await b.getByRole('link', { name: /Read more/ }).click();
    await b.route('**/cosign/**', (r) => (r.request().method() === 'POST' ? r.abort() : r.fallback()));
    await b.getByLabel('Suggest a tweak (one line)').fill('ten pages a night');
    await b.getByRole('button', { name: 'Send the suggestion' }).click();
    await expect(b.getByRole('alert')).toContainText("can't say if that went through");
    await expect(b.getByLabel('Suggest a tweak (one line)')).toHaveValue('ten pages a night');
    await b.unroute('**/cosign/**');
    await a.goto(`${origin}/better-man/plans/${id3}`);
    await a.getByRole('button', { name: 'Delete', exact: true }).click();
    await a.getByRole('button', { name: 'Yes, delete it' }).click();
    await expect(a).toHaveURL(/\/better-man\/plans$/);
    expect((await b.reload())?.status()).toBe(404);

    // the same from /goals: the page itself never holds a goal's words (the phone keeps it past a log-out); a failed take-back says so
    const shareIt = async (t: string) => {
      const pid = await startPlan(a, origin, t);
      await a.goto(`${origin}/better-man/plans/cosign/choose?plan=${pid}`);
      await a.getByRole('radio', { name: hb }).check();
      await a.getByRole('checkbox').check();
      await a.getByRole('button', { name: 'Send', exact: true }).click();
      await expect(a.locator('main')).toContainText(`Sent to ${hb}.`);
    };
    const drop = async (t: string) => {
      await a.goto(`${origin}/goals`);
      await a.getByRole('button', { name: `Delete the goal: ${t}` }).click();
      await a.getByRole('button', { name: 'Yes, delete this goal' }).click();
    };
    await shareIt('Fix the gate'); await shareIt('Paint the wall'); await shareIt('Mend the roof');
    // F131: he deletes before the page's first look at his copies has come back: the copy is still taken back, not skipped in silence
    let held = 0;
    await a.route('**/api/cosign', async (r) => { if (held++ === 0) await new Promise((ok) => setTimeout(ok, 4000)); await r.fallback(); });
    await drop('Mend the roof');
    await expect(a.getByRole('status')).toHaveText('Goal deleted, and the copy you shared is taken back.');
    await a.unroute('**/api/cosign');
    const html = await (await ca.request.get(`${origin}/goals`)).text();
    expect(html).not.toContain('Fix the gate');
    expect(html).not.toContain(ha);
    await drop('Fix the gate');
    await expect(a.getByRole('status')).toHaveText('Goal deleted, and the copy you shared is taken back.');
    await a.goto(`${origin}/goals`);
    await expect(a.getByRole('button', { name: 'Delete the goal: Paint the wall' })).toBeVisible();
    await a.route('**/api/cosign/*', (r) => r.abort());
    await a.getByRole('button', { name: 'Delete the goal: Paint the wall' }).click();
    await a.getByRole('button', { name: 'Yes, delete this goal' }).click();
    await expect(a.getByRole('status')).toHaveText('Goal deleted from this phone. If you shared it, that copy may still be there.');
    await a.unroute('**/api/cosign/*');
    await a.getByRole('link', { name: 'See the copies other men have' }).click();
    await expect(a.locator('main')).not.toContainText('Fix the gate');
    await a.getByRole('button', { name: 'Take it back: Paint the wall' }).click();
    await expect(a.locator('main')).not.toContainText('Paint the wall');

    // with the phone's Plans gone (a log-out, a new phone) the copies are still his to take back
    await a.evaluate(() => new Promise((ok) => { indexedDB.deleteDatabase('mcsa-goals').onsuccess = ok; }));
    await a.goto(`${origin}/cosign`);
    await clean(a);
    await a.getByRole('button', { name: 'Take it back: Be a better father' }).click();
    await expect(a.locator('#asks-said')).toBeFocused();
    await expect(a.locator('main')).not.toContainText('Be a better father');
    expect((await b.goto(url))?.status()).toBe(404);
  } finally {
    await owner.query(`DELETE FROM operational.rooms WHERE id = $1`, [crew]);
    await owner.end();
  }
});
