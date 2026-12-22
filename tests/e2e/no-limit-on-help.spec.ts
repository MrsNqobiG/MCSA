import { test, expect } from '@playwright/test';
import { BASE } from './base';

/**
 * D1 / E5 (accessibility addendum v3.4) and CLAUDE.md §4 "fail-open on the crisis path": no limiter,
 * timeout or lockout may ever stand between a man and the numbers. Proven by hammering: the help
 * card and the ticket API answer every one of many rapid requests from one address.
 */
test('the help card and the ticket API never rate-limit', async ({ request }) => {
  test.setTimeout(120_000);
  const helpStatuses = new Set<number>();
  for (let i = 0; i < 120; i++) helpStatuses.add((await request.get('/help')).status());
  expect([...helpStatuses]).toEqual([200]);
  const health = await (await request.get('/api/health')).json();
  const ticketStatuses = new Set<number>();
  for (let i = 0; i < 120; i++) ticketStatuses.add((await request.post('/api/crisis/tickets', { data: { source: 'help', hint: 'not_safe' }, headers: { origin: BASE } })).status());
  // with a database: created (200); without: the help pointer (503) — never 429, never a hang
  expect([...ticketStatuses].every((s) => s !== 429)).toBe(true);
  expect([...ticketStatuses]).toEqual([health.clinical ? 200 : 503]);
});
