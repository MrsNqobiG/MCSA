import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { signInAsDemoModerator, submitForm } from './targets';

/**
 * L362: the verification queue shows no registration number until the verifier asks for ONE. The queue's markup and
 * its page data carry no number; "Show registration number for <handle>" reveals that expert's number (through the
 * decryption guard, logged with the queue's reason); and the expert's own "Who has seen my record" lists the read.
 * Needs the database and SEED_MOD_PASSPHRASE.
 */
const REG = 'SYNTHETIC 4242';
const REG2 = 'SYNTHETIC 9191';
const post = (page: Page, path: string, body: unknown) => page.evaluate(async ([p, b]) => (await fetch(p as string, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) })).status, [path, body] as const);

test('one registration number at a time: hidden in the queue, revealed on request, listed for the expert', async ({ browser }) => {
  test.setTimeout(180_000);
  const exCtx = await browser.newContext();
  const modCtx = await browser.newContext();
  try {
    const ex = await exCtx.newPage();
    const health = await (await ex.request.get('/api/health')).json();
    test.skip(!health.accounts || !process.env.SEED_MOD_PASSPHRASE, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    // two synthetic experts apply (as signInAsSyntheticExpert does, without being verified)
    const apply = async (page: Page, h: string, reg: string) => {
      await page.goto('/signin');
      expect(await post(page, '/api/auth/signup', { handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] })).toBe(200);
      expect(await post(page, '/api/expert/notice', { wording: (await (await page.request.get('/api/expert/notice')).json()).wording })).toBe(200); // PR-01
      expect(await post(page, '/api/expert/profile', { profession: 'Counsellor', years: '3–5', registration: reg, languages: ['English'] })).toBe(200);
      expect(await page.evaluate(async () => {
        const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 1, 1, 1, 1, 1, 1, 1]);
        for (const kind of ['certificate', 'id_document', 'proof_of_practice']) {
          const fd = new FormData(); fd.append('kind', kind); fd.append('file', new File([png], kind + '.png', { type: 'image/png' }));
          const r = await fetch('/api/expert/credentials', { method: 'POST', body: fd });
          if (r.status !== 200) return r.status;
        }
        const words42 = /name="wording" value="([0-9a-f]{64})"/.exec(await (await fetch('/expert/agreement')).text())![1]; await fetch('/expert/agreement?/sign', { method: 'POST', body: new URLSearchParams({ wording: words42 }) }); // N42
        return (await fetch('/api/expert/status', { method: 'POST' })).status;
      })).toBe(200);
    };
    const handle = 'rv_e2e_' + Math.random().toString(36).slice(2, 8);
    const handle2 = 'rv_e2f_' + Math.random().toString(36).slice(2, 8);
    const other = await browser.newContext();
    try { await apply(await other.newPage(), handle2, REG2); } finally { await other.close(); }
    await apply(ex, handle, REG);

    // the verifier opens the queue: no number anywhere, only a button
    const mod = await modCtx.newPage();
    expect(await signInAsDemoModerator(mod)).toBe(true);
    const why = 'e2e reveal check ' + Math.random().toString(36).slice(2, 6);
    await mod.goto('/verify?why=' + encodeURIComponent(why));
    const item = mod.locator('li.item', { hasText: handle });
    await expect(item).toBeVisible();
    await expect(mod.locator('li.item', { hasText: handle2 })).toBeVisible();
    expect(await mod.content()).not.toContain(REG);
    const data = await mod.request.get('/verify/__data.json?x-sveltekit-invalidated=01&why=' + encodeURIComponent(why));
    expect(data.status()).toBe(200);
    const dataText = await data.text();
    expect(dataText, 'the page data is the queue itself').toContain(handle);
    expect(dataText).not.toContain(REG);
    expect(dataText).not.toContain(REG2);
    // one press: his number, and no one else's
    await submitForm(mod, item.getByRole('button', { name: `Show registration number for ${handle}` }));
    await expect(mod.locator('li.item', { hasText: handle }).locator('.reg')).toHaveText(REG);
    await expect(mod.locator('.reg')).toHaveCount(1);
    expect(await mod.content(), "only that expert's number: the other stays hidden").not.toContain(REG2);
    await expect(mod.locator('li.item', { hasText: handle2 }).getByRole('button', { name: `Show registration number for ${handle2}` })).toBeVisible();
    await expect(mod.locator('li.item', { hasText: handle })).toContainText('(This read is logged.)');

    // security review fix: an address that LOOKS like a reveal re-render ("?/reveal" in a GET) is still a logged opening
    const views = async () => {
      const c = new pg.Client({ connectionString: process.env.PG_URL_AUDIT });
      await c.connect();
      try { return (await c.query(`SELECT count(*)::int n FROM audit.log WHERE event_type = 'verify.queue_viewed' AND meta->>'reason' = $1`, [why])).rows[0].n as number; } finally { await c.end(); }
    };
    const before = await views();
    expect((await mod.goto('/verify?/reveal&why=' + encodeURIComponent(why)))?.status()).toBe(200);
    expect(await views(), 'a GET with ?/reveal in the address is logged as a queue view').toBe(before + 1);
    // a FAILED reveal (an id that is not waiting) re-renders the whole queue: that is a logged view too
    const origin = new URL(mod.url()).origin;
    const failed = await mod.request.post('/verify?/reveal&why=' + encodeURIComponent(why), { headers: { origin, accept: 'text/html' }, form: { accountId: '00000000-0000-0000-0000-000000000000', why } });
    expect(failed.status()).toBe(404);
    expect(await views(), 'a failed reveal is logged as a queue view').toBe(before + 2);
    // a successful reveal is logged as its own read (registration.decrypt), not as another view
    const ok = await mod.request.post('/verify?/reveal&why=' + encodeURIComponent(why), { headers: { origin, accept: 'text/html' }, form: { accountId: await item.locator('input[name="accountId"]').first().inputValue(), why } });
    expect(ok.status()).toBe(200);
    expect(await views(), 'a successful reveal is not a second view').toBe(before + 2);

    // the expert sees the read in "Who has seen my record", and not who read it
    await ex.goto('/privacy/access');
    await expect(ex.locator('li.line', { hasText: 'read your registration number, to verify you' })).toHaveCount(1);
    expect(await ex.locator('main').innerText()).not.toContain('Mod_demo');
  } finally {
    await exCtx.close();
    await modCtx.close();
  }
});
