import { expect, type Locator, type Page } from '@playwright/test';

/**
 * L320: the expert's queue is paged (L301: 50 a page, Tier 1 first, then the longest waiting). A spec must find its
 * ticket the way an expert does — through the page's own "Next" links — never by assuming the queue fits on page 1.
 * CI runs the Tier-1 suite and then the browser suite on one database, and the Tier-1 suite leaves hundreds of open
 * tickets (466aa0c: 573 open, 12 pages), so a new ticket was past page 1 and four claim specs failed.
 */
export const openRow = (ex: Page, ticketId: string): Locator =>
  ex.locator('li.ticket:not(.mine)').filter({ has: ex.locator(`input[name="ticketId"][value="${ticketId}"]`) });

/**
 * From the page he is on, follow "Next" until the ticket's row is shown. The queue is live and each page is its own
 * snapshot: a ticket claimed on an earlier page moves the rest up by one, so a walk can step past the ticket (the page
 * itself says "check page 1 again", L301). So a walk that ends without it starts again from page 1, up to three walks,
 * and only then fails (L321, quality gate).
 */
export async function findOpenTicket(ex: Page, ticketId: string): Promise<Locator> {
  for (let walk = 0; walk < 3; walk++) {
    if (walk > 0) { await ex.goto('/expert'); await ex.waitForLoadState('domcontentloaded'); }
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
  }
  await expect(openRow(ex, ticketId), `ticket ${ticketId} is on no page of the open queue (three walks)`).toHaveCount(1);
  return openRow(ex, ticketId);
}

