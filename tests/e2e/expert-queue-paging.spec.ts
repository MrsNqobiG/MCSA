import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import fs from 'node:fs';
import { signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';

/**
 * L301 (post-demo prompt, workstream 1 item 2; light gate L141-148 blocker): the expert's queue showed at most 50 open
 * tickets with no paging, and its line ("N open tickets, M Tier 1") counted only the 50 shown. Past 50, a man's ticket
 * could not be reached from the queue at all, and the count was wrong. Now: the line counts every open ticket from the
 * database, plain links (no JavaScript needed) page through the rest, Tier 1 first, then oldest first, and on a later
 * page he is told when Tier 1 tickets are on page 1.
 * Serial within this file, but other spec files run beside it (GC16): a ticket they raise or claim mid-walk shifts the
 * pages. So the open queue is read from the database before and after each walk: a failed walk is tried again ONLY when
 * the queue really changed during it. On a queue that stood still, every check is exact and a failure is a failure.
 */
test.describe.configure({ mode: 'serial' });
const LINE = '.status-line';
const ROWS = 'li.ticket:not(.mine)';

/** The tier the config gives the help path's "I'm not safe": the test's 55 tickets count as that. */
const triageCfg = JSON.parse(fs.readFileSync(new URL('../../config/triage.v0.json', import.meta.url), 'utf8'));
const HELP_TIER = triageCfg.sourceDefaults?.help_not_safe;

/**
 * Close the tickets this test raised, so later specs (expert-refresh counts the first page) see the queue as before.
 * Only these ids, and only on a throwaway database: a name containing "test" (local, enforced by env.sh too), or exactly
 * "mcsa" on GitHub's own runner, where the service container is created fresh for each run (ci.yml). Anything else refuses.
 */
async function closeOwnTickets(ids: string[]) {
  if (!ids.length) return;
  const db = await throwawayDb();
  try { await db.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [ids]); }
  finally { await db.end(); }
}
async function throwawayDb(): Promise<pg.Client> {
  const url = process.env.PG_URL_CLINICAL;
  if (!url) throw new Error('PG_URL_CLINICAL is not set: this test cannot reach its own tickets');
  const name = new URL(url).pathname.slice(1);
  const throwaway = name.includes('test') || (process.env.GITHUB_ACTIONS === 'true' && name === 'mcsa');
  if (!throwaway) throw new Error(`refused: "${name}" is not a throwaway test database`);
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  return db;
}

/** The open queue as the database has it now (ids and tiers), read-only. */
async function openInDb(): Promise<{ id: string; tier: number | null }[]> {
  const db = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL });
  await db.connect();
  try { return (await db.query(`SELECT id, severity_tier AS tier FROM clinical.crisis_tickets WHERE status IN ('open','broadcast','fallback') ORDER BY id`)).rows; }
  finally { await db.end(); }
}

async function totals(page: Page) {
  const text = (await page.locator(LINE).innerText()).trim();
  if (/^No open tickets/.test(text)) return { total: 0, tier1: 0 };
  const m = text.match(/^(\d+) open tickets?, (\d+) Tier 1/);
  expect(m, `the line reads "${text}"`).not.toBeNull();
  return { total: Number(m![1]), tier1: Number(m![2]) };
}
/** One ticket per row (each row holds two ticketId inputs: Claim and View), with its tier (unassessed sorts last). */
const rowsOn = (page: Page) => page.locator(ROWS).evaluateAll((lis) => lis.map((li) => ({
  id: (li.querySelector('input[name="ticketId"]') as HTMLInputElement).value,
  tier: li.getAttribute('data-tier') ? Number(li.getAttribute('data-tier')) : 99
})));

test('past 50 open tickets: the line counts them all, in order, and every one is reachable page by page, both ways', async ({ browser }) => {
  test.setTimeout(240_000);
  expect(HELP_TIER, 'the config still gives "I\'m not safe" Tier 1').toBe(1);
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');

  const ids: string[] = [];
  try {
    // 55 more help requests, anonymous (no account), one at a time, so each is newer than the last
    const mCtx = await browser.newContext();
    const m = await mCtx.newPage();
    await m.goto('/help');
    for (let i = 0; i < 55; i++) {
      const r = await m.evaluate(async () => {
        const res = await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }) });
        return { status: res.status, id: (await res.json().catch(() => ({})))?.ticketId as string | undefined };
      });
      if (r.id) ids.push(r.id);
      expect(r.status, `help request ${i + 1} accepted`).toBe(200);
    }
    await mCtx.close();

    const walk = async (db: { id: string; tier: number | null }[]) => {
      await ex.goto('/expert');
      const after = await totals(ex);
      expect(after.total, 'the line counts every open ticket, not only the 50 on screen').toBe(db.length);
      expect(after.tier1, 'and every Tier 1 ticket').toBe(db.filter((t) => t.tier === 1).length);
      expect(after.total).toBeGreaterThan(50);
      await expect(ex.locator('a.prev-page')).toHaveCount(0); // page 1 has no Previous

      // walk forward: at most 50 a page, never twice, Tier 1 before the rest, oldest first
      const order: { id: string; tier: number }[] = [];
      const pageIds: string[][] = [];
      let pages = 0;
      for (;;) {
        pages++;
        const onPage = await rowsOn(ex);
        expect(onPage.length, `page ${pages}`).toBeLessThanOrEqual(50);
        expect(onPage.length, `page ${pages} is not empty`).toBeGreaterThan(0);
        pageIds.push(onPage.map((r) => r.id));
        order.push(...onPage);
        if (pages > 1) {
          await expect(ex.locator('.showing')).toContainText(`Page ${pages} of `);
          await expect(ex.locator('.tier1-elsewhere a'), 'on a later page he is told the Tier 1 tickets are on page 1').toHaveAttribute('href', '/expert');
        }
        const next = ex.locator('a.next-page');
        if ((await next.count()) === 0) break;
        expect(pages, 'paging ends').toBeLessThan(100);
        await submitForm(ex, next); // L728: wait for the new page's load, not the old page's
        expect((await totals(ex)).total, 'the line is the same on every page').toBe(after.total);
      }
      const seen = new Set(order.map((r) => r.id));
      expect(seen.size, 'no ticket shown twice').toBe(order.length);
      expect(seen.size, 'every open ticket can be reached').toBe(after.total);
      expect(pages).toBe(Math.ceil(after.total / 50));
      for (let i = 1; i < order.length; i++) expect(order[i].tier, `ticket ${i + 1} is not ahead of a higher-priority one`).toBeGreaterThanOrEqual(order[i - 1].tier);
      const pos = ids.map((id) => order.findIndex((r) => r.id === id));
      expect(pos.every((p) => p >= 0), 'each ticket this test raised was on a page').toBe(true);
      for (let i = 1; i < pos.length; i++) expect(pos[i], 'the older ticket comes first').toBeGreaterThan(pos[i - 1]);

      // walk back one page: Previous shows exactly the page before
      const last = pages;
      await submitForm(ex, ex.locator('a.prev-page'));
      expect((await rowsOn(ex)).map((r) => r.id)).toEqual(pageIds[last - 2]);

      // a page number past the end shows the last page, the same tickets
      await ex.goto('/expert?page=999');
      expect((await rowsOn(ex)).map((r) => r.id)).toEqual(pageIds[last - 1]);
      await expect(ex.locator('.showing')).toContainText(`Page ${last} of ${last}: tickets ${(last - 1) * 50 + 1} to ${after.total} of ${after.total}`);
    };
    for (let attempt = 1; ; attempt++) {
      const queue = await openInDb();
      try { await walk(queue); break; }
      catch (e) {
        const changed = JSON.stringify(await openInDb()) !== JSON.stringify(queue);
        if (!changed || attempt === 6) throw e;
        console.log(`queue walk ${attempt}: another spec changed the queue mid-walk; walking again`);
      }
    }
  } finally {
    await closeOwnTickets(ids); // runs on failure too
  }
  await exCtx.close();
});

test('a page number out of range or not a number shows a real page, never an empty queue or an error', async ({ browser }) => {
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  for (const p of ['999', '0', '-3', 'abc', '1e9']) {
    const res = await ex.goto('/expert?page=' + p);
    expect(res?.status(), p).toBe(200);
    const { total } = await totals(ex);
    if (total > 0) await expect(ex.locator(ROWS).first(), p).toBeVisible();
  }
  await exCtx.close();
});

/** What happens to this test's own tickets, in a throwaway database only (closeOwnTickets refuses any other). */
async function own(sql: string, params: unknown[]) {
  await closeOwnTickets(['00000000-0000-4000-8000-000000000000']); // the same check of the database's name; closes nothing
  const db = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL });
  await db.connect();
  try { return (await db.query(sql, params)).rowCount ?? 0; } finally { await db.end(); }
}

/**
 * L809: 60 help requests, more than a page, so a page always ends among them. He goes through the queue with Next, and before each tap some
 * he has seen are closed. Other spec files raise and close tickets beside this one, so what is checked is only the men who waited the whole
 * time: none is skipped, and nobody is shown twice.
 */
for (const how of ['tickets he has seen are closed', 'the last man he saw also deletes his account', 'all of them came in the same millisecond']) test(`before he taps Next, ${how}: no man who is still waiting is skipped`, async ({ browser }) => {
  test.setTimeout(240_000);
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const ids: string[] = [];
  try {
    const mCtx = await browser.newContext();
    const m = await mCtx.newPage();
    await m.goto('/help');
    for (let i = 0; i < 60; i++) {
      const id = await m.evaluate(async () => (await (await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }) })).json())?.ticketId as string | undefined);
      expect(id, `help request ${i + 1} accepted`).toBeTruthy();
      ids.push(id!);
    }
    await mCtx.close();
    // a microsecond apart, two by two at the very same one: a time cut to milliseconds, or no id beside it, loses its place among them
    if (how.includes('millisecond')) expect(await own(`UPDATE clinical.crisis_tickets t SET created_at = date_trunc('milliseconds', now()) + (n.i / 2) * interval '1 microsecond' FROM unnest($1::uuid[]) WITH ORDINALITY AS n(id, i) WHERE t.id = n.id`, [ids])).toBe(60);
    const start = new Set((await openInDb()).map((t) => t.id));
    const seen: string[] = [];
    let closed = 0, gone = 0;
    await ex.goto('/expert');
    for (let pages = 1; pages < 100; pages++) {
      const now = (await rowsOn(ex)).map((r) => r.id);
      seen.push(...now);
      const next = ex.locator('a.next-page');
      if ((await next.count()) === 0) break;
      const done = now.filter((id) => ids.includes(id)).slice(0, 7); // seen, then closed: the pages after move up by as many
      await closeOwnTickets(done);
      closed += done.length;
      if (how.includes('deletes') && ids.includes(now[now.length - 1])) gone += await own('DELETE FROM clinical.crisis_tickets WHERE id = $1', [now[now.length - 1]]);
      await submitForm(ex, next);
    }
    expect(closed, 'the queue did move').toBeGreaterThan(0);
    if (how.includes('deletes')) expect(gone, 'the last one he saw was deleted').toBeGreaterThan(0);
    const waited = (await openInDb()).filter((t) => start.has(t.id)).map((t) => t.id);
    expect(waited.filter((id) => !seen.includes(id)), 'men who waited the whole time and were on no page').toEqual([]);
    expect(new Set(seen).size, 'nobody is shown twice').toBe(seen.length);
  } finally {
    await closeOwnTickets(ids);
  }
  await exCtx.close();
});

test('the last ticket in a Next link is gone, or is nonsense: he still gets a real page', async ({ browser }) => {
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const id = '00000000-0000-4000-8000-000000000000';
  for (const a of [`1.${Date.now()}000.${id}`, `99.9999999999999999.${id}`, `1.99999999999999999999.${id}`, `1.${id}`, `1..${id}`, 'x', "1.'"]) {
    const res = await ex.goto('/expert?page=2&after=' + encodeURIComponent(a));
    expect(res?.status(), a).toBe(200);
    if ((await totals(ex)).total > 0) await expect(ex.locator(ROWS).first(), a).toBeVisible();
  }
  await exCtx.close();
});

test('L969: others leave the queue while he is looking for his ticket, and it moves to a page he has passed: it is still found', async ({ browser }) => {
  const exCtx = await browser.newContext({ serviceWorkers: 'block' }); // the page load below is held, and a worker would hide it
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  // 55 ahead of him, his own, and at least 55 behind, so the page he goes to is still there when the 55 have left
  const db = await throwawayDb();
  const ids: string[] = [];
  try {
    for (let i = 0; i < 116; i++) ids.push((await db.query(`INSERT INTO clinical.crisis_tickets (source, severity_tier, created_at) VALUES ('help', $1, clock_timestamp()) RETURNING id`, [HELP_TIER])).rows[0].id);
    const order = (await db.query(`SELECT id FROM clinical.crisis_tickets WHERE status IN ('open','broadcast','fallback') ORDER BY severity_tier NULLS LAST, created_at, id`)).rows.map((r) => r.id as string);
    const his = ids.slice(55, 61).find((id) => order.indexOf(id) % 50 >= 5)!; // not at a page's top: one claimed by a spec beside this one must not move him over the edge
    const on = Math.floor(order.indexOf(his) / 50) + 1; // the page his row is on now
    expect(on, 'his row is past page 1').toBeGreaterThan(1);
    let left = false; // the 55 leave just as he goes to it, and his row is then a page or two back
    await ex.route((u) => u.pathname === '/expert' && u.searchParams.get('page') === String(on), async (r) => { left = true; await closeOwnTickets(ids.slice(0, 55)); await r.continue(); }, { times: 1 });
    await ex.goto('/expert');
    await expect(await findOpenTicket(ex, his)).toHaveCount(1);
    expect(left, 'the 55 left during the walk').toBe(true);
    // on a queue nobody leaves, a ticket that isn't there is a failure after one walk
    await closeOwnTickets([his]);
    let loads = 0; ex.on('request', (r) => { if (r.isNavigationRequest() && new URL(r.url()).search === '') loads++; });
    await ex.goto('/expert');
    await expect(findOpenTicket(ex, his)).rejects.toThrow(/on no page of the open queue/);
    expect(loads, 'page 1 was opened once').toBe(1);
  } finally {
    await db.end();
    await closeOwnTickets(ids);
  }
  await exCtx.close();
});
