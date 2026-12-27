import { expect, type Locator, type Page } from '@playwright/test';
import pg from 'pg';

/**
 * L320: the expert's queue is paged (L301: 50 a page, Tier 1 first, then the longest waiting). A spec must find its
 * ticket the way an expert does — through the page's own "Next" links — never by assuming the queue fits on page 1.
 * CI runs the Tier-1 suite and then the browser suite on one database, and the Tier-1 suite leaves hundreds of open
 * tickets (466aa0c: 573 open, 12 pages), so a new ticket was past page 1 and four claim specs failed.
 */
export const openRow = (ex: Page, ticketId: string): Locator =>
  ex.locator('li.ticket:not(.mine)').filter({ has: ex.locator(`input[name="ticketId"][value="${ticketId}"]`) });

/** The ids waiting now, read-only; null: no database here to ask. */
async function waitingNow(): Promise<Set<string> | null> {
  if (!process.env.PG_URL_CLINICAL) return null;
  const db = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL });
  await db.connect();
  try { return new Set((await db.query(`SELECT id FROM clinical.crisis_tickets WHERE status IN ('open','broadcast','fallback')`)).rows.map((r) => r.id as string)); }
  finally { await db.end(); }
}

/**
 * From the page he is on, follow "Next" until the ticket's row is shown; fails if the last page is reached without it.
 * L969: when others leave the queue during the walk, the rest move up, and his row can land on a page already passed. The page
 * tells an expert so, and to start again from page 1. That is done here ONLY when the database shows that somebody
 * really left while it ran; on a queue nobody left, one walk without his row is a failure.
 */
export async function findOpenTicket(ex: Page, ticketId: string): Promise<Locator> {
  for (let walk = 1; ; walk++) {
    const before = await waitingNow();
    for (let hops = 0; hops < 200; hops++) {
      const row = openRow(ex, ticketId);
      if (await row.count()) return row;
      const next = ex.locator('a.next-page');
      if (!(await next.count())) break;
      const href = (await next.getAttribute('href')) ?? '';
      await next.click();
      await ex.waitForURL((u) => u.search === href || u.href.endsWith(href));
      await ex.waitForLoadState('domcontentloaded');
    }
    const after = await waitingNow();
    const someoneLeft = !!before && !!after && [...before].some((id) => !after.has(id));
    if (!someoneLeft || !after.has(ticketId) || walk === 6) break;
    await ex.goto('/expert');
  }
  await expect(openRow(ex, ticketId), `ticket ${ticketId} is on no page of the open queue`).toHaveCount(1);
  return openRow(ex, ticketId);
}

/** The whole queue's count from the status line ("N open tickets, M Tier 1."): changes whatever page is shown. */
export async function openTotal(ex: Page): Promise<number> {
  const text = (await ex.locator('.status-line').textContent()) ?? '';
  if (/No open tickets/.test(text)) return 0;
  const m = text.match(/(\d+) open ticket/);
  if (!m) throw new Error('no queue count on the status line: ' + text);
  return Number(m[1]);
}
