// F54: the co-sign news never stands between a man and his Plans, and never guesses.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { planNews, WAITING } from '../../src/lib/plan-news';

const answer = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
const real = { signedIn: true, sharesFailed: false, grootman: 'Bra_T', brothers: ['Sipho_1'], shares: [{ shareId: 'a', title: 'Walk', cosignedAt: null, tweak: null, brother: true, by: 'Sipho_1', seen: false, declined: false, ref: 'r1' }] };

describe('planNews', () => {
  it('gives the server\'s answer as it is', async () => {
    expect(await planNews(answer(real))).toEqual({ waiting: false, ...real });
    expect((await planNews(answer({ signedIn: false, sharesFailed: false, grootman: null, brothers: [], shares: [] }))).signedIn).toBe(false);
  });
  it('no signal, a refusal or an answer it can\'t read: "can\'t load", with nothing claimed about him or his requests', async () => {
    const failed = { waiting: false, signedIn: true, sharesFailed: true, grootman: null, brothers: [], shares: [] };
    expect(await planNews((async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch)).toEqual(failed);
    expect(await planNews(answer({ ok: false, reason: 'rate_limited' }, 429))).toEqual(failed);
    expect(await planNews(answer('<html>a proxy page</html>', 200))).toEqual(failed);
    expect(await planNews(answer({ ...real, shares: [{ title: 'no id' }] }))).toEqual(failed);
    expect(await planNews((async () => new Response('not json')) as unknown as typeof fetch)).toEqual(failed);
  });
  it('before the answer nothing is shown as known', () => {
    expect(WAITING).toEqual({ waiting: true, signedIn: true, sharesFailed: false, shares: [], brothers: [], grootman: null });
  });
});

describe('the Plans pages', () => {
  const pages = fs.globSync('src/routes/better-man/plans/**/+page.svelte');
  it('none waits for the server before it opens: no load above or beside them', () => {
    expect(pages.length).toBeGreaterThan(8);
    expect(fs.globSync('src/routes/better-man/plans/**/+layout*.ts')).toEqual([]);
    expect(fs.existsSync('src/routes/better-man/+layout.server.ts')).toBe(false);
    for (const f of fs.globSync('src/routes/better-man/plans/**/+page*.ts')) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/export (const|async function|function) load\b/);
  });
  it('each page that shows co-sign news says it is checking first, and says when it can\'t load', () => {
    const using = pages.filter((f) => fs.readFileSync(f, 'utf8').includes('watchNews'));
    expect(using.length).toBe(5);
    for (const f of using) {
      const s = fs.readFileSync(f, 'utf8');
      expect(s, f).toContain('data.waiting');
      expect(s, f).toContain('data.sharesFailed');
      expect(s, f).not.toContain('let { data');
      expect(s, f).toContain('watchNews(');
    }
  });
});
