import { test, expect } from '@playwright/test';
import path from 'node:path';
import { recordLatencyRow } from './latency-record';
import { slowDown, tapHelpFromHome, tapNotSafe, tapNotSafeWarm } from './latency-taps';

/**
 * L87 — interaction latency on the crisis path, measured the way Core Web Vitals' INP is: the browser's own Event
 * Timing API (PerformanceObserver, type "event") reports, for each tap, the time from input to the next paint.
 * Budget: 200 ms, web.dev's published threshold for a "good" INP (web.dev/articles/inp). Chromium only: CPU
 * throttling (CDP Emulation.setCPUThrottlingRate) exists only there. A 4× slowdown stands in for an entry-level
 * phone — a lab approximation, not a measurement on a real device, and reported as such.
 *
 * Measured: the "I'm not safe right now" tap (A7 → the numbers) and opening help from the home screen. Results go
 * to test-results/interaction-latency.json for the CI summary.
 *
 * L801: each row is written the moment it is measured, before the budget check, so a failing test's value is kept
 * (afterAll lost it: a failure restarts the worker). Each row also says which event was worst and splits it into input
 * delay, processing and presentation (Event Timing's own fields), so an over-budget value shows where the time went.
 *
 * L892: the taps are in latency-taps.ts, shared with interaction-latency-busy.spec.ts, which only writes figures down. The limit is held here.
 */
const BUDGET_MS = 200; // web.dev "good" INP threshold
const CPU_SLOWDOWN = 4;
const REPORT = path.resolve('test-results', 'interaction-latency.json');
const RUN_ID = process.env.E2E_RUN_ID ?? 'unset'; // playwright.config.ts sets it once per run; workers inherit it
const record = (row: Record<string, unknown>) => recordLatencyRow(REPORT, RUN_ID, { budgetMs: BUDGET_MS, cpuSlowdown: CPU_SLOWDOWN }, row);

test.beforeEach(async ({ page }) => {
  await slowDown(page, CPU_SLOWDOWN);
});

test(`"I'm not safe right now": tap to numbers within ${BUDGET_MS} ms of interaction latency at ${CPU_SLOWDOWN}× CPU slowdown`, async ({ page }) => {
  const { ms, detail } = await tapNotSafe(page);
  record({ interaction: 'A7 not-safe → numbers', worstEventMs: Math.round(ms), ...detail });
  expect(ms, 'Event Timing reported the tap').toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(BUDGET_MS);
});

// L311: the same tap and the same budget, after the phone has had one idle moment on A7 (the warm-up has laid out HELP's
// text). The test above stays as it was: a tap in the first idle-less moment still pays the cold layout, and is reported.
test(`"I'm not safe right now" after the idle warm-up: tap to numbers within ${BUDGET_MS} ms at ${CPU_SLOWDOWN}× CPU slowdown`, async ({ page }) => {
  const { ms, detail } = await tapNotSafeWarm(page);
  record({ interaction: 'A7 not-safe → numbers, after warm-up', worstEventMs: Math.round(ms), ...detail });
  expect(ms, 'Event Timing reported the tap').toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(BUDGET_MS);
});

test(`help from the home screen within ${BUDGET_MS} ms of interaction latency at ${CPU_SLOWDOWN}× CPU slowdown`, async ({ page }) => {
  const { ms, detail } = await tapHelpFromHome(page);
  record({ interaction: 'home → help', worstEventMs: Math.round(ms), ...detail });
  expect(ms, 'Event Timing reported the tap').toBeGreaterThan(0);
  expect(ms).toBeLessThanOrEqual(BUDGET_MS);
});
