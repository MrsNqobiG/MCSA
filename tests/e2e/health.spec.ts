import { test, expect } from '@playwright/test';

/**
 * LF2 — a dead monitor cannot report itself, so its heartbeat is readable from OUTSIDE: /api/health
 * carries the age of the monitor's last completed tick (null before the first tick). An external
 * check (ops item) alerts when it grows; nothing here carries content or identity.
 * AD2 — the same endpoint carries the measured event-loop lag and the cumulative shed counts per
 * tier (numbers only), and /api/health is itself never shed.
 */
test('health exposes the monitor heartbeat and the load figures as numbers, and nothing else', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.monitor).toBeDefined();
  const age = body.monitor.lastTickAgeSeconds;
  expect(age === null || (typeof age === 'number' && age >= 0)).toBe(true);
  for (const v of Object.values(body.monitor)) expect(v === null || typeof v === 'number').toBe(true);
  expect(typeof body.load.eventLoopLagMs).toBe('number');
  expect(typeof body.load.maxLagMs).toBe('number');
  expect(Object.keys(body.load.shed).sort()).toEqual(['decorative', 'everything_else', 'feed_reactions']);
  for (const v of Object.values(body.load.shed)) expect(typeof v).toBe('number');
});

// L926: readiness against the real stores — every configured store answers, booleans only, never cached
test('readiness: every store answers a real query; the answer is booleans only and never cached', async ({ request }) => {
  const res = await request.get('/api/health/ready');
  expect(res.status()).toBe(200);
  expect(res.headers()['cache-control']).toBe('no-store');
  const body = await res.json();
  expect(body.ready).toBe(true);
  expect(Object.keys(body.stores).length).toBeGreaterThanOrEqual(5);
  for (const v of Object.values(body.stores)) expect(v).toBe(true);
});
