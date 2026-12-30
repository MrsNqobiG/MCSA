import { readFile } from 'node:fs/promises';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F352 (PR-26, PR-28, PR-29, PR-30): his yes, a note written, signed and locked, what is added, his request, what he says is wrong, the answer,
 *  the file, and his yes taken back. Both sides at 320 px. What the database holds is sealed: tests/tier1/session-notes.test.ts. */
const clean = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('session notes, from his yes to the answer he gets', async ({ browser, baseURL }) => {
  test.setTimeout(120_000); const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: origin };
  const ec = await browser.newContext(VP), mc = await browser.newContext(VP), xc = await browser.newContext(VP);
  const { default: pg } = await import('pg'), db = process.env.PG_URL_OWNER ? new pg.Client({ connectionString: process.env.PG_URL_OWNER }) : null;
  try {
    const e = await ec.newPage(), m = await mc.newPage(), x = await xc.newPage(), pro = await signInAsSyntheticExpert(e); test.skip(!pro || !db, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN'); await db!.connect();
    const tag = Math.random().toString(36).slice(2, 10), man = 'sn_' + tag, other = 'sx_' + tag, secret = `synthetic: he sleeps badly ${tag}`;
    for (const [c, handle] of [[mc, man], [xc, other]] as const) expect((await c.request.post('/api/auth/signup', { headers: { origin }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const id = (await db!.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Mon', '08:00', now() - interval '2 hours', 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2 RETURNING id`, [man, pro])).rows[0].id as string;
    const main = (p: Page) => p.locator('main'), press = (p: Page, name: string) => submitForm(p, p.getByRole('button', { name })), note = `/expert/notes/${id}`;

    // before his yes there is nothing to write in
    await e.goto('/expert/bookings'); await e.locator('a[href="/expert/notes"]').click(); await expect(e.getByRole('heading', { name: 'Session notes', level: 1 })).toBeVisible(); await clean(e);
    await e.goto(note); await expect(main(e)).toContainText("He hasn't said yes to notes"); await expect(e.getByRole('button', { name: 'Sign and lock' })).toHaveCount(0); await clean(e);
    await m.goto('/bookings'); await m.locator('a[href="/bookings/notes"]').click(); await expect(main(m)).toContainText('May they keep notes?'); await clean(m);
    await press(m, 'Yes, they may keep notes'); await expect(main(m)).toContainText('You said yes to notes'); await clean(m);

    // a draft, then signed: it can't be changed, only added to
    await e.goto(note); await e.locator('#t0').fill(secret); await press(e, 'Save as a draft'); await expect(e.getByRole('status')).toContainText('not signed yet'); await expect(e.locator('#t0')).toHaveValue(secret); await clean(e);
    await m.reload(); await expect(main(m)).toContainText('one still being written'); await expect(main(m)).not.toContainText(secret);
    await press(e, 'Sign and lock'); await expect(e.getByRole('status')).toContainText('Signed and locked'); await expect(e.locator('#t0')).toHaveCount(0);
    await e.goto(note); await expect(main(e)).not.toContainText(secret); await press(e, 'Open the note'); await expect(main(e)).toContainText(secret); await clean(e);
    await e.locator('#words').fill(`synthetic: later ${tag}`); await press(e, 'Add and sign'); await expect(e.getByRole('status')).toContainText('Added and signed');

    // he asks; the professional gives; he reads it
    await m.goto('/bookings/notes'); await expect(main(m)).toContainText('1 signed note'); await expect(main(m)).not.toContainText(secret); await press(m, 'for my notes'); await expect(main(m)).toContainText('No answer yet'); await clean(m);
    await e.goto('/expert/notes'); await e.getByRole('link', { name: `${man} asked for his notes` }).click(); await expect(e.getByRole('heading', { name: 'He asked for his notes' })).toBeVisible(); await clean(e);
    await press(e, 'Give him his notes'); await expect(e.getByRole('status')).toContainText('He is told');
    await m.goto('/bookings/notes'); await m.locator('summary').first().click(); await expect(m.getByText(secret)).toBeVisible(); await expect(m.getByText(`synthetic: later ${tag}`)).toBeVisible(); await clean(m);

    // he says something is wrong; the reason it stays is beside the note for both
    await m.getByLabel('Is something wrong? Say what.').fill(`synthetic: I sleep well ${tag}`); await press(m, 'Send it to them'); await m.locator('summary').first().click(); await expect(main(m)).toContainText('You said something here is wrong. No answer yet.');
    await e.goto('/expert/notes'); await e.getByRole('link', { name: `${man} says a note is` }).click(); await press(e, 'Open what he wrote, and the note'); await expect(main(e)).toContainText(`synthetic: I sleep well ${tag}`); await clean(e);
    await e.getByLabel('Keep it.').check(); await e.locator('#words').fill(`synthetic: it is what he said that day ${tag}`); await press(e, 'Send the answer'); await expect(e.getByRole('status')).toContainText('He is told');
    await m.goto('/bookings/notes'); await m.locator('summary').first().click(); await expect(m.getByText(`synthetic: it is what he said that day ${tag}`)).toBeVisible(); await clean(m);

    // the file for his own practice records
    await e.goto('/expert/notes'); await e.getByRole('checkbox', { name: man }).check(); await clean(e);
    const [file] = await Promise.all([e.waitForEvent('download', { timeout: 30_000 }), e.getByRole('button', { name: 'Get the file' }).click()]);
    expect(file.suggestedFilename()).toBe('session-notes.txt'); const text = await readFile((await file.path())!, 'utf8'); for (const w of [secret, `synthetic: later ${tag}`, `synthetic: I sleep well ${tag}`]) expect(text).toContain(w);

    // another man, and a man at the professional's door, get nothing
    await x.goto('/bookings/notes'); await expect(main(x)).toContainText('No professional has written a note about you here.'); await expect(main(x)).not.toContainText(tag);
    for (const url of ['/expert/notes', note]) { const r = await mc.request.get(url, { maxRedirects: 0 }); expect([302, 303, 401, 403, 404], url).toContain(r.status()); expect(await r.text()).not.toContain(secret); }

    // his yes taken back: closed to the professional, still there for him
    await press(m, 'Stop: no more notes'); await expect(main(m)).toContainText('May they keep notes?'); await m.locator('summary').first().click(); await expect(m.getByText(secret)).toBeVisible();
    await e.goto(note); await expect(main(e)).toContainText('He took his yes back'); await expect(e.getByRole('button', { name: 'Open the note' })).toHaveCount(0); await clean(e);

    // F486: the professional leaves. The page doesn't let him ask somebody who can't answer, not even from a page he still had open
    await m.goto('/bookings/notes'); await m.locator('summary').first().click(); await m.getByLabel('Is something wrong? Say what.').first().fill('synthetic: too late');
    await db!.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE handle = $1`, [pro]);
    await press(m, 'Send it to them'); await expect(m.getByRole('alert')).toContainText('nobody can answer you here. Nothing was sent.');
    await expect(m.locator('[data-left]')).toContainText(`${pro} is not with MCSA now, so nobody can answer you here. If one is wrong, write to the team.`); await expect(m.getByRole('button', { name: 'Send it to them' })).toHaveCount(0); await clean(m);
    await m.locator('[data-left] a').click(); await expect(m).toHaveURL(/settings\/contact/);
  } finally { await db?.end(); await ec.close(); await mc.close(); await xc.close(); }
});
