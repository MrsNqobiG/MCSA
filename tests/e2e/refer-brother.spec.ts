import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { settled } from './targets';

/** F386 (N110, HP-29, PF-07): a man sends a professional's card to a brother, with signal and without; the brother opens it. Synthetic people. */
test.use({ contextOptions: { reducedMotion: 'reduce' }, viewport: { width: 320, height: 640 } });
const clean = async (page: Page) => {
  await page.waitForLoadState(); await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test("a professional's card goes to a brother, waits with no signal, lands once, and says nothing of the sender's sessions", async ({ browser, baseURL }) => {
  test.setTimeout(150_000); test.skip(!process.env.PG_URL_OWNER, 'NO OWNER DATABASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), headers = { origin: baseURL! }; await db.connect();
  const all = await Promise.all([0, 1, 2].map(() => browser.newContext({ ignoreHTTPSErrors: true, baseURL, reducedMotion: 'reduce', viewport: { width: 320, height: 640 } }))), [mc, bc, xc] = all;
  try {
    const name = (p: string) => p + randomBytes(5).toString('hex'), man = name('rm_'), bro = name('rb_'), pro = name('rp_'), other = name('rq_');
    for (const [c, handle, role] of [[mc, man, 'member'], [bc, bro, 'member'], [xc, pro, 'expert'], [xc, other, 'expert']] as const)
      expect((await c.request.post('/api/auth/signup', { headers, data: { handle, passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] } })).status()).toBe(200);
    await xc.clearCookies(); // the third phone belongs to nobody
    const id = async (h: string) => (await db.query('SELECT id FROM operational.accounts WHERE handle = $1', [h])).rows[0].id as string;
    for (const h of [pro, other]) {
      await db.query("UPDATE operational.accounts SET expert_status = 'verified' WHERE handle = $1", [h]);
      await db.query("INSERT INTO operational.expert_profiles (account_id, profession, years_band) VALUES ($1, 'Social worker', '1–3')", [await id(h)]);
    }
    const t = (await db.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid,$2::uuid), GREATEST($1::uuid,$2::uuid), $1) RETURNING id', [await id(man), await id(bro)])).rows[0].id as string;
    const booking = (await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) VALUES ($1, $2, 'Call', 'Mon', '09:00', now() - interval '1 day', 'confirmed') RETURNING id`, [await id(man), await id(pro)])).rows[0].id as string;

    // from "How was it?" to the card
    const m = await mc.newPage(); await m.goto(`/bookings/after?id=${booking}`); await m.getByRole('link', { name: 'Refer a brother' }).click(); await expect(m).toHaveURL(new RegExp(`/pros/${pro}$`));
    await expect(m.getByRole('heading', { level: 1 })).toHaveText(pro); await expect(m.locator('main')).toContainText('No session details are shared.'); await clean(m);
    await m.getByRole('button', { name: 'Send to a brother' }).click(); await expect(m.getByLabel('Which brother?')).toHaveValue(t); await clean(m);
    await m.getByRole('button', { name: 'Send', exact: true }).click(); await expect(m.locator('#sent')).toHaveText(`Sent to ${bro}.`); await expect(m.locator('#sent')).toBeFocused();
    const rows = async (card: string) => (await db.query('SELECT body FROM operational.dm_messages WHERE thread_id = $1 AND card = $2', [t, card])).rows.map((r) => r.body as string);
    expect(await rows(`pro:${pro}`)).toEqual(["Here is a professional on Men's Conference SA. Their card is below."]);

    // the brother sees the card, never that the sender had a session
    const b = await bc.newPage(); await b.goto(`/messages/${t}`); const card = b.locator('[data-share-card="pro"]'); await expect(card).toHaveText(`See ${pro}, a professional`);
    expect(await (await bc.request.get(`/api/dm/${t}`)).text()).not.toContain(booking); await clean(b);
    await card.click(); await expect(b.getByRole('heading', { level: 1 })).toHaveText(pro); await expect(b.getByRole('link', { name: 'Book on MCSA' })).toBeVisible(); await expect(b.locator('main')).not.toContainText(man);

    // no signal: it waits on his phone, then lands once
    await m.goto(`/pros/${other}`); await m.getByRole('button', { name: 'Send to a brother' }).click(); await expect(m.getByLabel('Which brother?')).toBeVisible();
    await m.route('**/api/dm/*', (r) => r.abort()); await m.getByRole('button', { name: 'Send', exact: true }).click(); await expect(m.locator('#sent')).toContainText('Not sent yet.'); expect(await rows(`pro:${other}`)).toEqual([]);
    await m.unrouteAll(); await m.getByRole('link', { name: 'Open the conversation' }).click(); await expect.poll(async () => (await rows(`pro:${other}`)).length).toBe(1); await m.reload(); await expect(m.locator('[data-share-card="pro"]')).toHaveCount(2); expect(await rows(`pro:${other}`)).toHaveLength(1);

    // F437: a card kept with no signal for one who leaves before it goes: he is told why, it is not tried for ever, and his next message still goes
    await m.goto(`/pros/${pro}`); await m.getByRole('button', { name: 'Send to a brother' }).click(); await expect(m.getByLabel('Which brother?')).toBeVisible();
    await m.route('**/api/dm/*', (r) => r.abort()); await m.getByRole('button', { name: 'Send', exact: true }).click(); await expect(m.locator('#sent')).toContainText('Not sent yet.');
    await db.query("UPDATE operational.accounts SET expert_status = 'pending' WHERE handle = $1", [pro]); await m.unrouteAll(); await m.getByRole('link', { name: 'Open the conversation' }).click();
    await expect(m.getByText("Not sent. This professional can't be booked on MCSA now.").first()).toBeVisible();
    await m.getByLabel(`Message ${bro}`).fill('synthetic: the next words'); await m.getByRole('button', { name: 'Send', exact: true }).click(); await expect(m.locator('#dm-write')).toHaveText('Sent.');
    expect((await db.query("SELECT 1 FROM operational.dm_messages WHERE thread_id = $1 AND body = 'synthetic: the next words'", [t])).rowCount).toBe(1); expect(await rows(`pro:${pro}`)).toHaveLength(1);
    await db.query("UPDATE operational.accounts SET expert_status = 'verified' WHERE handle = $1", [pro]);

    // anybody may open the address; signed out he can't send. The one who isn't there says so, and the server refuses such a card
    const x = await xc.newPage(); await x.goto(`/pros/${pro}`); await expect(x.getByRole('link', { name: 'Sign in to send it to a brother' })).toBeVisible();
    await x.evaluate(() => localStorage.setItem('mcsa.theme.v1', 'dark')); await x.reload(); await clean(x);
    await db.query('UPDATE operational.accounts SET deletion_requested_at = now() WHERE handle = $1', [other]);
    await x.goto(`/pros/${other}`); await expect(x.getByRole('heading', { level: 1 })).toHaveText('This professional is not on MCSA now'); await clean(x);
    const say = (c: string) => mc.request.post(`/api/dm/${t}`, { headers, data: { body: 'x', card: c } });
    expect((await say(`pro:${other}`)).status()).toBe(409); expect((await say(`pro:${bro}`)).status()).toBe(409); expect((await say('pro:../help')).status()).toBe(400);
    expect((await mc.request.post('/api/posts', { headers, data: { roomId: 'father', body: 'x', card: `pro:${pro}` } })).status()).toBe(400);
  } finally { await Promise.all(all.map((c) => c.close())); await db.end(); }
});
