import { test, expect } from '@playwright/test';

/**
 * LF2 — a dead monitor cannot report itself, so its heartbeat is readable from OUTSIDE: /api/health
 * carries the age of the monitor's last completed tick (null before the first tick). An external
 * check (ops item) alerts when it grows; nothing here carries content or identity.
 */
test('health exposes the monitor heartbeat as a number of seconds, and nothing else about the monitor but counts', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.monitor).toBeDefined();
  const age = body.monitor.lastTickAgeSeconds;
  expect(age === null || (typeof age === 'number' && age >= 0)).toBe(true);
  for (const v of Object.values(body.monitor)) expect(v === null || typeof v === 'number').toBe(true);
});
